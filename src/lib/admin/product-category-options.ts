/** Admin product form category row (server- and client-safe). */
export interface CategoryOption {
  id: string
  name: string
  slug: string
  parent_id: string | null
  parent: { name: string; slug: string } | null
}

/** Resolves `parent` from `parent_id` using the same row set (no PostgREST parent embed). */
export function normalizeCategoryOptions(
  raw: { id: string; name: string; slug: string; parent_id: string | null }[] | null
): CategoryOption[] {
  if (!raw?.length) return []
  const byId = new Map(raw.map((c) => [c.id, c]))
  return raw.map((c) => {
    let parent: { name: string; slug: string } | null = null
    if (c.parent_id) {
      const p = byId.get(c.parent_id)
      if (p) parent = { slug: p.slug, name: p.name }
    }
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      parent_id: c.parent_id,
      parent,
    }
  })
}
