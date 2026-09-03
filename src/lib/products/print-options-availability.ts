/** Which print materials / frame types have at least one size on the storefront. */

export type PrintMaterialKey = 'canvas' | 'paper'
export type PrintFrameKey = 'fullFrame' | 'scrollFrame' | 'noFrame'

export type PrintOptionsShape = {
  canvas: {
    fullFrame: string[]
    scrollFrame: string[]
    noFrame: string[]
  }
  paper: {
    fullFrame: string[]
    scrollFrame: string[]
    noFrame: string[]
  }
}

export type PrintFrameOrder = {
  canvas: PrintFrameKey[]
  paper: PrintFrameKey[]
}

/** Admin-chosen size id used for the wall mockup per material + frame (not customer size). */
export type PrintMockupDisplaySizes = {
  canvas: Partial<Record<PrintFrameKey, string>>
  paper: Partial<Record<PrintFrameKey, string>>
}

/** Use the artwork image’s natural aspect ratio (no catalog size forced on the mockup). */
export const MOCKUP_DISPLAY_IMAGE_ASPECT = '__image_aspect__'
/** Force the largest enabled catalog size for that frame on the mockup. */
export const MOCKUP_DISPLAY_LARGEST = '__largest__'

const MOCKUP_DISPLAY_SENTINELS = new Set([
  MOCKUP_DISPLAY_IMAGE_ASPECT,
  MOCKUP_DISPLAY_LARGEST,
])

export function isMockupDisplaySentinel(value: string | null | undefined): boolean {
  return typeof value === 'string' && MOCKUP_DISPLAY_SENTINELS.has(value)
}

const MATERIALS: PrintMaterialKey[] = ['canvas', 'paper']
const CANVAS_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const PAPER_FRAMES: PrintFrameKey[] = ['fullFrame', 'noFrame']

export function emptyPrintMockupDisplaySizes(): PrintMockupDisplaySizes {
  return { canvas: {}, paper: {} }
}

export function parsePrintMockupDisplaySizes(raw: unknown): PrintMockupDisplaySizes {
  const empty = emptyPrintMockupDisplaySizes()
  if (!raw || typeof raw !== 'object') return empty
  const row = raw as Record<string, unknown>
  const readMaterial = (mat: PrintMaterialKey): Partial<Record<PrintFrameKey, string>> => {
    const block = row[mat]
    if (!block || typeof block !== 'object') return {}
    const src = block as Record<string, unknown>
    const frames = mat === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
    const out: Partial<Record<PrintFrameKey, string>> = {}
    for (const frame of frames) {
      const v = src[frame]
      if (typeof v === 'string' && v.trim()) out[frame] = v.trim()
    }
    return out
  }
  return {
    canvas: readMaterial('canvas'),
    paper: readMaterial('paper'),
  }
}

/** Keep mockup display ids that remain enabled on each frame slot (sentinels always kept). */
export function sanitizePrintMockupDisplaySizes(
  display: PrintMockupDisplaySizes | undefined | null,
  printOptions: PrintOptionsShape
): PrintMockupDisplaySizes {
  const empty = emptyPrintMockupDisplaySizes()
  if (!display) return empty
  const sanitizeMaterial = (
    mat: PrintMaterialKey
  ): Partial<Record<PrintFrameKey, string>> => {
    const frames = mat === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
    const out: Partial<Record<PrintFrameKey, string>> = {}
    for (const frame of frames) {
      const id = display[mat]?.[frame]
      if (!id) continue
      if (isMockupDisplaySentinel(id)) {
        out[frame] = id
        continue
      }
      const allowed = printOptions[mat][frame] ?? []
      if (allowed.includes(id)) out[frame] = id
    }
    return out
  }
  return {
    canvas: sanitizeMaterial('canvas'),
    paper: sanitizeMaterial('paper'),
  }
}

export function remapPrintMockupDisplaySizes(
  display: PrintMockupDisplaySizes | undefined | null,
  change: { from: string; to: string }
): PrintMockupDisplaySizes {
  const empty = emptyPrintMockupDisplaySizes()
  if (!display || !change.from) return display ?? empty
  const remapMaterial = (
    mat: PrintMaterialKey
  ): Partial<Record<PrintFrameKey, string>> => {
    const frames = mat === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
    const out: Partial<Record<PrintFrameKey, string>> = {}
    for (const frame of frames) {
      const id = display[mat]?.[frame]
      if (!id) continue
      if (isMockupDisplaySentinel(id)) {
        out[frame] = id
        continue
      }
      if (id === change.from) {
        if (change.to) out[frame] = change.to
        continue
      }
      out[frame] = id
    }
    return out
  }
  return {
    canvas: remapMaterial('canvas'),
    paper: remapMaterial('paper'),
  }
}

/** Admin-set wall position for the print overlay (percent of mockup stage). */
export type PrintMockupPlacement = {
  leftPct: number
  topPct: number
  /** Panel width as % of stage; height follows image/print aspect. */
  widthPct: number
}

