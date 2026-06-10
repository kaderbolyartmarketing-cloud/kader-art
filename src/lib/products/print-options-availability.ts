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

const MATERIALS: PrintMaterialKey[] = ['canvas', 'paper']
const CANVAS_FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']
const PAPER_FRAMES: PrintFrameKey[] = ['fullFrame', 'noFrame']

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

export function getAvailableFrameTypes(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey
): PrintFrameKey[] {
  if (!printOptions) return []
  const opts = printOptions[material]
  if (!opts) return []
  const frames = material === 'paper' ? PAPER_FRAMES : CANVAS_FRAMES
  return frames.filter((frame) => (opts[frame]?.length ?? 0) > 0)
}

export function materialHasPrintSizes(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey
): boolean {
  return getAvailableFrameTypes(printOptions, material).length > 0
}

export function getAvailablePrintMaterials(
  printOptions: PrintOptionsShape | undefined
): PrintMaterialKey[] {
  if (!printOptions) return []
  return MATERIALS.filter((m) => materialHasPrintSizes(printOptions, m))
}
