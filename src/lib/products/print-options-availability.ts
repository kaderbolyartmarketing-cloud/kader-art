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
