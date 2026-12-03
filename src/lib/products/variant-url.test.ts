import { describe, expect, it } from 'vitest'
import {
  buildVariantId,
  buildVariantQuery,
  buildVariantUrl,
  enumerateVariants,
  hasVariantParams,
  parseVariantParams,
  resolveVariantSelection,
  type VariantSource,
} from './variant-url'
import { emptyPrintPricePayload } from './print-pricing'
import { emptyPrintOptionsShape, type PrintBundleConfig } from './print-bundle'
import type { OriginalBundleConfig } from './original-bundle'

function plainPrint(): VariantSource {
  const printOptions = emptyPrintOptionsShape()
  printOptions.canvas.fullFrame = ['24x36', '30x40']
  printOptions.canvas.noFrame = ['24x36']
  printOptions.paper.noFrame = ['12x18']
  const printPrices = emptyPrintPricePayload()
  printPrices.canvas.fullFrame = { '24x36': 45000, '30x40': 60000 }
  printPrices.canvas.noFrame = { '24x36': 30000 }
  printPrices.paper.noFrame = { '12x18': 8000 }
  return { isPrint: true, printOptions, printPrices }
}

function bundlePrint(): VariantSource {
  const pairOptions = emptyPrintOptionsShape()
  pairOptions.canvas.noFrame = ['24x36']
  const pairPrices = emptyPrintPricePayload()
  pairPrices.canvas.noFrame = { '24x36': 50000 }

  const indOptions = emptyPrintOptionsShape()
  indOptions.canvas.noFrame = ['24x36']
  const indPrices = emptyPrintPricePayload()
  indPrices.canvas.noFrame = { '24x36': 28000 }

  const printBundle: PrintBundleConfig = {
    enabled: true,
    panels: [
      { id: 'left', label: 'Left', sortOrder: 0 },
      { id: 'right', label: 'Right', sortOrder: 1 },
    ],
    pair: { allowedFrames: ['noFrame'], printOptions: pairOptions, printPrices: pairPrices },
    individual: { allowedFrames: ['noFrame'], printOptions: indOptions, printPrices: indPrices },
  }
  return { isPrint: true, printBundle }
}

function originalBundle(): VariantSource {
  const bundle: OriginalBundleConfig = {
    enabled: true,
    setPriceCents: 900000,
    panels: [
      { id: 'a', label: 'A', sortOrder: 0, priceCents: 500000 },
      { id: 'b', label: 'B', sortOrder: 1, priceCents: 0 },
    ],
  }
  return { isPrint: false, originalBundle: bundle }
}

describe('parse / build', () => {
  it('parses only known, well-typed params', () => {
    expect(
      parseVariantParams({ material: 'canvas', frame: 'bogus', size: ' 24x36 ', utm_source: 'x' })
    ).toEqual({ material: 'canvas', size: '24x36' })
  })

  it('reads URLSearchParams and the first array value', () => {
    expect(parseVariantParams(new URLSearchParams('material=paper&frame=noFrame'))).toEqual({
      material: 'paper',
      frame: 'noFrame',
    })
    expect(parseVariantParams({ material: ['paper', 'canvas'] })).toEqual({ material: 'paper' })
  })

  it('builds a stable, encoded query and replaces existing query on the base', () => {
    const sel = { size: '24 x 36', material: 'canvas', frame: 'fullFrame' } as const
    expect(buildVariantQuery(sel)).toBe('material=canvas&frame=fullFrame&size=24+x+36')
    expect(buildVariantUrl('/artwork/prints/dreamer?old=1', sel)).toBe(
      '/artwork/prints/dreamer?material=canvas&frame=fullFrame&size=24+x+36'
    )
    expect(buildVariantUrl('/artwork/prints/dreamer', {})).toBe('/artwork/prints/dreamer')
    expect(hasVariantParams({})).toBe(false)
    expect(hasVariantParams({ size: 'x' })).toBe(true)
  })

  it('round-trips build -> parse', () => {
    const sel = { material: 'paper', frame: 'noFrame', size: '12x18' } as const
    expect(parseVariantParams(new URLSearchParams(buildVariantQuery(sel)))).toEqual(sel)
  })
})

