import {
  printOptionsHasAnyFullScrollSize,
  printPriceRangeCents,
  type PrintOptionsForPricing,
  type PrintPricePayload,
} from '@/lib/products/print-pricing'
import type { PrintBundleConfig } from '@/lib/products/print-bundle'
import { printBundleHasAnyPricing, printBundlePriceRangeCents } from '@/lib/products/print-bundle'
import type { OriginalBundleConfig } from '@/lib/products/original-bundle'
import {
  originalBundleHasAnyPricing,
  originalBundlePriceRangeCents,
} from '@/lib/products/original-bundle'

export function parseOptionalPriceUsd(raw: unknown): number | null {
  if (raw === '' || raw === null || raw === undefined) return null
  const n = Number(String(raw).replace(/,/g, ''))
  if (!Number.isFinite(n)) return null
  return n
}

export function buildPrintOptionsForPricing(printOptions?: {
  canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame?: string[] }
  paper: { fullFrame: string[]; scrollFrame?: string[]; noFrame: string[] }
}): PrintOptionsForPricing | null {
  if (!printOptions) return null
  return {
    canvas: {
      fullFrame: printOptions.canvas.fullFrame,
      scrollFrame: printOptions.canvas.scrollFrame,
      noFrame: printOptions.canvas.noFrame ?? [],
    },
    paper: {
      fullFrame: printOptions.paper.fullFrame,
      noFrame: printOptions.paper.noFrame,
    },
  }
}

export function validateProductPricing(args: {
  isPrint: boolean
  priceUsd: number | null
  printOptions?: {
    canvas: { fullFrame: string[]; scrollFrame: string[]; noFrame?: string[] }
    paper: { fullFrame: string[]; scrollFrame?: string[]; noFrame: string[] }
  }
  printBundle?: PrintBundleConfig | null
  originalBundle?: OriginalBundleConfig | null
}): { ok: true } | { ok: false; field: 'price' | 'printOptions'; message: string } {
  if (!args.isPrint) {
    if (args.originalBundle?.enabled && originalBundleHasAnyPricing(args.originalBundle)) {
      if (args.priceUsd != null && args.priceUsd <= 0) {
        return { ok: false, field: 'price', message: 'Price must be greater than 0 when set.' }
      }
      return { ok: true }
    }
    if (args.priceUsd == null || args.priceUsd <= 0) {
      return { ok: false, field: 'price', message: 'Price must be greater than 0.' }
    }
    return { ok: true }
  }

  if (args.priceUsd != null && args.priceUsd <= 0) {
    return { ok: false, field: 'price', message: 'Price must be greater than 0 when set.' }
  }

  if (args.priceUsd != null && args.priceUsd > 0) {
    return { ok: true }
  }

  if (args.printBundle?.enabled && printBundleHasAnyPricing(args.printBundle)) {
    return { ok: true }
  }

  const fsOpts = buildPrintOptionsForPricing(args.printOptions)
  if (!fsOpts || !printOptionsHasAnyFullScrollSize(fsOpts)) {
    return {
      ok: false,
      field: 'printOptions',
      message: 'Enable at least one print size with prices, or set a base price.',
    }
  }

  return { ok: true }
}

/** Variant row amount in cents — uses base price when set, otherwise min print/original bundle price. */
export function resolveVariantPriceCents(args: {
  isPrint: boolean
  priceUsd: number | null
  printPrices?: PrintPricePayload
  printBundle?: PrintBundleConfig | null
  originalBundle?: OriginalBundleConfig | null
}): number {
  if (args.priceUsd != null && args.priceUsd > 0) {
    return Math.round(args.priceUsd * 100)
  }
  if (args.isPrint) {
    if (args.printBundle?.enabled) {
      const range = printBundlePriceRangeCents(args.printBundle)
      if (range) return range.min
    }
    const range = printPriceRangeCents(args.printPrices)
    if (range) return range.min
  } else if (args.originalBundle?.enabled) {
    const range = originalBundlePriceRangeCents(args.originalBundle)
    if (range) return range.min
  }
  return 0
}
