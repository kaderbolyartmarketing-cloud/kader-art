'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import type { CategoryOption } from '@/lib/admin/product-category-options'

type GroupedCategories = {
  roots: CategoryOption[]
  byParent: Map<string, CategoryOption[]>
}

type Props = {
  categories: CategoryOption[]
  selectedIds: string[]
  onToggle: (categoryId: string) => void
  invalid?: boolean
  /** Used in URL hints beneath each option. */
  productSlug?: string
}

function groupCategories(categories: CategoryOption[]): GroupedCategories {
  const roots = categories
    .filter((c) => !c.parent_id)
    .sort((a, b) => a.name.localeCompare(b.name))
  const byParent = new Map<string, CategoryOption[]>()
  for (const category of categories) {
    if (!category.parent_id) continue
    const list = byParent.get(category.parent_id) ?? []
    list.push(category)
    byParent.set(category.parent_id, list)
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name))
  }
  return { roots, byParent }
}

function storefrontPath(category: CategoryOption, productSlug: string): string {
  if (category.parent?.slug) {
    return `/artwork/${category.parent.slug}/${category.slug}/${productSlug}`
  }
  return `/artwork/${category.slug}/${productSlug}`
}

function selectionLabel(category: CategoryOption): string {
  return category.parent ? `${category.parent.name} › ${category.name}` : category.name
}

type CategoryOptionCardProps = {
  category: CategoryOption
  selected: boolean
  productSlug: string
  onToggle: (categoryId: string) => void
  /** Shown on parent-only rows inside a collection group. */
  urlKind?: 'two-part' | 'sub-collection'
  /** When set, show only the child name (the group title already names the parent). */
  compactLabel?: boolean
  /** Override the visible label (e.g. "All paintings" for a parent row). */
  labelOverride?: string
}

function CategoryOptionCard({
  category,
  selected,
  productSlug,
  onToggle,
  urlKind,
  compactLabel = false,
  labelOverride,
}: CategoryOptionCardProps) {
  const label = labelOverride ?? (compactLabel ? category.name : selectionLabel(category))

  return (
    <button
      type="button"
      className={`admin-category-option${selected ? ' is-selected' : ''}`}
      onClick={() => onToggle(category.id)}
      aria-pressed={selected}
    >
      <span className="admin-category-option-check" aria-hidden>
        {selected ? <Check size={14} strokeWidth={2.5} /> : null}
      </span>
      <span className="admin-category-option-copy">
        <span className="admin-category-option-label">{label}</span>
        <span className="admin-category-option-path">{storefrontPath(category, productSlug)}</span>
      </span>
      {urlKind ? (
        <span
          className={`admin-category-option-badge${urlKind === 'two-part' ? ' is-url' : ' is-sub'}`}
        >
          {urlKind === 'two-part' ? '2-part URL' : 'Sub-collection'}
        </span>
      ) : null}
    </button>
  )
}

type CategoryGroupProps = {
  root: CategoryOption
  subcategories: CategoryOption[]
  selectedIds: string[]
  productSlug: string
  onToggle: (categoryId: string) => void
}

