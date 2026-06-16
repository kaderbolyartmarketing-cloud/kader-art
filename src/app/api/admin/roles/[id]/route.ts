import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireSuperAdmin } from '@/lib/auth/admin'
import { ALL_ADMIN_PAGE_KEYS } from '@/lib/auth/admin-pages'
import { createServiceClient } from '@/lib/supabase/service'

const patchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  page_keys: z.array(z.string()).min(1).optional(),
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin()
    const { id } = await context.params
    const parsed = patchSchema.parse(await request.json())
    const service = createServiceClient()

    const { data: existing, error: loadError } = await service
      .from('admin_roles')
      .select('id, slug, is_system')
      .eq('id', id)
      .single()

    if (loadError || !existing) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 })
    }

    if (existing.slug === 'super_admin') {
      return NextResponse.json({ error: 'Super Admin permissions cannot be edited' }, { status: 400 })
    }

    if (parsed.page_keys) {
      if (parsed.page_keys.includes('*')) {
        return NextResponse.json({ error: 'Wildcard page access is reserved for Super Admin' }, { status: 400 })
      }
      const invalid = parsed.page_keys.filter((k) => !ALL_ADMIN_PAGE_KEYS.includes(k as never))
      if (invalid.length > 0) {
        return NextResponse.json({ error: `Invalid page keys: ${invalid.join(', ')}` }, { status: 400 })
      }
    }

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (parsed.name != null) patch.name = parsed.name
    if (parsed.description != null) patch.description = parsed.description
    if (parsed.page_keys != null) patch.page_keys = parsed.page_keys

    const { data, error } = await service.from('admin_roles').update(patch).eq('id', id).select().single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ role: data })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid role' }, { status: 400 })
    }
    const message = error instanceof Error ? error.message : 'Failed to update role'
    return NextResponse.json({ error: message }, { status: 403 })
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin()
    const { id } = await context.params
    const service = createServiceClient()

    const { data: existing, error: loadError } = await service
      .from('admin_roles')
      .select('id, slug, is_system')
      .eq('id', id)
      .single()

    if (loadError || !existing) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 })
    }

    if (existing.is_system) {
      return NextResponse.json({ error: 'System roles cannot be deleted' }, { status: 400 })
    }

    const { count } = await service
      .from('admin_users')
      .select('id', { count: 'exact', head: true })
      .eq('role_id', id)

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        { error: 'Reassign users to another role before deleting this role.' },
        { status: 400 }
      )
    }

    const { error } = await service.from('admin_roles').delete().eq('id', id)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete role'
    return NextResponse.json({ error: message }, { status: 403 })
  }
}
