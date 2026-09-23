import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '../../../../../lib/supabase/server'
import { requireAdmin } from '../../../../../lib/auth/admin'
import {
  assertPrintPricesCoverOptions,
  printOptionsHasAnyFullScrollSize,
} from '../../../../../lib/products/print-pricing'
import {
  parseOptionalPriceUsd,
  resolveVariantPriceCents,
  validateProductPricing,
} from '../../../../../lib/admin/product-price-rules'
import { zodIssuesToFieldErrors } from '../../../../../lib/admin/validate-product-form'
import { buildProductPrintMetadata, validatePrintBundleConfig } from '../../../../../lib/products/print-bundle'
import {
  buildProductOriginalMetadata,
  validateOriginalBundleConfig,
  type OriginalBundleConfig,
} from '../../../../../lib/products/original-bundle'

const printOptionsSchema = z.object({
  canvas: z.object({
    fullFrame: z.array(z.string()).default([]),
    scrollFrame: z.array(z.string()).default([]),
    noFrame: z.array(z.string()).default([]),
  }),
  paper: z.object({
    fullFrame: z.array(z.string()).default([]),
    scrollFrame: z.array(z.string()).default([]),
    noFrame: z.array(z.string()).default([]),
  }),
})

const printPriceMapSchema = z.record(z.string(), z.number().int().nonnegative())

const printPricesPayloadSchema = z.object({
  canvas: z.object({
    fullFrame: printPriceMapSchema.default({}),
    scrollFrame: printPriceMapSchema.default({}),
    noFrame: printPriceMapSchema.default({}),
  }),
  paper: z.object({
    fullFrame: printPriceMapSchema.default({}),
    scrollFrame: printPriceMapSchema.default({}),
    noFrame: printPriceMapSchema.default({}),
  }),
})

const printFrameKeySchema = z.enum(['fullFrame', 'scrollFrame', 'noFrame'])

const printMockupDisplaySizesSchema = z
  .object({
    canvas: z
      .object({
        fullFrame: z.string().optional(),
        scrollFrame: z.string().optional(),
        noFrame: z.string().optional(),
      })
      .default({}),
    paper: z
      .object({
        fullFrame: z.string().optional(),
        scrollFrame: z.string().optional(),
        noFrame: z.string().optional(),
      })
      .default({}),
  })
  .optional()

const printMockupPlacementSchema = z
  .object({
    leftPct: z.number(),
    topPct: z.number(),
    widthPct: z.number(),
  })
  .nullable()
  .optional()

const printMockupBackgroundUrlSchema = z.string().trim().min(1).nullable().optional()

const originalBundlePanelSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  imageUrl: z.string().trim().optional(),
  sortOrder: z.number().int().nonnegative(),
  priceCents: z.number().int().positive(),
})

const originalBundlePayloadSchema = z
  .object({
    enabled: z.literal(true),
    editionLabels: z
      .object({
        set: z.string().trim().optional(),
        individual: z.string().trim().optional(),
      })
      .optional(),
    panelSectionLabel: z.string().trim().optional(),
    panels: z.array(originalBundlePanelSchema).min(2),
    setPriceCents: z.number().int().positive(),
  })
  .nullable()
  .optional()

const printBundleEditionSchema = z.object({
  allowedFrames: z.array(printFrameKeySchema).default([]),
  printOptions: printOptionsSchema,
  printPrices: printPricesPayloadSchema,
  mockupDisplaySizes: printMockupDisplaySizesSchema,
})

const printBundlePanelSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  imageUrl: z.string().trim().optional(),
  sortOrder: z.number().int().nonnegative(),
})

const printBundlePayloadSchema = z
  .object({
    enabled: z.literal(true),
    editionLabels: z
      .object({
        pair: z.string().trim().optional(),
        individual: z.string().trim().optional(),
      })
      .optional(),
    panelSectionLabel: z.string().trim().optional(),
    panels: z.array(printBundlePanelSchema).min(2),
    pair: printBundleEditionSchema,
    individual: printBundleEditionSchema,
  })
  .optional()

const printFrameOrderSchema = z.object({
  canvas: z.array(printFrameKeySchema).default([]),
  paper: z.array(printFrameKeySchema).default([]),
})

const updateProductSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  slug: z.string().trim().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  description: z.string().optional().default(''),
  status: z.enum(['draft', 'published']).default('draft'),
  brand: z.string().optional().default(''),
  dimensions: z.string().optional().default(''),
  medium: z.string().optional().default(''),
  year: z.string().optional().default(''),
  isPrint: z.boolean().default(false),
  sku: z.string().trim().min(1, 'SKU is required'),
  option1: z.string().optional().default(''),
  option2: z.string().optional().default(''),
  option3: z.string().optional().default(''),
  price: z.preprocess((val) => {
    if (val === '' || val === null || val === undefined) return null
    const n = Number(val)
    return Number.isFinite(n) ? n : val
  }, z.number().nonnegative().nullable()),
  compareAtPrice: z.union([z.coerce.number().nonnegative(), z.literal('')]).optional().default(''),
  quantity: z.coerce.number().int().min(0, 'Quantity cannot be negative'),
  lowStockThreshold: z.coerce.number().int().min(0, 'Low stock threshold cannot be negative').default(5),
  imageUrl: z.string().trim().optional().default(''),
  imageAlt: z.string().optional().default(''),
  categoryIds: z.array(z.string().uuid()).min(1, 'Please select at least one category'),
  prodigiSku: z.string().optional().default(''),
  prodigiShippingMethod: z
    .enum(['Budget', 'Standard', 'StandardPlus', 'Express', 'Overnight'])
    .optional()
    .default('Standard'),
  prodigiSizing: z
    .enum(['fillPrintArea', 'fitPrintArea', 'stretchToPrintArea'])
    .optional()
    .default('fillPrintArea'),
  prodigiAttributes: z.record(z.string(), z.unknown()).optional().default({}),
  prodigiPrintArea: z.string().optional().default('default'),
  printOptions: printOptionsSchema.optional(),
  printPrices: printPricesPayloadSchema.optional(),
  printBundle: printBundlePayloadSchema,
  printFrameOrder: printFrameOrderSchema.optional(),
  printMockupDisplaySizes: printMockupDisplaySizesSchema,
  printMockupPlacement: printMockupPlacementSchema,
  printMockupBackgroundUrl: printMockupBackgroundUrlSchema,
  originalBundle: originalBundlePayloadSchema,
  soldOut: z.boolean().optional().default(false),
})

