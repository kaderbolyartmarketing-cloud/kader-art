import { describe, expect, it } from 'vitest'
import {
  buildBundleCartItemId,
  buildPrintBundlePayloadFromForm,
  bundleFormToLegacyPrintForm,
  emptyPrintBundleFormState,
  getAvailableFramesForEdition,
  getEditionLabel,
  lookupPrintPriceCentsForEdition,
  metadataToPrintBundle,
  normalizePrintBundleFormForSave,
  printBundlePriceRangeCents,
  resolveBundleDisplayImage,
  resolveDefaultPreviewSizeId,
  resolveMockupDisplaySizeId,
  resolveEditionPrintOptions,
  resolveEditionPrintPrices,
  validatePrintBundleForm,
  type PrintBundleConfig,
  type PrintBundleFormState,
} from './print-bundle'
import { emptyPrintMockupDisplaySizes } from './print-options-availability'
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

const samplePanels = [
  { id: 'panel-1', label: 'Panel 1', imageUrl: 'https://cdn.example.com/panel-1.jpg', sortOrder: 0 },
  { id: 'panel-2', label: 'Panel 2', imageUrl: 'https://cdn.example.com/panel-2.jpg', sortOrder: 1 },
]

const sampleBundle: PrintBundleConfig = {
  enabled: true,
  editionLabels: { pair: 'Set', individual: 'Single' },
  panelSectionLabel: 'Panel',
  panels: samplePanels,
  pair: {
    allowedFrames: ['fullFrame', 'noFrame'],
    printOptions: {
      canvas: {
        fullFrame: ['size-large'],
        scrollFrame: [],
        noFrame: [],
      },
      paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
    },
    printPrices: makePrices({ 'size-large': 12000 }),
  },
  individual: {
    allowedFrames: ['fullFrame', 'noFrame'],
    printOptions: {
      canvas: {
        fullFrame: ['size-medium'],
        scrollFrame: [],
        noFrame: ['size-small'],
      },
      paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
    },
    printPrices: makePrices({ 'size-medium': 8000 }, { 'size-small': 5000 }),
  },
}

