import { describe, expect, it } from 'vitest'
import {
  buildBundleCartItemId,
  getAvailableFramesForEdition,
  lookupPrintPriceCentsForEdition,
  printBundlePriceRangeCents,
  resolveEditionPrintOptions,
  resolveEditionPrintPrices,
  type PrintBundleConfig,
} from './print-bundle'
import type { PrintPricePayload } from './print-pricing'
import { emptyPrintPricePayload } from './print-pricing'

function makePrices(
  canvasFull: Record<string, number>,
  canvasNoFrame: Record<string, number> = {}
): PrintPricePayload {
  const out = emptyPrintPricePayload()
  Object.assign(out.canvas.fullFrame, canvasFull)
  Object.assign(out.canvas.noFrame, canvasNoFrame)
  return out
}

const sampleBundle: PrintBundleConfig = {
  enabled: true,
  pair: {
    allowedFrames: ['fullFrame'],
    printOptions: {
      canvas: {
        fullFrame: ['Large (24" x 48")'],
        scrollFrame: [],
        noFrame: [],
      },
      paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
    },
    printPrices: makePrices({ 'Large (24" x 48")': 12000 }),
  },
  individual: {
    allowedFrames: ['fullFrame', 'noFrame'],
    printOptions: {
      canvas: {
        fullFrame: ['Medium (16" x 32")'],
        scrollFrame: [],
        noFrame: ['Small (12" x 24")'],
      },
      paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
    },
    printPrices: makePrices(
      { 'Medium (16" x 32")': 8000 },
      { 'Small (12" x 24")': 5000 }
    ),
  },
}

describe('print-bundle', () => {
  it('filters frames by allowedFrames and configured sizes', () => {
    expect(getAvailableFramesForEdition(sampleBundle, 'pair', 'canvas')).toEqual(['fullFrame'])
    expect(getAvailableFramesForEdition(sampleBundle, 'individual', 'canvas')).toEqual([
      'fullFrame',
      'noFrame',
    ])
    expect(getAvailableFramesForEdition(sampleBundle, 'pair', 'paper')).toEqual([])
  })

  it('resolves edition-specific options and prices', () => {
    expect(resolveEditionPrintOptions(sampleBundle, 'pair').canvas.fullFrame).toEqual([
      'Large (24" x 48")',
    ])
    expect(resolveEditionPrintPrices(sampleBundle, 'individual').canvas.noFrame['Small (12" x 24")']).toBe(
      5000
    )
    expect(
      lookupPrintPriceCentsForEdition(
        sampleBundle,
        'pair',
        'canvas',
        'fullFrame',
        'Large (24" x 48")'
      )
    ).toBe(12000)
  })

  it('merges Pair + Individual into a combined price range', () => {
    expect(printBundlePriceRangeCents(sampleBundle)).toEqual({ min: 5000, max: 12000 })
  })

  it('builds unique cart ids for edition and side', () => {
    const base = {
      productId: 'prod-1',
      material: 'canvas' as const,
      frame: 'fullFrame' as const,
      size: 'Large (24" x 48")',
    }

    const pairId = buildBundleCartItemId({ ...base, edition: 'pair' })
    const hommeId = buildBundleCartItemId({
      ...base,
      edition: 'individual',
      side: 'homme',
      size: 'Medium (16" x 32")',
    })
    const femmeId = buildBundleCartItemId({
      ...base,
      edition: 'individual',
      side: 'femme',
      size: 'Medium (16" x 32")',
    })

    expect(pairId).not.toBe(hommeId)
    expect(hommeId).not.toBe(femmeId)
    expect(pairId).toContain('pair')
    expect(hommeId).toContain('homme')
    expect(femmeId).toContain('femme')
  })
})