function CategoryGroup({
  root,
  subcategories,
  selectedIds,
  productSlug,
  onToggle,
}: CategoryGroupProps) {
  const selectedInGroup = [root, ...subcategories].filter((category) =>
    selectedIds.includes(category.id)
  )
  const [openOverride, setOpenOverride] = useState<boolean | null>(null)
  const open = openOverride ?? selectedInGroup.length > 0

  return (
    <section className={`admin-category-group${selectedInGroup.length > 0 ? ' has-selection' : ''}`}>
      <button
        type="button"
        className="admin-category-group-header"
        onClick={() => setOpenOverride(!open)}
        aria-expanded={open}
      >
        <ChevronDown
          className={`admin-category-group-chevron${open ? ' open' : ''}`}
          size={16}
          aria-hidden
        />
        <span className="admin-category-group-title">{root.name}</span>
        <span className="admin-category-group-badges">
          <span className="admin-category-group-badge is-muted">
            {subcategories.length} sub-collection{subcategories.length === 1 ? '' : 's'}
          </span>
          {selectedInGroup.length > 0 ? (
            <span className="admin-category-group-badge is-active">
              {selectedInGroup.length} selected
            </span>
          ) : null}
        </span>
      </button>

      {open ? (
        <div className="admin-category-group-body">
          <p className="admin-category-group-help">
            Pick the parent alone for a shorter storefront URL, or choose a sub-collection for a
            more specific gallery path.
          </p>
          <CategoryOptionCard
            category={root}
            selected={selectedIds.includes(root.id)}
            productSlug={productSlug}
            onToggle={onToggle}
            urlKind="two-part"
            labelOverride={`All ${root.name.toLowerCase()}`}
          />
          {subcategories.map((child) => (
            <CategoryOptionCard
              key={child.id}
              category={child}
              selected={selectedIds.includes(child.id)}
              productSlug={productSlug}
              onToggle={onToggle}
              urlKind="sub-collection"
              compactLabel
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export default function CategorySelector({
  categories,
  selectedIds,
  onToggle,
  invalid = false,
  productSlug = 'your-product-slug',
}: Props) {
  const grouped = useMemo(() => groupCategories(categories), [categories])
  const hasSubcollectionsInCatalog = useMemo(
    () => categories.some((category) => category.parent_id),
    [categories]
  )

  const selectedCategories = useMemo(
    () => categories.filter((category) => selectedIds.includes(category.id)),
    [categories, selectedIds]
  )

  const standaloneRoots = grouped.roots.filter(
    (root) => (grouped.byParent.get(root.id) ?? []).length === 0
  )
  const collectionRoots = grouped.roots.filter(
    (root) => (grouped.byParent.get(root.id) ?? []).length > 0
  )

  if (categories.length === 0) {
    return (
      <p className="form-help">
        No categories found. Create a category first to match storefront URL structure.
      </p>
    )
  }

  return (
    <div className={`admin-category-selector${invalid ? ' is-invalid' : ''}`}>
      {!hasSubcollectionsInCatalog ? (
        <p className="admin-category-selector-notice">
          Sub-collections are not in your database yet, so only top-level categories are listed.
          Apply <code>015_category_hierarchy.sql</code> in the Supabase SQL editor, then refresh
          this page.
        </p>
      ) : null}

      <div className="admin-category-selector-summary">
        {selectedCategories.length === 0 ? (
          <p className="admin-category-selector-empty">Select at least one category below.</p>
        ) : (
          <>
            <p className="admin-category-selector-count">
              {selectedCategories.length} categor{selectedCategories.length === 1 ? 'y' : 'ies'}{' '}
              selected
            </p>
            <div className="admin-category-selector-chips">
              {selectedCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="admin-category-selector-chip"
                  onClick={() => onToggle(category.id)}
                  title="Remove category"
                >
                  <span>{selectionLabel(category)}</span>
                  <X size={14} aria-hidden />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {standaloneRoots.length > 0 ? (
        <div className="admin-category-standalone">
          <p className="admin-category-section-label">Top-level categories</p>
          <div className="admin-category-standalone-grid">
            {standaloneRoots.map((category) => (
              <CategoryOptionCard
                key={category.id}
                category={category}
                selected={selectedIds.includes(category.id)}
                productSlug={productSlug}
                onToggle={onToggle}
              />
            ))}
          </div>
        </div>
      ) : null}

      {collectionRoots.length > 0 ? (
        <div className="admin-category-collections">
          <p className="admin-category-section-label">Collections with sub-categories</p>
          {collectionRoots.map((root) => (
            <CategoryGroup
              key={root.id}
              root={root}
              subcategories={grouped.byParent.get(root.id) ?? []}
              selectedIds={selectedIds}
              productSlug={productSlug}
              onToggle={onToggle}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