/** Hangable wall band calibrated to `/images/prints-background.jpg`. */
export const DEFAULT_PRINT_MOCKUP_BACKGROUND_URL = '/images/prints-background.jpg'

export const MOCKUP_WALL_BOUNDS = {
  minLeftPct: 6,
  maxRightPct: 78,
  minTopPct: 8,
  maxBottomPct: 72,
  minWidthPct: 10,
  maxWidthPct: 42,
  defaultWidthPct: 18,
  defaultTopPct: 18,
  defaultCenterXPct: 40,
} as const

/**
 * Width ÷ height of the storefront print gallery stage (desktop sticky panel:
 * ~2fr column × `calc(100dvh - 88px)`). Admin placement preview and product-show
 * share this so saved % coordinates map to the same wall photo crop.
 */
export const MOCKUP_GALLERY_STAGE_ASPECT = 6 / 5

/** Panel height as % of stage height from width % and image aspect (image H÷W). */
export function mockupPanelHeightPct(
  widthPct: number,
  imageAspect: number,
  stageAspect: number = MOCKUP_GALLERY_STAGE_ASPECT
): number {
  return widthPct * imageAspect / stageAspect
}

export function sanitizePrintMockupBackgroundUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function resolvePrintMockupBackgroundUrl(value?: string | null): string {
  return sanitizePrintMockupBackgroundUrl(value) ?? DEFAULT_PRINT_MOCKUP_BACKGROUND_URL
}

export function defaultPrintMockupPlacement(
  widthPct: number = MOCKUP_WALL_BOUNDS.defaultWidthPct
): PrintMockupPlacement {
  const w = clampNumber(widthPct, MOCKUP_WALL_BOUNDS.minWidthPct, MOCKUP_WALL_BOUNDS.maxWidthPct)
  return {
    widthPct: w,
    leftPct: MOCKUP_WALL_BOUNDS.defaultCenterXPct - w / 2,
    topPct: MOCKUP_WALL_BOUNDS.defaultTopPct,
  }
}

function clampNumber(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

export function parsePrintMockupPlacement(raw: unknown): PrintMockupPlacement | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const leftPct = typeof row.leftPct === 'number' ? row.leftPct : Number(row.leftPct)
  const topPct = typeof row.topPct === 'number' ? row.topPct : Number(row.topPct)
  const widthRaw = row.widthPct
  const widthPct =
    widthRaw == null || widthRaw === ''
      ? MOCKUP_WALL_BOUNDS.defaultWidthPct
      : typeof widthRaw === 'number'
        ? widthRaw
        : Number(widthRaw)
  if (![leftPct, topPct, widthPct].every((n) => Number.isFinite(n))) return null
  return sanitizePrintMockupPlacement({ leftPct, topPct, widthPct })
}

export function sanitizePrintMockupPlacement(
  placement: PrintMockupPlacement | null | undefined
): PrintMockupPlacement | null {
  if (!placement) return null
  const widthPct = clampNumber(
    placement.widthPct,
    MOCKUP_WALL_BOUNDS.minWidthPct,
    MOCKUP_WALL_BOUNDS.maxWidthPct
  )
  const maxLeft = MOCKUP_WALL_BOUNDS.maxRightPct - widthPct
  const leftPct = clampNumber(placement.leftPct, MOCKUP_WALL_BOUNDS.minLeftPct, maxLeft)
  // Height unknown here; clamp top within band (storefront/admin refine with aspect).
  const topPct = clampNumber(
    placement.topPct,
    MOCKUP_WALL_BOUNDS.minTopPct,
    MOCKUP_WALL_BOUNDS.maxBottomPct - 8
  )
  return {
    leftPct: Math.round(leftPct * 100) / 100,
    topPct: Math.round(topPct * 100) / 100,
    widthPct: Math.round(widthPct * 100) / 100,
  }
}

/** Clamp placement using a known panel height (% of stage). */
export function clampPrintMockupPlacementWithHeight(
  placement: PrintMockupPlacement,
  heightPct: number
): PrintMockupPlacement {
  const widthPct = clampNumber(
    placement.widthPct,
    MOCKUP_WALL_BOUNDS.minWidthPct,
    MOCKUP_WALL_BOUNDS.maxWidthPct
  )
  const maxLeft = MOCKUP_WALL_BOUNDS.maxRightPct - widthPct
  const maxTop = Math.max(
    MOCKUP_WALL_BOUNDS.minTopPct,
    MOCKUP_WALL_BOUNDS.maxBottomPct - Math.max(4, heightPct)
  )
  return {
    widthPct: Math.round(widthPct * 100) / 100,
    leftPct:
      Math.round(
        clampNumber(placement.leftPct, MOCKUP_WALL_BOUNDS.minLeftPct, maxLeft) * 100
      ) / 100,
    topPct:
      Math.round(clampNumber(placement.topPct, MOCKUP_WALL_BOUNDS.minTopPct, maxTop) * 100) /
      100,
  }
}

