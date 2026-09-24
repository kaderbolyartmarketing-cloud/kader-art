import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '../../../../../lib/supabase/server'
import { requireAdmin } from '../../../../../lib/auth/admin'

const bulkStatusSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1).max(500),
  status: z.enum(['published', 'draft']),
})

/** Sets `status` on many products at once, for list-page bulk and row actions. */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin({ pageKey: 'products' })
    const parsed = bulkStatusSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: 'Provide product ids and a status of published or draft.' }, { status: 400 })
    }

    const { ids, status } = parsed.data
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('products')
      .update({ status })
      .in('id', ids)
      .select('id')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, status, updatedIds: (data ?? []).map((row) => row.id) })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (error instanceof Error && error.message === 'You do not have permission to access this area') {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
