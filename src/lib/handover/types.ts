export type HandoverOwner = 'jimmy' | 'jw' | 'kader'

export const HANDOVER_OWNER_LABELS: Record<HandoverOwner, string> = {
  jimmy: 'Jimmy',
  jw: 'JW',
  kader: 'Kader team',
}

export interface HandoverLink {
  label: string
  href: string
  /** Opens in a new tab when true (external sites). */
  external?: boolean
}

export interface ChecklistItem {
  /** Stable id. Persisted as `handover:<id>`; never rename once shipped. */
  id: string
  owner: HandoverOwner
  title: string
  detail?: string
  link?: HandoverLink
}

export interface ChecklistGroup {
  id: string
  title: string
  description?: string
  items: ChecklistItem[]
}

export interface GuideSection {
  heading: string
  /** Ordered steps. Backtick-wrapped text renders as inline code. */
  steps: string[]
}

export interface Guide {
  id: string
  title: string
  summary: string
  sections: GuideSection[]
  /** Highlighted cautions shown above the steps. */
  warnings?: string[]
  links?: HandoverLink[]
}

export interface AccountTransfer {
  id: string
  service: string
  usedFor: string
  /** Ordered steps to hand ownership to the Kader account. */
  steps: string[]
  /** Follow-up changes needed in this app or its hosting after the transfer. */
  afterTransfer?: string[]
  link?: HandoverLink
}

export interface EnvVarReference {
  name: string
  service: string
  required: boolean
  note?: string
}

export interface ChecklistState {
  done: boolean
  /** ISO timestamp of the last change. */
  at: string
  /** Admin email that made the last change. */
  by?: string
}

export type ChecklistStateMap = Record<string, ChecklistState>
