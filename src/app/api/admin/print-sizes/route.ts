import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { createClient } from '@/lib/supabase/server'
import {
  normalizePrintSizeCatalogForSave,
  validatePrintSizeCatalog,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes'
import { fetchPrintSizeCatalog, savePrintSizeCatalog } from '@/lib/supabase/print-size-catalog'

const applyToSchema = z.object({
  canvas: z.object({
    fullFrame: z.boolean(),
    scrollFrame: z.boolean(),
    unframe: z.boolean(),
  }),
  paper: z.object({
    fullFrame: z.boolean(),
    unframe: z.boolean(),
  }),
})

const sizeSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  sortOrder: z.number().int().nonnegative().optional(),
  applyTo: applyToSchema,
})

const bodySchema = z.object({
  sizes: z.array(sizeSchema).min(1),
})

export async function GET() {
  try {
    await requireAdmin()
    const supabase = await createClient()
    const sizes = await fetchPrintSizeCatalog(supabase)
    return NextResponse.json({ sizes })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unauthorized'
    const status = message.includes('Admin') ? 401 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requireAdmin()
    const supabase = await createClient()
    const json = await request.json().catch(() => null)
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid request' },
        { status: 400 }
      )
    }

    const sizes: PrintSizeDefinition[] = parsed.data.sizes.map((s, index) => ({
      id: s.id,
      label: s.label,
      sortOrder: s.sortOrder ?? index,
      applyTo: s.applyTo,
    }))

    const validationError = validatePrintSizeCatalog(sizes)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const normalized = normalizePrintSizeCatalogForSave(sizes)
    const { error } = await savePrintSizeCatalog(supabase, normalized, admin.user.email)
    if (error) {
      return NextResponse.json({ error }, { status: 500 })
    }

    return NextResponse.json({ sizes: normalized })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to save'
    const status = message.includes('Admin') ? 401 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
