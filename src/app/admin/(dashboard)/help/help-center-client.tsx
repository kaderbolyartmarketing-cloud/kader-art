'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  BarChart2,
  FileText,
  LayoutDashboard,
  Mail,
  Package,
  Presentation,
  Search,
  Settings,
  Tags,
  Upload,
} from 'lucide-react'
import {
  HELP_CARDS,
  KNOWLEDGE_SECTIONS,
  POPULAR_TOPICS,
  type HelpCard,
  type HelpCardIcon,
  cardSearchBlob,
  sectionSearchBlob,
} from './help-data'

const iconMap: Record<HelpCardIcon, LucideIcon> = {
  layout: LayoutDashboard,
  settings: Settings,
  package: Package,
  upload: Upload,
  mail: Mail,
  barChart: BarChart2,
  fileText: FileText,
  tags: Tags,
  presentation: Presentation,
}

function normalize(q: string) {
  return q.trim().toLowerCase()
}

function matchesQuery(blob: string, q: string) {
  const n = normalize(q)
  if (!n) return true
  return blob.includes(n)
}

export function HelpCenterClient() {
  const [query, setQuery] = useState('')
  const kbRef = useRef<HTMLElement>(null)

  const filteredCards = useMemo(() => {
    const n = normalize(query)
    if (!n) return HELP_CARDS
    return HELP_CARDS.filter((c) => matchesQuery(cardSearchBlob(c), n))
  }, [query])

  const filteredKb = useMemo(() => {
    const n = normalize(query)
    if (!n) return KNOWLEDGE_SECTIONS
    return KNOWLEDGE_SECTIONS.filter((s) => matchesQuery(sectionSearchBlob(s), n))
  }, [query])

  const onPopularTopic = useCallback((topic: (typeof POPULAR_TOPICS)[number]) => {
    if (topic.scrollToKb) {
      setQuery('')
      requestAnimationFrame(() => {
        kbRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      return
    }
    if (topic.query != null) {
      setQuery(topic.query)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  return (
    <div className="admin-help-v3">
      <header className="admin-help-v3-hero">
        <h1 className="admin-help-v3-title">Help Center</h1>
        <p className="admin-help-v3-lead">
          Explore our{' '}
          <span className="admin-help-v3-accent">Knowledge Base</span> for how the Kader Boly Art admin works—from
          products and imports to analytics, email, and integrations.
        </p>

        <div className="admin-help-v3-search-wrap">
          <label className="admin-help-v3-search" htmlFor="admin-help-search">
            <Search className="admin-help-v3-search-icon" strokeWidth={2} aria-hidden />
            <input
              id="admin-help-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics, integrations, or workflows…"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>

        <div className="admin-help-v3-popular">
          <span className="admin-help-v3-popular-label">Popular topics:</span>
          <div className="admin-help-v3-pills">
            {POPULAR_TOPICS.map((topic) => (
              <button
                key={topic.id}
                type="button"
                className="admin-help-v3-pill"
                onClick={() => onPopularTopic(topic)}
              >
                {topic.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="admin-help-v3-grid-wrap" aria-label="Help topics">
        {filteredCards.length === 0 ? (
          <p className="admin-help-v3-empty">
            No topics match that search. Try a shorter keyword or clear the search box.
          </p>
        ) : (
          <div className="admin-help-v3-grid">
            {filteredCards.map((card) => (
              <HelpTopicCard key={card.id} card={card} />
            ))}
          </div>
        )}
      </section>

      <section ref={kbRef} id="admin-help-knowledge-base" className="admin-help-v3-kb" aria-label="Knowledge base">
        <div className="admin-help-v3-kb-head">
          <h2 className="admin-help-v3-kb-title">Knowledge base</h2>
          <p className="admin-help-v3-kb-subtitle">
            Step-by-step context for how features connect. Use the search above to narrow these sections.
          </p>
        </div>

        {filteredKb.length === 0 ? (
          <p className="admin-help-v3-empty">No knowledge sections match that search.</p>
        ) : (
          <div className="admin-help-v3-kb-stack">
            {filteredKb.map((section) => (
              <article key={section.id} id={section.id} className="admin-help-v3-kb-card">
                <header className="admin-help-v3-kb-card-head">
                  <h3 className="admin-help-v3-kb-card-title">{section.title}</h3>
                  <p className="admin-help-v3-kb-card-summary">{section.summary}</p>
                </header>
                <div className="admin-help-v3-kb-blocks">
                  {section.blocks.map((block) => (
                    <div key={block.heading} className="admin-help-v3-kb-block">
                      <h4 className="admin-help-v3-kb-block-title">{block.heading}</h4>
                      <ol className="admin-help-v3-kb-steps">
                        {block.items.map((item, idx) => (
                          <li key={idx} className="admin-help-v3-kb-step">
                            {item}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function HelpTopicCard({ card }: { card: HelpCard }) {
  const Icon = iconMap[card.icon]
  const featured = Boolean(card.featured)

  return (
    <article
      className={
        featured ? 'admin-help-v3-card admin-help-v3-card--featured' : 'admin-help-v3-card'
      }
    >
      <div className="admin-help-v3-card-icon-wrap" aria-hidden>
        <Icon className="admin-help-v3-card-icon" strokeWidth={1.5} />
      </div>
      <h2 className="admin-help-v3-card-title">{card.title}</h2>
      <p className="admin-help-v3-card-desc">{card.description}</p>
      <Link href={card.href} className="admin-help-v3-card-cta">
        {card.learnLabel}
        <ArrowRight className="admin-help-v3-card-cta-arrow" strokeWidth={2} aria-hidden />
      </Link>
    </article>
  )
}