const FRAME_LABELS: Record<PrintFrameKey, string> = {
  fullFrame: 'Full Frame',
  scrollFrame: 'Scroll Frame',
  noFrame: 'No Frame',
}

export function getFrameTypeLabel(frame: PrintFrameKey, material?: PrintMaterialKey): string {
  if (material === 'paper' && frame === 'noFrame') return 'Unframe'
  if (material === 'canvas' && frame === 'noFrame') return 'Unframed'
  return FRAME_LABELS[frame]
}

export function materialHasAnyPrintSelection(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey
): boolean {
  if (!printOptions) return false
  const opts = printOptions[material]
  if (!opts) return false
  return (
    (opts.fullFrame?.length ?? 0) > 0 ||
    (opts.scrollFrame?.length ?? 0) > 0 ||
    (opts.noFrame?.length ?? 0) > 0
  )
}

export function shouldShowAdminPrintSlot(
  printOptions: PrintOptionsShape,
  material: PrintMaterialKey,
  slot: 'fullFrame' | 'scrollFrame' | 'unframe'
): boolean {
  const frameKey: PrintFrameKey = slot === 'unframe' ? 'noFrame' : slot
  if ((printOptions[material][frameKey]?.length ?? 0) > 0) return true
  return slot === 'unframe'
}

function frameValidForMaterial(frame: PrintFrameKey, material: PrintMaterialKey): boolean {
  if (material === 'paper') return frame === 'fullFrame' || frame === 'noFrame'
  return true
}

function framesWithSizes(
  printOptions: PrintOptionsShape,
  material: PrintMaterialKey
): PrintFrameKey[] {
  const opts = printOptions[material]
  const canonical = material === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
  return canonical.filter((frame) => (opts[frame]?.length ?? 0) > 0)
}

export function derivePrintFrameOrder(printOptions: PrintOptionsShape): PrintFrameOrder {
  return {
    canvas: framesWithSizes(printOptions, 'canvas'),
    paper: framesWithSizes(printOptions, 'paper'),
  }
}

export function parsePrintFrameOrder(metadata: unknown): PrintFrameOrder | undefined {
  if (!metadata || typeof metadata !== 'object') return undefined
  const raw = (metadata as { printFrameOrder?: unknown }).printFrameOrder
  if (!raw || typeof raw !== 'object') return undefined
  const row = raw as Record<string, unknown>
  const sanitize = (material: PrintMaterialKey, list: unknown): PrintFrameKey[] => {
    if (!Array.isArray(list)) return []
    const allowed = new Set(material === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES)
    const seen = new Set<PrintFrameKey>()
    const out: PrintFrameKey[] = []
    for (const item of list) {
      if (typeof item !== 'string' || !allowed.has(item as PrintFrameKey)) continue
      const frame = item as PrintFrameKey
      if (seen.has(frame)) continue
      seen.add(frame)
      out.push(frame)
    }
    return out
  }
  const order: PrintFrameOrder = {
    canvas: sanitize('canvas', row.canvas),
    paper: sanitize('paper', row.paper),
  }
  if (order.canvas.length === 0 && order.paper.length === 0) return undefined
  return order
}

export function getAvailableFrameTypes(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey,
  frameOrder?: PrintFrameOrder | null
): PrintFrameKey[] {
  if (!printOptions) return []
  const withSizes = framesWithSizes(printOptions, material)
  if (withSizes.length === 0) return []

  const ordered = frameOrder?.[material] ?? []
  if (ordered.length === 0) return withSizes

  const sizeSet = new Set(withSizes)
  const result: PrintFrameKey[] = []
  for (const frame of ordered) {
    if (sizeSet.has(frame)) result.push(frame)
  }
  for (const frame of withSizes) {
    if (!result.includes(frame)) result.push(frame)
  }
  return result
}

export function materialHasPrintSizes(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey,
  frameOrder?: PrintFrameOrder | null
): boolean {
  return getAvailableFrameTypes(printOptions, material, frameOrder).length > 0
}

export function getAvailablePrintMaterials(
  printOptions: PrintOptionsShape | undefined,
  frameOrder?: PrintFrameOrder | null
): PrintMaterialKey[] {
  if (!printOptions) return []
  return MATERIALS.filter((m) => materialHasPrintSizes(printOptions, m, frameOrder))
}

export function sanitizePrintFrameOrder(
  order: PrintFrameOrder,
  printOptions: PrintOptionsShape
): PrintFrameOrder {
  const merge = (material: PrintMaterialKey, frames: PrintFrameKey[]): PrintFrameKey[] => {
    const withSizes = new Set(framesWithSizes(printOptions, material))
    const out: PrintFrameKey[] = []
    for (const frame of frames) {
      if (!frameValidForMaterial(frame, material)) continue
      if (!withSizes.has(frame)) continue
      if (!out.includes(frame)) out.push(frame)
    }
    for (const frame of withSizes) {
      if (!out.includes(frame)) out.push(frame)
    }
    return out
  }
  return {
    canvas: merge('canvas', order.canvas),
    paper: merge('paper', order.paper),
  }
}
