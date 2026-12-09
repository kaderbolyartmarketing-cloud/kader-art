import type {
  ChecklistGroup,
  ChecklistState,
  ChecklistStateMap,
  HandoverOwner,
} from './types'

/**
 * One `site_settings` row per checklist item (`handover:<id>`), so two people ticking different
 * items at the same time never overwrite each other.
 */
export const HANDOVER_KEY_PREFIX = 'handover:'

export function handoverSettingKey(itemId: string): string {
  return `${HANDOVER_KEY_PREFIX}${itemId}`
}

export function serializeChecklistState(state: ChecklistState): string {
  return JSON.stringify({ done: state.done, at: state.at })
}

function parseValue(raw: string | null | undefined): Pick<ChecklistState, 'done' | 'at'> | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const { done, at } = parsed as Record<string, unknown>
    if (typeof done !== 'boolean') return null
    return { done, at: typeof at === 'string' ? at : '' }
  } catch {
    return null
  }
}

export interface SettingsRow {
  setting_key: string
  setting_value: string | null
  updated_by?: string | null
}

/** Rows that are not handover rows, or hold malformed values, are ignored. */
export function parseChecklistRows(rows: SettingsRow[] | null | undefined): ChecklistStateMap {
  const map: ChecklistStateMap = {}
  for (const row of rows ?? []) {
    if (!row.setting_key.startsWith(HANDOVER_KEY_PREFIX)) continue
    const value = parseValue(row.setting_value)
    if (!value) continue
    const id = row.setting_key.slice(HANDOVER_KEY_PREFIX.length)
    map[id] = { ...value, ...(row.updated_by ? { by: row.updated_by } : {}) }
  }
  return map
}

export interface Progress {
  done: number
  total: number
  /** Whole percent, 0 when there are no items. */
  percent: number
}

export function summarizeProgress(
  groups: ChecklistGroup[],
  state: ChecklistStateMap,
  owner?: HandoverOwner
): Progress {
  let total = 0
  let done = 0
  for (const group of groups) {
    for (const item of group.items) {
      if (owner && item.owner !== owner) continue
      total += 1
      if (state[item.id]?.done) done += 1
    }
  }
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) }
}