describe('print-bundle', () => {
  it('respects allowedFrames order on storefront', () => {
    expect(getAvailableFramesForEdition(sampleBundle, 'individual', 'canvas')).toEqual([
      'fullFrame',
      'noFrame',
    ])
  })

  it('resolves edition-specific options and prices', () => {
    expect(resolveEditionPrintOptions(sampleBundle, 'pair').canvas.fullFrame).toEqual(['size-large'])
    expect(resolveEditionPrintPrices(sampleBundle, 'individual').canvas.noFrame['size-small']).toBe(
      5000
    )
    expect(
      lookupPrintPriceCentsForEdition(sampleBundle, 'pair', 'canvas', 'fullFrame', 'size-large')
    ).toBe(12000)
  })

  it('merges Set + Single into a combined price range', () => {
    expect(printBundlePriceRangeCents(sampleBundle)).toEqual({ min: 5000, max: 12000 })
  })

  it('resolves bundle display image by edition and panel', () => {
    const fallback = 'https://cdn.example.com/set.jpg'
    expect(
      resolveBundleDisplayImage({
        bundle: sampleBundle,
        edition: 'pair',
        panelId: null,
        fallbackUrl: fallback,
      })
    ).toBe(fallback)
    expect(
      resolveBundleDisplayImage({
        bundle: sampleBundle,
        edition: 'individual',
        panelId: 'panel-1',
        fallbackUrl: fallback,
      })
    ).toBe('https://cdn.example.com/panel-1.jpg')
  })

  it('migrates legacy homme/femme images to generic panels', () => {
    const metadata = {
      printBundle: {
        enabled: true,
        hommeImageUrl: 'https://cdn.example.com/h.jpg',
        femmeImageUrl: 'https://cdn.example.com/f.jpg',
        pair: sampleBundle.pair,
        individual: sampleBundle.individual,
      },
    }
    const parsed = metadataToPrintBundle(metadata)
    expect(parsed?.panels).toHaveLength(2)
    expect(parsed?.panels[0]).toMatchObject({ id: 'panel-1', label: 'Panel 1' })
    expect(parsed?.panels[1]).toMatchObject({ id: 'panel-2', label: 'Panel 2' })
  })

  it('serializes panels in payload', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      panels: samplePanels,
      pair: {
        allowedFrames: ['fullFrame'],
        printOptions: sampleBundle.pair.printOptions,
        printPrices: {
          canvas: { fullFrame: { 'size-large': '120.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
        mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
      },
      individual: {
        allowedFrames: ['fullFrame'],
        printOptions: sampleBundle.individual.printOptions,
        printPrices: {
          canvas: { fullFrame: { 'size-medium': '80.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
        mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
      },
    }
    form.panels[0].imageUrl = 'https://cdn.example.com/panel-1.jpg'
    form.panels[1].imageUrl = 'https://cdn.example.com/panel-2.jpg'
    const payload = buildPrintBundlePayloadFromForm(form)
    expect(payload?.panels).toHaveLength(2)
    expect(payload?.panels[0].imageUrl).toBe('https://cdn.example.com/panel-1.jpg')
  })

  it('requires panel images when bundle is enabled', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      panels: [
        { id: 'panel-1', label: 'Panel 1', sortOrder: 0 },
        { id: 'panel-2', label: 'Panel 2', sortOrder: 1 },
      ],
      pair: {
        ...emptyPrintBundleFormState().pair,
        allowedFrames: ['fullFrame'],
        printOptions: {
          canvas: { fullFrame: ['size-1'], scrollFrame: [], noFrame: [] },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: { fullFrame: { 'size-1': '100.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
      },
      individual: {
        ...emptyPrintBundleFormState().individual,
        allowedFrames: ['fullFrame'],
        printOptions: {
          canvas: { fullFrame: ['size-2'], scrollFrame: [], noFrame: [] },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: { fullFrame: { 'size-2': '80.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
      },
    }
    const missingImages = validatePrintBundleForm(form)
    expect(missingImages.ok).toBe(false)

    const complete = validatePrintBundleForm({
      ...form,
      panels: samplePanels,
    })
    expect(complete.ok).toBe(true)
  })

  it('copies Set allowed frames to pristine Single on save', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      panels: samplePanels,
      pair: {
        ...emptyPrintBundleFormState().pair,
        allowedFrames: ['fullFrame', 'scrollFrame'],
      },
    }
    const normalized = normalizePrintBundleFormForSave(form)
    expect(normalized.individual.allowedFrames).toEqual(['fullFrame', 'scrollFrame'])
  })

  it('uses configurable edition labels', () => {
    expect(getEditionLabel(sampleBundle, 'pair')).toBe('Set')
    expect(getEditionLabel(sampleBundle, 'individual')).toBe('Single')
  })

  it('builds unique cart ids for edition and panel', () => {
    const base = {
      productId: 'prod-1',
      material: 'canvas' as const,
      frame: 'fullFrame' as const,
      sizeKey: 'size-large',
    }

    const setId = buildBundleCartItemId({ ...base, edition: 'pair' })
    const panelId = buildBundleCartItemId({
      ...base,
      edition: 'individual',
      panelId: 'panel-1',
      sizeKey: 'size-medium',
    })

    expect(setId).not.toBe(panelId)
    expect(setId).toContain('pair')
    expect(panelId).toContain('panel-1')
  })

  it('merges bundle editions into legacy print form when disabling bundle', () => {
    const form: PrintBundleFormState = {
      ...emptyPrintBundleFormState(),
      enabled: true,
      panels: samplePanels,
      pair: {
        allowedFrames: ['fullFrame'],
        printOptions: {
          canvas: { fullFrame: ['a'], scrollFrame: [], noFrame: [] },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: { fullFrame: { a: '1403.00' }, scrollFrame: {}, unframe: {} },
          paper: { fullFrame: {}, unframe: {} },
        },
        mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
      },
      individual: {
        allowedFrames: ['scrollFrame', 'noFrame'],
        printOptions: {
          canvas: {
            fullFrame: [],
            scrollFrame: ['b'],
            noFrame: ['c'],
          },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        printPrices: {
          canvas: {
            fullFrame: {},
            scrollFrame: { b: '1540.00' },
            unframe: { c: '3080.00' },
          },
          paper: { fullFrame: {}, unframe: {} },
        },
        mockupDisplaySizes: emptyPrintMockupDisplaySizes(),
      },
    }
    const legacy = bundleFormToLegacyPrintForm(form)
    expect(legacy.printOptions.canvas.fullFrame).toEqual(['a'])
    expect(legacy.printOptions.canvas.scrollFrame).toEqual(['b'])
    expect(legacy.printOptions.canvas.noFrame).toEqual(['c'])
  })

  it('defaults preview to largest unframed size', () => {
    const catalog = [
      {
        id: 'size-small',
        width: 16,
        height: 24,
        unit: 'in' as const,
        sortOrder: 0,
        applyTo: {
          canvas: { fullFrame: true, scrollFrame: true, unframe: true },
          paper: { fullFrame: true, unframe: true },
        },
      },
      {
        id: 'size-medium',
        width: 24,
        height: 36,
        unit: 'in' as const,
        sortOrder: 1,
        applyTo: {
          canvas: { fullFrame: true, scrollFrame: true, unframe: true },
          paper: { fullFrame: true, unframe: true },
        },
      },
      {
        id: 'size-xl',
        width: 40,
        height: 60,
        unit: 'in' as const,
        sortOrder: 2,
        applyTo: {
          canvas: { fullFrame: true, scrollFrame: true, unframe: true },
          paper: { fullFrame: true, unframe: true },
        },
      },
    ]

    expect(
      resolveDefaultPreviewSizeId({
        printOptions: {
          canvas: {
            fullFrame: ['size-medium'],
            scrollFrame: [],
            noFrame: ['size-small', 'size-xl'],
          },
          paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
        },
        allowedFrames: ['fullFrame', 'noFrame'],
        material: 'canvas',
        catalog,
      })
    ).toBe('size-xl')
  })

  it('resolveMockupDisplaySizeId uses admin pick for the active frame', () => {
    const catalog = [
      {
        id: 'size-small',
        width: 12,
        height: 16,
        unit: 'in' as const,
        sortOrder: 0,
        applyTo: {
          canvas: { fullFrame: true, scrollFrame: true, unframe: true },
          paper: { fullFrame: true, unframe: true },
        },
      },
      {
        id: 'size-xl',
        width: 40,
        height: 60,
        unit: 'in' as const,
        sortOrder: 1,
        applyTo: {
          canvas: { fullFrame: true, scrollFrame: true, unframe: true },
          paper: { fullFrame: true, unframe: true },
        },
      },
    ]

    const printOptions = {
      canvas: {
        fullFrame: ['size-small', 'size-xl'],
        scrollFrame: [],
        noFrame: ['size-xl'],
      },
      paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
    }

    expect(
      resolveMockupDisplaySizeId({
        printOptions,
        mockupDisplaySizes: {
          canvas: { fullFrame: 'size-small' },
          paper: {},
        },
        allowedFrames: ['fullFrame', 'noFrame'],
        material: 'canvas',
        frame: 'fullFrame',
        catalog,
      })
    ).toBe('size-small')

    // Unset / image aspect → null (natural image ratio)
    expect(
      resolveMockupDisplaySizeId({
        printOptions,
        mockupDisplaySizes: {
          canvas: {},
          paper: {},
        },
        allowedFrames: ['fullFrame', 'noFrame'],
        material: 'canvas',
        frame: 'fullFrame',
        catalog,
      })
    ).toBeNull()

    expect(
      resolveMockupDisplaySizeId({
        printOptions,
        mockupDisplaySizes: {
          canvas: { fullFrame: '__image_aspect__' },
          paper: {},
        },
        allowedFrames: ['fullFrame'],
        material: 'canvas',
        frame: 'fullFrame',
        catalog,
      })
    ).toBeNull()

    // Explicit largest sentinel
    expect(
      resolveMockupDisplaySizeId({
        printOptions,
        mockupDisplaySizes: {
          canvas: { fullFrame: '__largest__' },
          paper: {},
        },
        allowedFrames: ['fullFrame'],
        material: 'canvas',
        frame: 'fullFrame',
        catalog,
      })
    ).toBe('size-xl')

    // Invalid admin pick falls back to image aspect (null)
    expect(
      resolveMockupDisplaySizeId({
        printOptions,
        mockupDisplaySizes: {
          canvas: { fullFrame: 'missing' },
          paper: {},
        },
        allowedFrames: ['fullFrame'],
        material: 'canvas',
        frame: 'fullFrame',
        catalog,
      })
    ).toBeNull()
  })
})
