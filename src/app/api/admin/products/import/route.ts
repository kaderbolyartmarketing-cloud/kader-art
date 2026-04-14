import { NextRequest, NextResponse } from 'next/server'
import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { createClient } from '../../../../../lib/supabase/server'
import { requireAdmin } from '../../../../../lib/auth/admin'
import {
  transformSquarespaceRows,
  type NormalizedImportRow,
  type SquarespaceRow,
} from '../../../../../lib/migration/squarespace'
import { csvRowSchema, type ImportResult } from '../../../../../lib/validation/csv'
import { resolveCsvRowCategoryIds } from '../../../../../lib/validation/resolve-csv-categories'

/** Squarespace “Products” export columns; normalized rows use inventory_quantity, product_slug, etc. */
function isSquarespaceProductExport(rows: Record<string, unknown>[]): boolean {
  if (rows.length === 0) return false
  return Object.prototype.hasOwnProperty.call(rows[0], 'Product URL')
}

function normalizedImportRowsToParseRecords(rows: NormalizedImportRow[]): Record<string, string>[] {
  return rows.map((r) => {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(r)) {
      out[k] = v === undefined || v === null ? '' : String(v)
    }
    return out
  })
}

export async function POST(request: NextRequest) {
  try {
    // Verify admin access
    await requireAdmin()
    
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'File must be a CSV' },
        { status: 400 }
      )
    }

    const csvText = await file.text()
    const records = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Record<string, string>[]

    const rowsForImport: Record<string, string>[] = isSquarespaceProductExport(records)
      ? normalizedImportRowsToParseRecords(transformSquarespaceRows(records as SquarespaceRow[]))
      : records

    const supabase = await createClient()
    const result: ImportResult = {
      success: true,
      processed: 0,
      created: 0,
      updated: 0,
      errors: []
    }

    // Process each row (Squarespace exports are transformed so Stock → inventory_quantity, etc.)
    for (let i = 0; i < rowsForImport.length; i++) {
      const row = rowsForImport[i]
      result.processed++

      try {
        // Validate row data
        const validatedRow = csvRowSchema.parse(row)

        // Check if product exists
        const { data: existingProduct } = await supabase
          .from('products')
          .select('id')
          .eq('slug', validatedRow.product_slug)
          .single()

        let productId: string

        if (existingProduct) {
          // Update existing product
          const { error: productError } = await supabase
            .from('products')
            .update({
              title: validatedRow.product_title,
              description: validatedRow.product_description,
              status: validatedRow.product_status,
              dimensions: validatedRow.dimensions,
              medium: validatedRow.medium,
              year: validatedRow.year,
              is_print: validatedRow.is_print,
            })
            .eq('slug', validatedRow.product_slug)

          if (productError) {
            result.errors.push({
              row: i + 2, // +2 because CSV is 1-indexed and we skip header
              message: `Failed to update product: ${productError.message}`
            })
            continue
          }

          productId = existingProduct.id
          result.updated++
        } else {
          // Create new product
          const { data: newProduct, error: productError } = await supabase
            .from('products')
            .insert({
              slug: validatedRow.product_slug,
              title: validatedRow.product_title,
              description: validatedRow.product_description,
              status: validatedRow.product_status,
              dimensions: validatedRow.dimensions,
              medium: validatedRow.medium,
              year: validatedRow.year,
              is_print: validatedRow.is_print,
            })
            .select('id')
            .single()

          if (productError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to create product: ${productError.message}`
            })
            continue
          }

          productId = newProduct.id
          result.created++
        }

        // Handle categories (flat category_slugs and/or top_category_slug + subcategory_slug)
        const hasCategoryInput =
          validatedRow.top_category_slug.length > 0 ||
          validatedRow.subcategory_slug.length > 0 ||
          validatedRow.category_slugs.length > 0

        if (hasCategoryInput) {
          const { categoryIds, error: categoryResolveError } = await resolveCsvRowCategoryIds(
            supabase,
            validatedRow
          )

          if (categoryResolveError) {
            result.errors.push({
              row: i + 2,
              message: categoryResolveError,
            })
            continue
          }

          await supabase.from('product_categories').delete().eq('product_id', productId)

          if (categoryIds.length > 0) {
            const categoryLinks = categoryIds.map((categoryId) => ({
              product_id: productId,
              category_id: categoryId,
            }))

            const { error: linkError } = await supabase.from('product_categories').insert(categoryLinks)

            if (linkError) {
              result.errors.push({
                row: i + 2,
                message: `Failed to link categories: ${linkError.message}`,
              })
            }
          }
        }

        // Handle images
        if (validatedRow.image_urls.length > 0) {
          // Remove existing images
          await supabase
            .from('product_images')
            .delete()
            .eq('product_id', productId)

          // Add new images
          const imageInserts = validatedRow.image_urls.map((url, index) => ({
            product_id: productId,
            file_path: url,
            alt: `${validatedRow.product_title} - Image ${index + 1}`,
            sort_order: index,
          }))

          const { error: imageError } = await supabase
            .from('product_images')
            .insert(imageInserts)

          if (imageError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to add images: ${imageError.message}`
            })
          }
        }

        // Handle variant
        const { data: existingVariant } = await supabase
          .from('variants')
          .select('id')
          .eq('sku', validatedRow.sku)
          .single()

        let variantId: string

        if (existingVariant) {
          // Update existing variant
          const { error: variantError } = await supabase
            .from('variants')
            .update({
              product_id: productId,
              option1: validatedRow.option1,
              option2: validatedRow.option2,
              option3: validatedRow.option3,
            })
            .eq('sku', validatedRow.sku)

          if (variantError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to update variant: ${variantError.message}`
            })
            continue
          }

          variantId = existingVariant.id
        } else {
          // Create new variant
          const { data: newVariant, error: variantError } = await supabase
            .from('variants')
            .insert({
              product_id: productId,
              sku: validatedRow.sku,
              option1: validatedRow.option1,
              option2: validatedRow.option2,
              option3: validatedRow.option3,
            })
            .select('id')
            .single()

          if (variantError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to create variant: ${variantError.message}`
            })
            continue
          }

          variantId = newVariant.id
        }

        // Handle price
        const { data: existingPrice } = await supabase
          .from('prices')
          .select('id')
          .eq('variant_id', variantId)
          .single()

        if (existingPrice) {
          // Update existing price
          const { error: priceError } = await supabase
            .from('prices')
            .update({
              currency: validatedRow.currency,
              amount_cents: validatedRow.price,
              compare_at_cents: validatedRow.compare_at_price,
            })
            .eq('variant_id', variantId)

          if (priceError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to update price: ${priceError.message}`
            })
          }
        } else {
          // Create new price
          const { error: priceError } = await supabase
            .from('prices')
            .insert({
              variant_id: variantId,
              currency: validatedRow.currency,
              amount_cents: validatedRow.price,
              compare_at_cents: validatedRow.compare_at_price,
            })

          if (priceError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to create price: ${priceError.message}`
            })
          }
        }

        // Handle inventory
        const { data: existingInventory } = await supabase
          .from('inventory')
          .select('variant_id')
          .eq('variant_id', variantId)
          .single()

        if (existingInventory) {
          // Update existing inventory
          const { error: inventoryError } = await supabase
            .from('inventory')
            .update({
              quantity: validatedRow.inventory_quantity,
            })
            .eq('variant_id', variantId)

          if (inventoryError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to update inventory: ${inventoryError.message}`
            })
          }
        } else {
          // Create new inventory
          const { error: inventoryError } = await supabase
            .from('inventory')
            .insert({
              variant_id: variantId,
              quantity: validatedRow.inventory_quantity,
            })

          if (inventoryError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to create inventory: ${inventoryError.message}`
            })
          }
        }

        // Optional Prodigi fulfillment mapping (variant ↔ Prodigi SKU)
        if (validatedRow.prodigi_sku?.trim()) {
          const { error: prodigiMapError } = await supabase
            .from('variant_fulfillment_mappings')
            .upsert(
              {
                variant_id: variantId,
                prodigi_sku: validatedRow.prodigi_sku.trim(),
                shipping_method: validatedRow.prodigi_shipping_method,
                sizing: validatedRow.prodigi_sizing,
                attributes: validatedRow.prodigi_attributes,
                asset_print_area: validatedRow.prodigi_print_area,
                is_active: true,
              },
              { onConflict: 'variant_id' }
            )

          if (prodigiMapError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to save Prodigi mapping: ${prodigiMapError.message}`,
            })
          }
        }

        // Handle print options if this is a print product
        if (validatedRow.is_print) {
          // Store print options as JSON in product metadata
          const printOptions = {
            canvas: {
              fullFrame: validatedRow.print_canvas_full_frame,
              scrollFrame: validatedRow.print_canvas_scroll_frame,
              noFrame: validatedRow.print_canvas_no_frame,
            },
            paper: {
              fullFrame: validatedRow.print_paper_full_frame,
              scrollFrame: validatedRow.print_paper_scroll_frame,
              noFrame: validatedRow.print_paper_no_frame,
            },
          };

          // Update product with print options
          const { error: printOptionsError } = await supabase
            .from('products')
            .update({
              metadata: { printOptions },
            })
            .eq('id', productId);

          if (printOptionsError) {
            result.errors.push({
              row: i + 2,
              message: `Failed to save print options: ${printOptionsError.message}`
            });
          }
        }

      } catch (error) {
        if (error instanceof z.ZodError) {
          result.errors.push({
            row: i + 2,
            field: error.issues[0]?.path.join('.'),
            message: error.issues[0]?.message || 'Validation error'
          })
        } else {
          result.errors.push({
            row: i + 2,
            message: error instanceof Error ? error.message : 'Unknown error'
          })
        }
      }
    }

    result.success = result.errors.length === 0

    return NextResponse.json(result)

  } catch (error) {
    console.error('CSV import error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
