import { describe, expect, it } from 'vitest'
import {
  buildBundleCartItemId,
  bundleFormToLegacyPrintForm,
  getAvailableFramesForEdition,
  lookupPrintPriceCentsForEdition,
  normalizePrintBundleFormForSave,
  printBundlePriceRangeCents,
  resolveEditionPrintOptions,
  resolveEditionPrintPrices,
  emptyPrintBundleFormState,
  type PrintBundleConfig,
  type PrintBundleFormState,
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

  it('copies Pair allowed frames to pristine Individual on save', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      pair: {
        ...emptyPrintBundleFormState().pair,
        allowedFrames: ['fullFrame', 'scrollFrame'],
      },
    }
    const normalized = normalizePrintBundleFormForSave(form)
    expect(normalized.individual.allowedFrames).toEqual(['fullFrame', 'scrollFrame'])
  })

  it('merges bundle editions into legacy print form when disabling bundle', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      pair: {
        allowedFrames: ['fullFrame'],
        printOptions: {
          canvas: {
            fullFrame: ['24" x 48"'],
            scrollFrame: [],
            noFrame: [],
          },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: { fullFrame: { '24" x 48"': '1403.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
      },
      individual: {
        allowedFrames: ['scrollFrame', 'noFrame'],
        printOptions: {
          canvas: {
            fullFrame: [],
            scrollFrame: ['24" x 68"'],
            noFrame: ['3\' x 7\''],
          },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: {
            fullFrame: {},
            scrollFrame: { '24" x 68"': '1540.00' },
            unframe: { '3\' x 7\'': '3080.00' },
          },
          paper: { fullFrame: {}, unframe: {} },
        },
      },
    }
    const legacy = bundleFormToLegacyPrintForm(form)
    expect(legacy.printOptions.canvas.fullFrame).toEqual(['24" x 48"'])
    expect(legacy.printOptions.canvas.scrollFrame).toEqual(['24" x 68"'])
    expect(legacy.printOptions.canvas.noFrame).toEqual(['3\' x 7\''])
    expect(legacy.printPrices.canvas.fullFrame['24" x 48"']).toBe('1403.00')
    expect(legacy.printPrices.canvas.scrollFrame['24" x 68"']).toBe('1540.00')
    expect(legacy.printPrices.canvas.unframe['3\' x 7\'']).toBe('3080.00')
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