describe('resolveVariantSelection', () => {
  it('resolves a complete plain-print selection with its explicit price', () => {
    const r = resolveVariantSelection(plainPrint(), {
      material: 'canvas',
      frame: 'fullFrame',
      size: '30x40',
    })
    expect(r).toEqual({
      selection: { material: 'canvas', frame: 'fullFrame', size: '30x40' },
      complete: true,
      priceCents: 60000,
    })
  })

  it('drops invalid parts and everything after them', () => {
    const r = resolveVariantSelection(plainPrint(), {
      material: 'canvas',
      frame: 'scrollFrame', // not offered
      size: '24x36',
    })
    expect(r.selection).toEqual({ material: 'canvas' })
    expect(r.complete).toBe(false)
    expect(r.priceCents).toBeNull()
  })

  it('rejects a size that is not offered for that frame', () => {
    const r = resolveVariantSelection(plainPrint(), {
      material: 'canvas',
      frame: 'noFrame',
      size: '30x40',
    })
    expect(r.selection).toEqual({ material: 'canvas', frame: 'noFrame' })
    expect(r.complete).toBe(false)
  })

  it('treats a size without a configured price as incomplete', () => {
    const src = plainPrint()
    src.printPrices = emptyPrintPricePayload()
    const r = resolveVariantSelection(src, { material: 'paper', frame: 'noFrame', size: '12x18' })
    expect(r.complete).toBe(false)
    expect(r.priceCents).toBeNull()
  })

  it('requires edition and panel for bundle prints', () => {
    const src = bundlePrint()
    expect(resolveVariantSelection(src, { material: 'canvas', edition: 'pair', frame: 'noFrame', size: '24x36' })).toMatchObject({
      complete: true,
      priceCents: 50000,
    })
    // individual without a panel stops before frame
    expect(resolveVariantSelection(src, { material: 'canvas', edition: 'individual', frame: 'noFrame', size: '24x36' })).toMatchObject({
      selection: { material: 'canvas', edition: 'individual' },
      complete: false,
    })
    expect(
      resolveVariantSelection(src, {
        material: 'canvas',
        edition: 'individual',
        panel: 'right',
        frame: 'noFrame',
        size: '24x36',
      })
    ).toMatchObject({ complete: true, priceCents: 28000 })
  })

  it('resolves original bundles and ignores unpriced panels', () => {
    const src = originalBundle()
    expect(resolveVariantSelection(src, { edition: 'set' })).toMatchObject({
      complete: true,
      priceCents: 900000,
    })
    expect(resolveVariantSelection(src, { edition: 'individual', panel: 'a' })).toMatchObject({
      complete: true,
      priceCents: 500000,
    })
    expect(resolveVariantSelection(src, { edition: 'individual', panel: 'b' })).toMatchObject({
      complete: false,
      priceCents: null,
    })
  })

  it('returns an empty selection for single-price originals', () => {
    expect(resolveVariantSelection({ isPrint: false }, { material: 'canvas' })).toEqual({
      selection: {},
      complete: false,
      priceCents: null,
    })
  })
})

describe('enumerateVariants', () => {
  it('lists every priced plain-print combination', () => {
    const list = enumerateVariants(plainPrint())
    expect(list.map((v) => [v.selection.material, v.selection.frame, v.selection.size, v.priceCents])).toEqual([
      ['canvas', 'fullFrame', '24x36', 45000],
      ['canvas', 'fullFrame', '30x40', 60000],
      ['canvas', 'noFrame', '24x36', 30000],
      ['paper', 'noFrame', '12x18', 8000],
    ])
  })

  it('expands individual bundle editions per panel but not pairs', () => {
    const list = enumerateVariants(bundlePrint())
    expect(list).toHaveLength(3)
    expect(list.filter((v) => v.selection.edition === 'pair')).toHaveLength(1)
    expect(list.filter((v) => v.selection.edition === 'individual').map((v) => v.selection.panel)).toEqual([
      'left',
      'right',
    ])
  })

  it('every enumerated variant resolves back to itself with the same price', () => {
    for (const src of [plainPrint(), bundlePrint(), originalBundle()]) {
      for (const v of enumerateVariants(src)) {
        const r = resolveVariantSelection(src, v.selection)
        expect(r.complete).toBe(true)
        expect(r.priceCents).toBe(v.priceCents)
        expect(r.selection).toEqual(v.selection)
      }
    }
  })

  it('omits unpriced original panels and non-bundle originals', () => {
    expect(enumerateVariants(originalBundle()).map((v) => v.priceCents)).toEqual([900000, 500000])
    expect(enumerateVariants({ isPrint: false })).toEqual([])
  })

  it('produces unique ids per variant', () => {
    const src = bundlePrint()
    const ids = enumerateVariants(src).map((v) => buildVariantId('SKU1', v.selection))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('buildVariantId', () => {
  it('is stable and token-safe', () => {
    expect(buildVariantId('SQ123', { material: 'canvas', frame: 'fullFrame', size: '24 x 36' })).toBe(
      'SQ123-canvas-fullframe-24-x-36'
    )
    expect(buildVariantId('SQ123', {})).toBe('SQ123')
  })
})
