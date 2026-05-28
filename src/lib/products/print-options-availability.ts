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
const FRAMES: PrintFrameKey[] = ['fullFrame', 'scrollFrame', 'noFrame']

const FRAME_LABELS: Record<PrintFrameKey, string> = {
  fullFrame: 'Full Frame',
  scrollFrame: 'Scroll Frame',
  noFrame: 'No Frame',
}

export function getFrameTypeLabel(frame: PrintFrameKey): string {
  return FRAME_LABELS[frame]
}

export function getAvailableFrameTypes(
  printOptions: PrintOptionsShape | undefined,
  material: PrintMaterialKey
): PrintFrameKey[] {
  if (!printOptions) return []
  const opts = printOptions[material]
  if (!opts) return []
  return FRAMES.filter((frame) => (opts[frame]?.length ?? 0) > 0)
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