function toCents(amount: number) {
  return Math.round(amount * 100)
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: productId } = await context.params
    const payload = await request.json()
    const parsed = updateProductSchema.parse(payload)
    const supabase = await createClient()
    const priceUsd = parseOptionalPriceUsd(parsed.price)

    const pricingCheck = validateProductPricing({
      isPrint: parsed.isPrint,
      priceUsd,
      printOptions: parsed.printOptions,
      printBundle: parsed.printBundle ?? null,
      originalBundle: (parsed.originalBundle as OriginalBundleConfig | null) ?? null,
    })
    if (!pricingCheck.ok) {
      return NextResponse.json({ error: pricingCheck.message, fieldErrors: { [pricingCheck.field]: pricingCheck.message } }, { status: 400 })
    }

    if (parsed.isPrint && parsed.printBundle?.enabled) {
      const bundleCheck = validatePrintBundleConfig(parsed.printBundle)
      if (!bundleCheck.ok) {
        return NextResponse.json(
          { error: bundleCheck.message, fieldErrors: { printOptions: bundleCheck.message } },
          { status: 400 }
        )
      }
    } else if (!parsed.isPrint && parsed.originalBundle?.enabled) {
      const bundleCheck = validateOriginalBundleConfig(parsed.originalBundle)
      if (!bundleCheck.ok) {
        return NextResponse.json(
          { error: bundleCheck.message, fieldErrors: { originalBundle: bundleCheck.message } },
          { status: 400 }
        )
      }
    } else if (parsed.isPrint && parsed.printOptions) {
      const fsOpts = {
        canvas: {
          fullFrame: parsed.printOptions.canvas.fullFrame,
          scrollFrame: parsed.printOptions.canvas.scrollFrame,
          noFrame: parsed.printOptions.canvas.noFrame,
        },
        paper: {
          fullFrame: parsed.printOptions.paper.fullFrame,
          noFrame: parsed.printOptions.paper.noFrame,
        },
      }
      if (printOptionsHasAnyFullScrollSize(fsOpts)) {
        if (!parsed.printPrices) {
          return NextResponse.json(
            { error: 'printPrices is required when any print size is enabled for canvas or paper.' },
            { status: 400 }
          )
        }
        try {
          assertPrintPricesCoverOptions(fsOpts, parsed.printPrices)
        } catch (e) {
          return NextResponse.json(
            { error: e instanceof Error ? e.message : 'Invalid printPrices' },
            { status: 400 }
          )
        }
      }
    }

    const { data: existing, error: existingError } = await supabase
      .from('products')
      .select('id, metadata')
      .eq('id', productId)
      .single()

    if (existingError || !existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const existingMetadata =
      existing?.metadata && typeof existing.metadata === 'object' && !Array.isArray(existing.metadata)
        ? (existing.metadata as Record<string, unknown>)
        : {}

    const nextMetadata = parsed.isPrint
      ? (() => {
          const base = { ...existingMetadata } as Record<string, unknown>
          delete base.printOptions
          delete base.printPrices
          delete base.printBundle
          delete base.printFrameOrder
          delete base.printMockupDisplaySizes
          delete base.printMockupPlacement
          delete base.printMockupBackgroundUrl
          delete base.originalBundle
          delete base.soldOut
          const printMeta = buildProductPrintMetadata({
            isPrint: true,
            printBundle: parsed.printBundle ?? null,
            printOptions: parsed.printOptions,
            printPrices: parsed.printPrices,
            printFrameOrder: parsed.printFrameOrder,
            mockupDisplaySizes: parsed.printMockupDisplaySizes,
            mockupPlacement: parsed.printMockupPlacement,
            mockupBackgroundUrl: parsed.printMockupBackgroundUrl,
          })
          return { ...base, ...(printMeta ?? {}) }
        })()
      : (() => {
          const rest = { ...existingMetadata } as Record<string, unknown>
          delete rest.printOptions
          delete rest.printPrices
          delete rest.printBundle
          delete rest.printFrameOrder
          delete rest.printMockupDisplaySizes
          delete rest.printMockupPlacement
          delete rest.printMockupBackgroundUrl
          delete rest.originalBundle
          delete rest.soldOut
          const originalMeta = buildProductOriginalMetadata({
            isPrint: false,
            originalBundle: (parsed.originalBundle as OriginalBundleConfig | null) ?? null,
            soldOut: Boolean(parsed.soldOut),
          })
          return { ...rest, ...(originalMeta ?? {}) }
        })()

    const compareAtCents = typeof parsed.compareAtPrice === 'number' ? toCents(parsed.compareAtPrice) : null

    const { error: productError } = await supabase
      .from('products')
      .update({
        slug: parsed.slug,
        title: parsed.title,
        description: parsed.description || null,
        status: parsed.status,
        brand: parsed.brand || null,
        dimensions: parsed.dimensions || '',
        medium: parsed.medium || '',
        year: parsed.year || '',
        is_print: parsed.isPrint,
        metadata: Object.keys(nextMetadata).length > 0 ? nextMetadata : null,
      })
      .eq('id', productId)

    if (productError) {
      return NextResponse.json({ error: productError.message }, { status: 400 })
    }

    await supabase.from('product_categories').delete().eq('product_id', productId)

    if (parsed.categoryIds.length > 0) {
      const categoryLinks = parsed.categoryIds.map((categoryId) => ({
        product_id: productId,
        category_id: categoryId,
      }))
      const { error: categoriesError } = await supabase.from('product_categories').insert(categoryLinks)
      if (categoriesError) {
        return NextResponse.json({ error: `Failed to link categories: ${categoriesError.message}` }, { status: 400 })
      }
    }

    await supabase.from('product_images').delete().eq('product_id', productId)
    if (parsed.imageUrl) {
      const { error: imageError } = await supabase.from('product_images').insert({
        product_id: productId,
        file_path: parsed.imageUrl,
        alt: parsed.imageAlt || parsed.title,
        sort_order: 0,
      })
      if (imageError) {
        return NextResponse.json({ error: `Failed to save product image: ${imageError.message}` }, { status: 400 })
      }
    }

    const { data: variantRows } = await supabase
      .from('variants')
      .select('id')
      .eq('product_id', productId)
      .order('created_at', { ascending: true })

    let variantId: string

    if (variantRows && variantRows.length > 0) {
      variantId = variantRows[0].id
      const { error: variantError } = await supabase
        .from('variants')
        .update({
          sku: parsed.sku,
          option1: parsed.option1 || null,
          option2: parsed.option2 || null,
          option3: parsed.option3 || null,
        })
        .eq('id', variantId)

      if (variantError) {
        return NextResponse.json({ error: variantError.message }, { status: 400 })
      }
    } else {
      const { data: newVariant, error: variantError } = await supabase
        .from('variants')
        .insert({
          product_id: productId,
          sku: parsed.sku,
          option1: parsed.option1 || null,
          option2: parsed.option2 || null,
          option3: parsed.option3 || null,
        })
        .select('id')
        .single()

      if (variantError || !newVariant) {
        return NextResponse.json({ error: variantError?.message || 'Failed to create variant' }, { status: 400 })
      }
      variantId = newVariant.id
    }

    const { data: priceRow } = await supabase.from('prices').select('id').eq('variant_id', variantId).maybeSingle()

    const variantPriceCents = resolveVariantPriceCents({
      isPrint: parsed.isPrint,
      priceUsd,
      printPrices: parsed.printPrices,
      printBundle: parsed.printBundle ?? null,
      originalBundle: (parsed.originalBundle as OriginalBundleConfig | null) ?? null,
    })

    if (priceRow) {
      const { error: priceError } = await supabase
        .from('prices')
        .update({
          currency: 'USD',
          amount_cents: variantPriceCents,
          compare_at_cents: compareAtCents,
        })
        .eq('variant_id', variantId)

      if (priceError) {
        return NextResponse.json({ error: `Failed to update price: ${priceError.message}` }, { status: 400 })
      }
    } else {
      const { error: priceError } = await supabase.from('prices').insert({
        variant_id: variantId,
        currency: 'USD',
        amount_cents: variantPriceCents,
        compare_at_cents: compareAtCents,
      })
      if (priceError) {
        return NextResponse.json({ error: `Failed to create price: ${priceError.message}` }, { status: 400 })
      }
    }

    const { data: invRow } = await supabase.from('inventory').select('variant_id').eq('variant_id', variantId).maybeSingle()

    if (invRow) {
      const { error: inventoryError } = await supabase
        .from('inventory')
        .update({
          quantity: parsed.quantity,
          low_stock_threshold: parsed.lowStockThreshold,
        })
        .eq('variant_id', variantId)

      if (inventoryError) {
        return NextResponse.json({ error: `Failed to update inventory: ${inventoryError.message}` }, { status: 400 })
      }
    } else {
      const { error: inventoryError } = await supabase.from('inventory').insert({
        variant_id: variantId,
        quantity: parsed.quantity,
        low_stock_threshold: parsed.lowStockThreshold,
      })
      if (inventoryError) {
        return NextResponse.json({ error: `Failed to create inventory: ${inventoryError.message}` }, { status: 400 })
      }
    }

    if (parsed.prodigiSku?.trim()) {
      const { error: prodigiMapError } = await supabase.from('variant_fulfillment_mappings').upsert(
        {
          variant_id: variantId,
          prodigi_sku: parsed.prodigiSku.trim(),
          shipping_method: parsed.prodigiShippingMethod,
          sizing: parsed.prodigiSizing,
          attributes: parsed.prodigiAttributes,
          asset_print_area: parsed.prodigiPrintArea || 'default',
          is_active: true,
        },
        { onConflict: 'variant_id' }
      )

      if (prodigiMapError) {
        return NextResponse.json({ error: `Failed to save Prodigi mapping: ${prodigiMapError.message}` }, { status: 400 })
      }
    } else {
      await supabase.from('variant_fulfillment_mappings').delete().eq('variant_id', variantId)
    }

    return NextResponse.json({ success: true, productId }, { status: 200 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: error.issues[0]?.message || 'Invalid product payload',
          fieldErrors: zodIssuesToFieldErrors(error.issues),
        },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: productId } = await context.params

    if (!productId?.trim()) {
      return NextResponse.json({ error: 'Product id is required' }, { status: 400 })
    }

    const supabase = await createClient()

    const { data: existing, error: existingError } = await supabase
      .from('products')
      .select('id, title')
      .eq('id', productId)
      .maybeSingle()

    if (existingError) {
      return NextResponse.json({ error: existingError.message }, { status: 400 })
    }
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const { error: deleteError } = await supabase.from('products').delete().eq('id', productId)

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, productId, title: existing.title })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
