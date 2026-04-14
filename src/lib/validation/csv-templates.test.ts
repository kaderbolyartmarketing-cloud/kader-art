import { describe, expect, it } from 'vitest'
import { buildImportCsvTemplate } from './csv-templates'

describe('buildImportCsvTemplate', () => {
  it('includes hierarchy columns only for hierarchy and full variants', () => {
    const standard = buildImportCsvTemplate('standard')
    expect(standard).toContain('category_slugs')
    expect(standard).not.toContain('top_category_slug')

    const hierarchy = buildImportCsvTemplate('hierarchy')
    expect(hierarchy).toContain('top_category_slug')
    expect(hierarchy).toContain('subcategory_slug')
    expect(hierarchy).toContain('paintings')
    expect(hierarchy).toContain('abstracts')

    const full = buildImportCsvTemplate('full')
    expect(full).toContain('prodigi_sku')
    expect(full).toContain('top_category_slug')
  })
})
