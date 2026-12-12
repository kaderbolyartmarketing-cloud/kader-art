import { describe, expect, it } from 'vitest'
import {
  aspectRatioKey,
  backfillCatalogDimensions,
  formatPrintSizeLabel,
  mergeDiscoveredSizesIntoCatalog,
  migratePrintOptionsToSizeIds,
  parsePrintSizeCatalog,
  parsePrintSizeId,
  parsePrintSizeLabel,
  printSizeToInches,
  resolveMapKey,
  resolveSizeDisplay,
  resolveSizeId,
  resolveSizeInches,
  type PrintSizeDefinition,
} from './print-sizes'

const sampleCatalog: PrintSizeDefinition[] = [
  {
    id: 'size-24x48',
    width: 24,
    height: 48,
    unit: 'in',
    sortOrder: 0,
    applyTo: {
      canvas: { fullFrame: true, scrollFrame: true, unframe: true },
      paper: { fullFrame: true, unframe: true },
    },
  },
  {
    id: 'size-3x7ft',
    width: 3,
    height: 7,
    unit: 'ft',
    sortOrder: 1,
    applyTo: {
      canvas: { fullFrame: true, scrollFrame: true, unframe: true },
      paper: { fullFrame: true, unframe: true },
    },
  },
]

describe('formatPrintSizeLabel', () => {
  it('formats inches', () => {
    expect(formatPrintSizeLabel({ width: 24, height: 48, unit: 'in' })).toBe('24" x 48"')
  })

  it('formats feet', () => {
    expect(formatPrintSizeLabel({ width: 3, height: 7, unit: 'ft' })).toBe("3' x 7'")
  })
})

describe('parsePrintSizeLabel', () => {
  it('parses inch labels', () => {
    expect(parsePrintSizeLabel('24" x 48"')).toEqual({ width: 24, height: 48, unit: 'in' })
    expect(parsePrintSizeLabel('Small (24" x 36")')).toEqual({ width: 24, height: 36, unit: 'in' })
  })

  it('parses feet labels', () => {
    expect(parsePrintSizeLabel("3' x 7'")).toEqual({ width: 3, height: 7, unit: 'ft' })
  })

  it('parses curly quote labels', () => {
    expect(parsePrintSizeLabel('16” x 24”')).toEqual({ width: 16, height: 24, unit: 'in' })
    expect(parsePrintSizeLabel('4’ x 6’')).toEqual({ width: 4, height: 6, unit: 'ft' })
  })
})

describe('printSizeToInches', () => {
  it('converts feet to inches', () => {
    expect(printSizeToInches({ width: 3, height: 7, unit: 'ft' })).toEqual({
      widthInches: 36,
      heightInches: 84,
    })
  })
})

describe('aspectRatioKey', () => {
  it('uses inch-normalized dimensions', () => {
    expect(aspectRatioKey({ width: 24, height: 48, unit: 'in' })).toBe('24:48')
    expect(aspectRatioKey({ width: 2, height: 4, unit: 'ft' })).toBe('24:48')
  })
})

describe('resolveSizeId', () => {
  it('resolves by id', () => {
    expect(resolveSizeId('size-24x48', sampleCatalog)).toBe('size-24x48')
  })

  it('resolves legacy label to id', () => {
    expect(resolveSizeId('24" x 48"', sampleCatalog)).toBe('size-24x48')
  })
})

describe('resolveSizeDisplay', () => {
  it('formats catalog entry', () => {
    expect(resolveSizeDisplay('size-3x7ft', sampleCatalog)).toBe("3' x 7'")
  })
})

describe('parsePrintSizeId', () => {
  it('reads the unit from the id instead of guessing', () => {
    expect(parsePrintSizeId('size-4x6-ft')).toEqual({ width: 4, height: 6, unit: 'ft' })
    expect(parsePrintSizeId('size-36x48-in')).toEqual({ width: 36, height: 48, unit: 'in' })
  })

  it('reads decimal dimensions', () => {
    expect(parsePrintSizeId('size-24-5x70-5-in')).toEqual({ width: 24.5, height: 70.5, unit: 'in' })
  })

  it('returns null for opaque ids and labels', () => {
    expect(parsePrintSizeId('size-6f5e9c6d')).toBeNull()
    expect(parsePrintSizeId('4\' x 6\'')).toBeNull()
  })
})

