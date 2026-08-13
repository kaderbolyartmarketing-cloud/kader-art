/**
 * Mailchimp e-commerce store API helpers (server-only).
 * Required for abandoned cart automations.
 */

import { request, subscriberHash } from './client';
import { getCheckoutUrl, getSiteUrl, getStoreId } from './config';

export interface StoreInfo {
  id: string;
  name: string;
  list_id?: string;
}

export async function getStore(
  storeId: string
): Promise<{ store?: StoreInfo; error?: string; status?: number }> {
  const result = await request<{ id: string; name: string; list_id?: string }>(
    'GET',
    `/ecommerce/stores/${storeId}`
  );
  if (result.error) return { error: result.error, status: result.status };
  if (!result.data) return { error: 'No store data returned' };
  return {
    store: {
      id: result.data.id,
      name: result.data.name,
      list_id: result.data.list_id,
    },
  };
}

export async function ensureStore(options: {
  listId: string;
  name?: string;
  currencyCode?: string;
}): Promise<{ storeId?: string; error?: string }> {
  const storeId = getStoreId();
  const existing = await getStore(storeId);
  if (existing.store) {
    return { storeId: existing.store.id };
  }

  // 404 or missing → create
  const domain = getSiteUrl().replace(/^https?:\/\//, '');
  const result = await request<{ id: string }>('POST', '/ecommerce/stores', {
    id: storeId,
    list_id: options.listId,
    name: options.name || 'Kader Boly Art',
    currency_code: options.currencyCode || 'USD',
    domain,
    email_address: process.env.DEFAULT_SALES_EMAIL || undefined,
  });

  if (result.error) {
    // Race: store created elsewhere
    const again = await getStore(storeId);
    if (again.store) return { storeId: again.store.id };
    return { error: result.error };
  }

  return { storeId: result.data?.id || storeId };
}

export interface ProductLineInput {
  productId: string;
  variantId: string;
  title: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  sku?: string;
}

/**
 * Ensure a product + variant exist for cart/order lines.
 */
export async function ensureProduct(
  storeId: string,
  product: ProductLineInput
): Promise<{ success: boolean; error?: string }> {
  const productId = sanitizeId(product.productId);
  const variantId = sanitizeId(product.variantId || product.productId);

  const result = await request<unknown>(
    'PUT',
    `/ecommerce/stores/${storeId}/products/${productId}`,
    {
      id: productId,
      title: product.title || 'Artwork',
      ...(product.imageUrl ? { image_url: product.imageUrl } : {}),
      variants: [
        {
          id: variantId,
          title: product.title || 'Artwork',
          price: Number(product.price) || 0,
          ...(product.sku ? { sku: product.sku } : {}),
        },
      ],
    }
  );

  if (result.error) return { success: false, error: result.error };
  return { success: true };
}

export async function ensureCustomer(
  storeId: string,
  options: {
    email: string;
    optInStatus: boolean;
    firstName?: string;
    lastName?: string;
  }
): Promise<{ customerId?: string; error?: string }> {
  const email = options.email.toLowerCase().trim();
  const customerId = subscriberHash(email);

  const result = await request<{ id: string }>(
    'PUT',
    `/ecommerce/stores/${storeId}/customers/${customerId}`,
    {
      id: customerId,
      email_address: email,
      opt_in_status: options.optInStatus,
      ...(options.firstName ? { first_name: options.firstName } : {}),
      ...(options.lastName ? { last_name: options.lastName } : {}),
    }
  );

  if (result.error) return { error: result.error };
  return { customerId: result.data?.id || customerId };
}

export interface CartLine {
  id: string;
  product_id: string;
  product_variant_id: string;
  quantity: number;
  price: number;
}

export async function upsertCart(
  storeId: string,
  options: {
    cartId: string;
    customerId: string;
    email: string;
    currencyCode?: string;
    orderTotal: number;
    lines: CartLine[];
    checkoutUrl?: string;
  }
): Promise<{ cartId?: string; error?: string }> {
  const body = {
    id: options.cartId,
    customer: {
      id: options.customerId,
      email_address: options.email.toLowerCase().trim(),
    },
    checkout_url: options.checkoutUrl || getCheckoutUrl(),
    currency_code: options.currencyCode || 'USD',
    order_total: options.orderTotal,
    lines: options.lines,
  };

  // Try PUT first (idempotent update); fall back to POST if needed
  let result = await request<{ id: string }>(
    'PUT',
    `/ecommerce/stores/${storeId}/carts/${options.cartId}`,
    body
  );

  if (result.error && (result.status === 404 || result.status === 405)) {
    result = await request<{ id: string }>(
      'POST',
      `/ecommerce/stores/${storeId}/carts`,
      body
    );
  }

  // Some accounts reject PUT with 400 when missing — try POST create
  if (result.error) {
    const create = await request<{ id: string }>(
      'POST',
      `/ecommerce/stores/${storeId}/carts`,
      body
    );
    if (!create.error) {
      return { cartId: create.data?.id || options.cartId };
    }
    // If cart already exists, PATCH/PUT update lines via replace
    if (/already exists/i.test(create.error || '')) {
      const update = await request<{ id: string }>(
        'PATCH',
        `/ecommerce/stores/${storeId}/carts/${options.cartId}`,
        {
          checkout_url: body.checkout_url,
          currency_code: body.currency_code,
          order_total: body.order_total,
          customer: body.customer,
        }
      );
      if (update.error) return { error: create.error };
      return { cartId: options.cartId };
    }
    return { error: create.error || result.error };
  }

  return { cartId: result.data?.id || options.cartId };
}

export async function deleteCart(
  storeId: string,
  cartId: string
): Promise<{ success: boolean; error?: string }> {
  const result = await request<unknown>(
    'DELETE',
    `/ecommerce/stores/${storeId}/carts/${cartId}`
  );
  // 404 = already gone — treat as success for recovery flow
  if (result.error && result.status !== 404) {
    return { success: false, error: result.error };
  }
  return { success: true };
}

export async function addOrder(
  storeId: string,
  options: {
    orderId: string;
    customerId: string;
    email: string;
    currencyCode?: string;
    orderTotal: number;
    lines: CartLine[];
    processedAt?: string;
    financialStatus?: 'paid' | 'pending' | 'refunded' | 'cancelled';
    optInStatus?: boolean;
  }
): Promise<{ orderId?: string; error?: string }> {
  const result = await request<{ id: string }>(
    'POST',
    `/ecommerce/stores/${storeId}/orders`,
    {
      id: options.orderId,
      customer: {
        id: options.customerId,
        email_address: options.email.toLowerCase().trim(),
        opt_in_status: options.optInStatus ?? true,
      },
      currency_code: options.currencyCode || 'USD',
      order_total: options.orderTotal,
      financial_status: options.financialStatus || 'paid',
      processed_at_foreign: options.processedAt || new Date().toISOString(),
      lines: options.lines,
    }
  );

  if (result.error) {
    // Idempotent: order already exists
    if (/already exists/i.test(result.error)) {
      return { orderId: options.orderId };
    }
    return { error: result.error };
  }
  return { orderId: result.data?.id || options.orderId };
}

/** Mailchimp IDs: alphanumeric + limited punctuation, max length. */
export function sanitizeId(id: string): string {
  const cleaned = String(id || 'item')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 50);
  return cleaned || 'item';
}
