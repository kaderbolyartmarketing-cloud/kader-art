'use client'

import { Fragment, useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BookOpen,
  Check,
  ClipboardCheck,
  ExternalLink,
  KeyRound,
  ListChecks,
  Server,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  ACCOUNT_TRANSFERS,
  ADMIN_MANAGED_SETTINGS,
  CHECKLIST_GROUPS,
  ENV_VARS,
  GUIDES,
  HANDOVER_AS_OF,
} from '@/lib/handover/content'
import {
  handoverSettingKey,
  serializeChecklistState,
  summarizeProgress,
  type Progress,
} from '@/lib/handover/state'
import {
  HANDOVER_OWNER_LABELS,
  type ChecklistItem,
  type ChecklistStateMap,
  type HandoverLink,
  type HandoverOwner,
} from '@/lib/handover/types'

type TabId = 'checklist' | 'guides' | 'transfer' | 'reference'

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'checklist', label: 'Checklist', icon: ListChecks },
  { id: 'guides', label: 'Setup guides', icon: BookOpen },
  { id: 'transfer', label: 'Account transfer', icon: KeyRound },
  { id: 'reference', label: 'Reference', icon: Server },
]

const OWNERS: HandoverOwner[] = ['jimmy', 'jw', 'kader']

/** Renders backtick-wrapped text as inline code. */
function Inline({ text }: { text: string }) {
  const parts = text.split('`')
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>
      )}
    </>
  )
}

function ItemLink({ link }: { link: HandoverLink }) {
  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className="admin-settings-link">
        {link.label} <ExternalLink aria-hidden />
      </a>
    )
  }
  return (
    <Link href={link.href} className="admin-settings-link">
      {link.label}
    </Link>
  )
}

function ProgressBar({ label, progress }: { label: string; progress: Progress }) {
  return (
    <div className="admin-handover-progress">
      <div className="admin-handover-progress-head">
        <span>{label}</span>
        <span>
          {progress.done} of {progress.total}
        </span>
      </div>
      <div
        className="admin-handover-progress-track"
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
      >
        <span style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  )
}

