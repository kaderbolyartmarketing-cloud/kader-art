/**
 * Storefront URLs:
 * - /artwork/{topLevel}/{productSlug} — top-level only (e.g. pottery, or legacy paintings)
 * - /artwork/{topLevel}/{subSlug}/{productSlug} — sub-collection (e.g. paintings › abstracts)
 */

export type LinkedCategory = {
  id: string
  slug: string
  name: string
  parent_id: string | null
  parent?: { slug: string; name: string } | null
}

/** Flat row from `categories` — used to resolve parent without PostgREST embed (FK optional in API cache). */
export type CategoryLookupRow = {
  id: string
  slug: string
  name: string
  parent_id: string | null
}

export function buildCategoryById(rows: CategoryLookupRow[] | null | undefined): Map<string, CategoryLookupRow> {
  return new Map((rows ?? []).map((c) => [c.id, c]))
}

/** Merge canonical slug/name/parent_id from `categories` table by id (nested selects omit `parent_id` when column absent). */
export function hydrateLinkedCategories(
  cats: LinkedCategory[],
  byId: Map<string, CategoryLookupRow>
): LinkedCategory[] {
  return cats.map((c) => {
    const row = byId.get(c.id)
    if (!row) return c
    return {
      ...c,
      slug: row.slug,
      name: row.name,
      parent_id: row.parent_id ?? null,
    }
  })
}

/** Fills `parent` on linked categories when the API returns only `parent_id` (no nested embed). */
export function enrichLinkedCategories(
  cats: LinkedCategory[],
  byId: Map<string, CategoryLookupRow>
): LinkedCategory[] {
  return cats.map((c) => {
    if (c.parent?.slug) return c
    if (!c.parent_id) return c
    const p = byId.get(c.parent_id)
    if (!p) return c
    return { ...c, parent: { slug: p.slug, name: p.name } }
  })
}

export function parseLinkedCategories(raw: unknown): LinkedCategory[] {
  const rows = raw as { categories: unknown }[] | null
  if (!Array.isArray(rows)) return []
  const out: LinkedCategory[] = []
  for (const row of rows) {
    const c = row.categories as Record<string, unknown> | null | undefined
    if (!c || typeof c.slug !== 'string' || typeof c.name !== 'string') continue
    const parRaw = c.parent as { slug?: unknown; name?: unknown } | null | undefined
    const parent =
      parRaw && typeof parRaw.slug === 'string'
        ? {
            slug: parRaw.slug,
            name: typeof parRaw.name === 'string' ? parRaw.name : parRaw.slug,
          }
        : null
    const pid = c.parent_id
    out.push({
      id: typeof c.id === 'string' ? c.id : String(c.id ?? ''),
      slug: c.slug,
      name: c.name,
      parent_id: typeof pid === 'string' ? pid : null,
      parent,
    })
  }
  return out
}

/** Deterministic: prefer sub-collection link when present. */
export function resolveStorefrontProductPath(productSlug: string, cats: LinkedCategory[]): string {
  const p = productSlug.trim()
  if (!p) return '/artwork'

  const children = cats
    .filter((c) => c.parent_id && c.parent?.slug)
    .sort((a, b) => a.slug.localeCompare(b.slug))
  const primaryChild = children[0]
  if (primaryChild?.parent?.slug) {
    return `/artwork/${primaryChild.parent.slug}/${primaryChild.slug}/${p}`
  }

  const roots = cats.filter((c) => !c.parent_id).sort((a, b) => a.slug.localeCompare(b.slug))
  const root = roots[0]
  if (root) return `/artwork/${root.slug}/${p}`

  return `/artwork/${p}`
}

/** Top-level category of the canonical path (same rule as `resolveStorefrontProductPath`). */
export function primaryTopCategorySlug(cats: LinkedCategory[]): string | null {
  const child = cats
    .filter((c) => c.parent_id && c.parent?.slug)
    .sort((a, b) => a.slug.localeCompare(b.slug))[0]
  if (child?.parent?.slug) return child.parent.slug
  const root = cats.filter((c) => !c.parent_id).sort((a, b) => a.slug.localeCompare(b.slug))[0]
  return root?.slug ?? null
}

/** For admin table grouping + labels */
export function resolveAdminCategoryPresentation(cats: LinkedCategory[]): {
  groupKey: string
  categoryLabel: string
  topSlug?: string
  subSlug?: string
} {
  const children = cats
    .filter((c) => c.parent_id && c.parent?.slug)
    .sort((a, b) => a.slug.localeCompare(b.slug))
  if (children.length > 0) {
    const c = children[0]
    const top = c.parent!.slug
    return {
      groupKey: top,
      categoryLabel: `${c.parent!.name} › ${c.name}`,
      topSlug: top,
      subSlug: c.slug,
    }
  }

  const roots = cats.filter((c) => !c.parent_id).sort((a, b) => a.slug.localeCompare(b.slug))
  if (roots[0]) {
    return {
      groupKey: roots[0].slug,
      categoryLabel: roots[0].name,
      topSlug: roots[0].slug,
    }
  }

  return {
    groupKey: 'uncategorized',
    categoryLabel: 'Uncategorized',
  }
}

/**
 * @param topSlug - Top-level artwork area (paintings, prints, pottery, …)
 * @param productSlug - Product slug
 * @param subSlug - Optional sub-collection (abstracts, animal-migrations, …)
 */
export function storefrontProductPath(
  topSlug: string | null | undefined,
  productSlug: string,
  subSlug?: string | null
): string {
  const p = productSlug.trim()
  if (!p) return '/artwork'
  const t = topSlug?.trim()
  if (!t) return `/artwork/${p}`
  const s = subSlug?.trim()
  if (s) return `/artwork/${t}/${s}/${p}`
  return `/artwork/${t}/${p}`
}
