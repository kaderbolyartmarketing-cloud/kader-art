import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireSuperAdmin } from '@/lib/auth/admin'
import { ALL_ADMIN_PAGE_KEYS } from '@/lib/auth/admin-pages'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

const roleSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().optional().default(''),
  page_keys: z.array(z.string()).min(1),
})

function slugifyRoleName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
}

export async function GET() {
  try {
    await requireSuperAdmin()
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('admin_roles')
      .select('id, slug, name, description, page_keys, is_system, created_at, updated_at')
      .order('name', { ascending: true })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ roles: data ?? [] })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load roles'
    return NextResponse.json({ error: message }, { status: 403 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const parsed = roleSchema.parse(await request.json())

    if (parsed.page_keys.includes('*')) {
      return NextResponse.json(
        { error: 'Use the Super Admin role for full access instead of wildcard page keys.' },
        { status: 400 }
      )
    }

    const invalid = parsed.page_keys.filter((k) => !ALL_ADMIN_PAGE_KEYS.includes(k as never))
    if (invalid.length > 0) {
      return NextResponse.json({ error: `Invalid page keys: ${invalid.join(', ')}` }, { status: 400 })
    }

    const service = createServiceClient()
    const baseSlug = slugifyRoleName(parsed.name) || 'role'
    let slug = baseSlug
    let attempt = 0
    while (attempt < 5) {
      const { data, error } = await service
        .from('admin_roles')
        .insert({
          slug,
          name: parsed.name,
          description: parsed.description || null,
          page_keys: parsed.page_keys,
          is_system: false,
        })
        .select()
        .single()

      if (!error) {
        return NextResponse.json({ role: data }, { status: 201 })
      }
      if (error.code !== '23505') {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      attempt += 1
      slug = `${baseSlug}_${attempt}`
    }

    return NextResponse.json({ error: 'Could not create role' }, { status: 400 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid role' }, { status: 400 })
    }
    const message = error instanceof Error ? error.message : 'Failed to create role'
    return NextResponse.json({ error: message }, { status: 403 })
  }
}
