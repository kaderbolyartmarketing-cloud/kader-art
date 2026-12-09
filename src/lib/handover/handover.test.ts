import { describe, expect, it } from 'vitest'
import { ACCOUNT_TRANSFERS, CHECKLIST_GROUPS, ENV_VARS, GUIDES } from './content'
import {
  handoverSettingKey,
  parseChecklistRows,
  serializeChecklistState,
  summarizeProgress,
} from './state'

const allItems = CHECKLIST_GROUPS.flatMap((g) => g.items)

describe('handover content', () => {
  it('uses unique, key-safe checklist ids', () => {
    const ids = allItems.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('has unique ids for guides, transfers and env vars', () => {
    for (const list of [GUIDES.map((g) => g.id), ACCOUNT_TRANSFERS.map((t) => t.id), ENV_VARS.map((e) => e.name)]) {
      expect(new Set(list).size).toBe(list.length)
    }
  })

  it('has no empty groups, guides or steps', () => {
    for (const group of CHECKLIST_GROUPS) expect(group.items.length).toBeGreaterThan(0)
    for (const guide of GUIDES) {
      expect(guide.sections.length).toBeGreaterThan(0)
      for (const section of guide.sections) expect(section.steps.length).toBeGreaterThan(0)
    }
    for (const transfer of ACCOUNT_TRANSFERS) expect(transfer.steps.length).toBeGreaterThan(0)
  })

  it('has a transfer entry for every transfer checklist item', () => {
    const transferIds = new Set(ACCOUNT_TRANSFERS.map((t) => t.id))
    for (const item of allItems.filter((i) => i.id.startsWith('transfer-'))) {
      expect(transferIds.has(item.id.replace('transfer-', ''))).toBe(true)
    }
  })

  it('never embeds secret-looking values in env var notes', () => {
    for (const env of ENV_VARS) expect(env.note ?? '').not.toMatch(/sk_|eyJ|EAA[A-Za-z0-9]{10}/)
  })
})

describe('handover state', () => {
  it('round-trips a checklist row', () => {
    const at = '2026-12-09T12:00:00.000Z'
    const rows = [
      {
        setting_key: handoverSettingKey('kader-gmail'),
        setting_value: serializeChecklistState({ done: true, at }),
        updated_by: 'jimmy@example.com',
      },
    ]
    expect(parseChecklistRows(rows)).toEqual({
      'kader-gmail': { done: true, at, by: 'jimmy@example.com' },
    })
  })

  it('ignores unrelated and malformed rows', () => {
    const rows = [
      { setting_key: 'gtm_container_id', setting_value: 'GTM-1' },
      { setting_key: 'handover:a', setting_value: 'not json' },
      { setting_key: 'handover:b', setting_value: '{"done":"yes"}' },
      { setting_key: 'handover:c', setting_value: null },
    ]
    expect(parseChecklistRows(rows)).toEqual({})
    expect(parseChecklistRows(null)).toEqual({})
  })

  it('summarizes progress overall and per owner', () => {
    const jimmyItem = allItems.find((i) => i.owner === 'jimmy')!
    const state = { [jimmyItem.id]: { done: true, at: '' }, unknown: { done: true, at: '' } }

    const overall = summarizeProgress(CHECKLIST_GROUPS, state)
    expect(overall.total).toBe(allItems.length)
    expect(overall.done).toBe(1)
    expect(overall.percent).toBe(Math.round((1 / allItems.length) * 100))

    const jw = summarizeProgress(CHECKLIST_GROUPS, state, 'jw')
    expect(jw.done).toBe(0)
    expect(jw.total).toBe(allItems.filter((i) => i.owner === 'jw').length)
  })

  it('reports 0 percent when there is nothing to count', () => {
    expect(summarizeProgress([], {})).toEqual({ done: 0, total: 0, percent: 0 })
  })
})