describe('resolveSizeDisplay without a catalog entry', () => {
  // The catalog can be unavailable (e.g. an anonymous client cannot read site_settings), so
  // generated ids must still resolve with their own unit instead of defaulting to inches.
  it('keeps feet as feet', () => {
    expect(resolveSizeDisplay('size-4x6-ft', [])).toBe("4' x 6'")
    expect(resolveSizeDisplay('size-3x7-ft', [])).toBe("3' x 7'")
  })

  it('keeps inches and decimals intact', () => {
    expect(resolveSizeDisplay('size-36x48-in', [])).toBe('36" x 48"')
    expect(resolveSizeDisplay('size-24-5x70-5-in', [])).toBe('24.5" x 70.5"')
  })

  it('resolves legacy labels as before', () => {
    expect(resolveSizeDisplay('3\' x 7\'', [])).toBe("3' x 7'")
    expect(resolveSizeDisplay('24" x 48"', [])).toBe('24" x 48"')
  })

  it('converts feet ids to inches correctly', () => {
    expect(resolveSizeInches('size-4x6-ft', [])).toEqual({ widthInches: 48, heightInches: 72 })
  })
})

describe('resolveSizeInches', () => {
  it('returns inches from id or label', () => {
    expect(resolveSizeInches('size-24x48', sampleCatalog)).toEqual({
      widthInches: 24,
      heightInches: 48,
    })
    expect(resolveSizeInches('24" x 48"', sampleCatalog)).toEqual({
      widthInches: 24,
      heightInches: 48,
    })
  })
})

describe('resolveMapKey', () => {
  it('finds price by id or legacy label', () => {
    const map = { 'size-24x48': 1000, '24" x 48"': 900 }
    expect(resolveMapKey('size-24x48', map, sampleCatalog)).toBe('size-24x48')
    expect(resolveMapKey('24" x 48"', map, sampleCatalog)).toBeTruthy()
  })
})

describe('parsePrintSizeCatalog', () => {
  it('backfills legacy label-only entries', () => {
    const parsed = parsePrintSizeCatalog([
      { id: 'a', label: '24" x 48"', sortOrder: 0 },
      { id: 'b', width: 3, height: 7, unit: 'ft', sortOrder: 1 },
    ])
    expect(parsed).toHaveLength(2)
    expect(parsed[0]).toMatchObject({ id: 'a', width: 24, height: 48, unit: 'in' })
    expect(parsed[1]).toMatchObject({ id: 'b', width: 3, height: 7, unit: 'ft' })
  })
})

describe('migratePrintOptionsToSizeIds', () => {
  it('remaps label keys to ids', () => {
    const result = migratePrintOptionsToSizeIds(
      {
        canvas: { fullFrame: ['24" x 48"'], scrollFrame: [], noFrame: [] },
        paper: { fullFrame: [], scrollFrame: [], noFrame: [] },
      },
      {
        canvas: { fullFrame: { '24" x 48"': '100.00' }, scrollFrame: {}, unframe: {} },
        paper: { fullFrame: {}, unframe: {} },
      },
      sampleCatalog
    )
    expect(result.printOptions.canvas.fullFrame).toEqual(['size-24x48'])
    expect(result.printPrices.canvas.fullFrame).toEqual({ 'size-24x48': '100.00' })
  })
})

describe('backfillCatalogDimensions', () => {
  it('parses label into structured fields', () => {
    const out = backfillCatalogDimensions([
      {
        id: 'x',
        width: 0,
        height: 0,
        unit: 'in',
        sortOrder: 0,
        label: '43" x 79"',
        applyTo: sampleCatalog[0].applyTo,
      },
    ])
    expect(out[0]).toMatchObject({ width: 43, height: 79, unit: 'in' })
  })
})

describe('mergeDiscoveredSizesIntoCatalog', () => {
  it('adds parsed legacy labels not already in catalog', () => {
    const merged = mergeDiscoveredSizesIntoCatalog(sampleCatalog, ['16” x 24”', 'size-24x48'])
    expect(merged).toHaveLength(3)
    expect(resolveSizeId('16” x 24”', merged)).toBe('size-16x24-in')
  })
})