function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (!iso || Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function HandoverClient({
  initialState,
  currentUserEmail,
  loadError,
}: {
  initialState: ChecklistStateMap
  currentUserEmail: string
  loadError: string | null
}) {
  const [tab, setTab] = useState<TabId>('checklist')
  const [state, setState] = useState<ChecklistStateMap>(initialState)
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set())
  const [error, setError] = useState<string | null>(loadError)

  const overall = useMemo(() => summarizeProgress(CHECKLIST_GROUPS, state), [state])
  const byOwner = useMemo(
    () =>
      OWNERS.map((owner) => ({
        owner,
        progress: summarizeProgress(CHECKLIST_GROUPS, state, owner),
      })).filter((entry) => entry.progress.total > 0),
    [state]
  )

  const toggle = useCallback(
    async (item: ChecklistItem) => {
      if (pending.has(item.id)) return
      const previous = state[item.id]
      const next = {
        done: !previous?.done,
        at: new Date().toISOString(),
        by: currentUserEmail,
      }

      setError(null)
      setState((s) => ({ ...s, [item.id]: next }))
      setPending((p) => new Set(p).add(item.id))

      const { error: saveError } = await createClient()
        .from('site_settings')
        .upsert(
          {
            setting_key: handoverSettingKey(item.id),
            setting_value: serializeChecklistState(next),
            setting_type: 'string',
            description: `Handover checklist: ${item.title}`,
            updated_by: currentUserEmail,
          },
          { onConflict: 'setting_key' }
        )

      setPending((p) => {
        const copy = new Set(p)
        copy.delete(item.id)
        return copy
      })

      if (saveError) {
        console.error('Handover checklist save failed:', saveError)
        setState((s) => {
          const copy = { ...s }
          if (previous) copy[item.id] = previous
          else delete copy[item.id]
          return copy
        })
        setError('That change could not be saved. Check your connection and try again.')
      }
    },
    [currentUserEmail, pending, state]
  )

  return (
    <div className="admin-settings admin-dash admin-handover">
      <header className="admin-dash-header admin-settings-header">
        <div className="admin-dash-heading">
          <span className="admin-dash-eyebrow">Workspace / Handover</span>
          <h1 className="admin-settings-title">Handover</h1>
          <p className="admin-settings-subtitle">
            Everything needed to hand the Kader Boly Art web app to its owners: what is left to do,
            how each integration is set up, and how each account changes hands. Status as of{' '}
            {HANDOVER_AS_OF}.
          </p>
        </div>
        <div className="admin-handover-summary" aria-label="Overall progress">
          <ClipboardCheck aria-hidden />
          <span>
            <strong>{overall.percent}%</strong>
            <small>
              {overall.done} of {overall.total} done
            </small>
          </span>
        </div>
      </header>

      {error && (
        <div className="admin-settings-notice is-error" role="alert">
          <AlertTriangle aria-hidden /> {error}
        </div>
      )}

      <div className="admin-handover-tablist" role="tablist" aria-label="Handover sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`handover-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`handover-panel-${id}`}
            className="admin-handover-tab"
            onClick={() => setTab(id)}
          >
            <Icon aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {tab === 'checklist' && (
        <section
          id="handover-panel-checklist"
          role="tabpanel"
          aria-labelledby="handover-tab-checklist"
          className="admin-handover-stack"
        >
          <div className="admin-settings-panel">
            <div className="admin-settings-panel-body admin-handover-progress-grid">
              {byOwner.map(({ owner, progress }) => (
                <ProgressBar key={owner} label={HANDOVER_OWNER_LABELS[owner]} progress={progress} />
              ))}
            </div>
          </div>

          {CHECKLIST_GROUPS.map((group) => {
            const progress = summarizeProgress([group], state)
            return (
              <div key={group.id} className="admin-settings-panel">
                <div className="admin-settings-panel-head">
                  <div>
                    <h2>{group.title}</h2>
                    {group.description && <p>{group.description}</p>}
                  </div>
                  <span className="admin-handover-count">
                    {progress.done}/{progress.total}
                  </span>
                </div>
                <ul className="admin-handover-items">
                  {group.items.map((item) => {
                    const entry = state[item.id]
                    const done = Boolean(entry?.done)
                    const checkboxId = `handover-item-${item.id}`
                    return (
                      <li key={item.id} className={`admin-handover-item${done ? ' is-done' : ''}`}>
                        <input
                          id={checkboxId}
                          type="checkbox"
                          checked={done}
                          disabled={pending.has(item.id)}
                          onChange={() => void toggle(item)}
                        />
                        <div className="admin-handover-item-body">
                          <label htmlFor={checkboxId} className="admin-handover-item-title">
                            {item.title}
                          </label>
                          {item.detail && (
                            <p className="admin-handover-item-detail">
                              <Inline text={item.detail} />
                            </p>
                          )}
                          {item.link && <ItemLink link={item.link} />}
                          {done && entry?.at && (
                            <p className="admin-handover-item-meta">
                              <Check aria-hidden /> Done {formatWhen(entry.at)}
                              {entry.by ? ` by ${entry.by}` : ''}
                            </p>
                          )}
                        </div>
                        <span className={`admin-handover-owner is-${item.owner}`}>
                          {HANDOVER_OWNER_LABELS[item.owner]}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </section>
      )}

      {tab === 'guides' && (
        <section
          id="handover-panel-guides"
          role="tabpanel"
          aria-labelledby="handover-tab-guides"
          className="admin-handover-stack"
        >
          {GUIDES.map((guide) => (
            <details key={guide.id} id={guide.id} className="admin-settings-panel admin-handover-details">
              <summary>
                <span className="admin-handover-details-title">{guide.title}</span>
                <span className="admin-handover-details-summary">
                  <Inline text={guide.summary} />
                </span>
              </summary>
              <div className="admin-settings-panel-body">
                {guide.warnings?.map((warning) => (
                  <div key={warning} className="admin-handover-warning">
                    <AlertTriangle aria-hidden />
                    <p>
                      <Inline text={warning} />
                    </p>
                  </div>
                ))}
                {guide.sections.map((section) => (
                  <div key={section.heading} className="admin-handover-section">
                    <h3>{section.heading}</h3>
                    <ol>
                      {section.steps.map((step) => (
                        <li key={step}>
                          <Inline text={step} />
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
                {guide.links && (
                  <div className="admin-handover-links">
                    {guide.links.map((link) => (
                      <ItemLink key={link.href} link={link} />
                    ))}
                  </div>
                )}
              </div>
            </details>
          ))}
        </section>
      )}

      {tab === 'transfer' && (
        <section
          id="handover-panel-transfer"
          role="tabpanel"
          aria-labelledby="handover-tab-transfer"
          className="admin-handover-stack"
        >
          <div className="admin-settings-callout">
            <KeyRound aria-hidden />
            <div>
              <strong>Order of operations</strong>
              <p>
                Create the Kader-owned Gmail first and turn on 2-step verification. Add it to each
                service as an owner, confirm it can sign in, and only then remove the old owner.
                Menu names in these services change often, so treat the paths as a guide.
              </p>
            </div>
          </div>

          {ACCOUNT_TRANSFERS.map((transfer) => (
            <details key={transfer.id} id={`transfer-${transfer.id}`} className="admin-settings-panel admin-handover-details">
              <summary>
                <span className="admin-handover-details-title">{transfer.service}</span>
                <span className="admin-handover-details-summary">
                  <Inline text={transfer.usedFor} />
                </span>
              </summary>
              <div className="admin-settings-panel-body">
                <div className="admin-handover-section">
                  <h3>Transfer ownership</h3>
                  <ol>
                    {transfer.steps.map((step) => (
                      <li key={step}>
                        <Inline text={step} />
                      </li>
                    ))}
                  </ol>
                </div>
                {transfer.afterTransfer && (
                  <div className="admin-handover-section">
                    <h3>After the transfer</h3>
                    <ul>
                      {transfer.afterTransfer.map((step) => (
                        <li key={step}>
                          <Inline text={step} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          ))}
        </section>
      )}

      {tab === 'reference' && (
        <section
          id="handover-panel-reference"
          role="tabpanel"
          aria-labelledby="handover-tab-reference"
          className="admin-handover-stack"
        >
          <div className="admin-settings-panel">
            <div className="admin-settings-panel-head">
              <div>
                <h2>Cloudflare environment variables</h2>
                <p>
                  Set on the Worker under Settings, Build, Variables and secrets (for the build) and
                  Settings, Variables and secrets (for the running site). Use the same names in both.
                  Names only. Values are never shown here, so keep them in the owner&apos;s password
                  manager.
                </p>
              </div>
            </div>
            <div className="admin-handover-table-wrap">
              <table className="admin-handover-table">
                <thead>
                  <tr>
                    <th scope="col">Variable</th>
                    <th scope="col">Service</th>
                    <th scope="col">Required</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {ENV_VARS.map((env) => (
                    <tr key={env.name}>
                      <td>
                        <code>{env.name}</code>
                      </td>
                      <td>{env.service}</td>
                      <td>{env.required ? 'Yes' : 'Optional'}</td>
                      <td>{env.note ? <Inline text={env.note} /> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-settings-panel">
            <div className="admin-settings-panel-head">
              <div>
                <h2>Managed in this admin</h2>
                <p>Stored in the database, so changing them does not need a deploy.</p>
              </div>
              <Link href="/admin/settings" className="admin-settings-link">
                Open Settings
              </Link>
            </div>
            <ul className="admin-handover-plain-list">
              {ADMIN_MANAGED_SETTINGS.map((setting) => (
                <li key={setting.label}>
                  <strong>{setting.label}</strong>
                  <span>{setting.where}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}
