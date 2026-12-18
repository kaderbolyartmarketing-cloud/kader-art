import { describe, expect, it } from 'vitest'
import { buildMerchantItemId, MERCHANT_ID_MAX_LENGTH } from './merchant-id'
import type { VariantSelection } from './variant-url'
import type { PrintSizeDefinition } from './print-sizes'
import fixture from './merchant-id.fixture.json'

type FixtureItem = {
  sku: string | null
  slug: string
  isPrint: boolean
  topCategorySlug: string
  selection: VariantSelection
  legacyId: string
  id: string
}

const items = fixture.items as FixtureItem[]
const catalog = fixture.catalog as PrintSizeDefinition[]
const build = (item: FixtureItem) => buildMerchantItemId({ ...item, catalog })

describe('buildMerchantItemId: frozen live feed ids', () => {
  // These ids are registered in Google Merchant Center and Meta. Never update this fixture to make
  // a test pass: a changed id resets the item's history in Google.
  it('reproduces every id in the fixture exactly', () => {
    const mismatches = items.filter((item) => build(item) !== item.id).map((item) => item.legacyId)
    expect(mismatches).toEqual([])
  })

  it('keeps all 263 ids that already fit, including the SQ ids', () => {
    const kept = items.filter((item) => item.legacyId.length <= MERCHANT_ID_MAX_LENGTH)
    expect(kept).toHaveLength(263)
    for (const item of kept) expect(build(item)).toBe(item.legacyId)
    expect(kept.some((item) => item.legacyId.startsWith('SQ'))).toBe(true)
  })

  it('rebuilds the 236 long ids as 119 prints and 117 paintings', () => {
    const rebuilt = items.filter((item) => item.legacyId.length > MERCHANT_ID_MAX_LENGTH).map(build)
    expect(rebuilt).toHaveLength(236)
    expect(rebuilt.filter((id) => id.startsWith('KB-print-'))).toHaveLength(119)
    expect(rebuilt.filter((id) => id.startsWith('KB-painting-'))).toHaveLength(117)
  })

  it('never exceeds 50 characters and never repeats', () => {
    const ids = items.map(build)
    expect(Math.max(...ids.map((id) => id.length))).toBeLessThanOrEqual(MERCHANT_ID_MAX_LENGTH)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('buildMerchantItemId: format', () => {
  const longPrint = {
    sku: 'KB-PRINT-AFRICAN-PRARIE-9QTQ',
    slug: 'african-prarie',
    isPrint: true,
    topCategorySlug: 'prints',
  }

  it('uses category, artwork, finish and numeric size, lowercased', () => {
    expect(
      buildMerchantItemId({
        ...longPrint,
        selection: { material: 'canvas', frame: 'fullFrame', size: 'size-60x60-in' },
      })
    ).toBe('KB-print-african-prarie-9qtq-cff-60x60')
  })

  it('writes feet, decimals and catalog sizes as numbers', () => {
    const sel = (size: string, frame: VariantSelection['frame'] = 'scrollFrame') =>
      buildMerchantItemId({ ...longPrint, selection: { material: 'canvas', frame, size }, catalog })
    expect(sel('size-4x6-ft')).toBe('KB-print-african-prarie-9qtq-csf-4ftx6ft')
    expect(sel('size-24-5x70-5-in')).toBe('KB-print-african-prarie-9qtq-csf-24.5x70.5')
    expect(sel('size-6f5e9c6d', 'noFrame')).toBe('KB-print-african-prarie-9qtq-cnf-13x35')
  })

  it('treats KB-ORIGINAL skus as paintings and keeps the sku code when cutting long names', () => {
    expect(
      buildMerchantItemId({
        sku: 'KB-ORIGINAL-MIGRATION-LIGHT-REPRODUCTION-XZEM',
        slug: 'migration-light',
        isPrint: true,
        topCategorySlug: 'prints',
        selection: { material: 'canvas', frame: 'fullFrame', size: 'size-36x48-in' },
      })
    ).toBe('KB-painting-migration-light-xzem-cff-36x48')
  })

  it('gives the diptych pair the plain id and single panels -p1 / -p2', () => {
    const base = {
      sku: 'KB-ORIGINAL-HOMME-AND-FEMME-B4E4',
      slug: 'homme-and-femme-ivory-color',
      isPrint: true,
      topCategorySlug: 'prints',
    }
    const selection = { material: 'canvas', frame: 'scrollFrame', size: 'size-24-5x70-5-in' } as const
    expect(buildMerchantItemId({ ...base, selection: { ...selection, edition: 'pair' } })).toBe(
      'KB-painting-homme-and-femme-b4e4-csf-24.5x70.5'
    )
    expect(
      buildMerchantItemId({ ...base, selection: { ...selection, edition: 'individual', panel: 'panel-2' } })
    ).toBe('KB-painting-homme-and-femme-b4e4-csf-24.5x70.5-p2')
  })

  it('returns short ids unchanged', () => {
    expect(buildMerchantItemId({ sku: 'SQ1494863', slug: 'textile-41', selection: {} })).toBe('SQ1494863')
    expect(
      buildMerchantItemId({
        sku: 'KB-print-adondance',
        slug: 'abundance',
        isPrint: true,
        selection: { material: 'canvas', frame: 'fullFrame', size: 'size-36x48-in' },
      })
    ).toBe('KB-print-adondance-canvas-fullframe-size-36x48-in')
  })
})
