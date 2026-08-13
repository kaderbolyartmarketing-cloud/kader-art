/**
 * Push abandoned checkouts to Mailchimp as ecommerce carts.
 */

import { isConfigured } from './client';
import { getEnvAudienceId, getStoreId } from './config';
import {
  ensureCustomer,
  ensureProduct,
  ensureStore,
  sanitizeId,
  upsertCart,
  type ProductLineInput,
} from './ecommerce';

export interface AbandonedCartItem {
  id?: string;
  name?: string;
  price?: number;
  quantity?: number;
  productId?: string;
  variantId?: string;
  variantSku?: string;
  assetUrl?: string;
  size?: string;
  material?: string;
}

export interface AbandonedCheckoutRecord {
  id: string;
  email: string;
  cart_items: AbandonedCartItem[] | unknown;
  cart_value: number;
  consent_marketing?: boolean | null;
  customer_name?: string | null;
}

function parseCartItems(raw: unknown): AbandonedCartItem[] {
  if (!raw) return [];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(raw) ? (raw as AbandonedCartItem[]) : [];
}

function toProductLine(item: AbandonedCartItem, index: number): ProductLineInput {
  const productId = sanitizeId(
    String(item.productId || item.id || `product_${index}`)
  );
  const variantId = sanitizeId(
    String(item.variantId || item.id || productId)
  );
  const titleParts = [item.name || 'Artwork'];
  if (item.size) titleParts.push(String(item.size));
  if (item.material) titleParts.push(String(item.material));

  return {
    productId,
    variantId,
    title: titleParts.join(' — '),
    price: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
    imageUrl: item.assetUrl,
    sku: item.variantSku,
  };
}

/**
 * Resolve audience ID: env override, or caller-provided (from site_settings).
 */
export async function pushAbandonedCartToMailchimp(
  record: AbandonedCheckoutRecord,
  options?: { audienceId?: string }
): Promise<{ cartId?: string; error?: string }> {
  if (!isConfigured()) {
    return { error: 'Mailchimp not configured' };
  }

  const audienceId = (options?.audienceId || getEnvAudienceId()).trim();
  if (!audienceId) {
    return { error: 'Mailchimp audience ID not configured' };
  }

  const email = record.email?.toLowerCase().trim();
  if (!email) {
    return { error: 'Missing email on abandoned checkout' };
  }

  const items = parseCartItems(record.cart_items);
  if (items.length === 0) {
    return { error: 'No cart items to sync' };
  }

  const store = await ensureStore({ listId: audienceId });
  if (store.error || !store.storeId) {
    return { error: store.error || 'Failed to ensure Mailchimp store' };
  }

  const storeId = store.storeId;
  const nameParts = (record.customer_name || '').trim().split(/\s+/);
  const firstName = nameParts[0] || undefined;
  const lastName =
    nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined;

  const customer = await ensureCustomer(storeId, {
    email,
    optInStatus: record.consent_marketing === true,
    firstName,
    lastName,
  });
  if (customer.error || !customer.customerId) {
    return { error: customer.error || 'Failed to ensure customer' };
  }

  const lines = [];
  for (let i = 0; i < items.length; i++) {
    const product = toProductLine(items[i], i);
    const ensured = await ensureProduct(storeId, product);
    if (!ensured.success) {
      return { error: ensured.error || `Failed to ensure product ${product.productId}` };
    }
    lines.push({
      id: sanitizeId(`line_${record.id}_${i}`),
      product_id: product.productId,
      product_variant_id: product.variantId,
      quantity: product.quantity,
      price: product.price,
    });
  }

  const cartId = sanitizeId(record.id);
  const cart = await upsertCart(storeId, {
    cartId,
    customerId: customer.customerId,
    email,
    orderTotal: Number(record.cart_value) || lines.reduce((s, l) => s + l.price * l.quantity, 0),
    lines,
  });

  if (cart.error) return { error: cart.error };
  return { cartId: cart.cartId || cartId };
}

export function getConfiguredStoreId(): string {
  return getStoreId();
}
