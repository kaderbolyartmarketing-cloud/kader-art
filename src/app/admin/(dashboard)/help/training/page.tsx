import Link from 'next/link'
import { ArrowRight, Clock, Layers, Presentation } from 'lucide-react'
import { getAdminSession } from '@/lib/auth/admin-session'
import { listDecksFor } from '@/lib/training/registry'
import type { Deck } from '@/lib/training/types'

export const metadata = {
  title: 'Training slide shows - Admin Dashboard',
  description: 'Replayable slide shows for training the Kader Boly Art team.',
}

// Admin pages require authentication.
export const dynamic = 'force-dynamic'

function DeckCard({ deck }: { deck: Deck }) {
  return (
    <Link href={`/admin/help/training/${deck.id}`} className="admin-training-card">
      <span className="admin-training-card-icon" aria-hidden>
        <Presentation />
      </span>
      <h3>{deck.title}</h3>
      <p>{deck.summary}</p>
      <span className="admin-training-card-meta">
        <span>
          <Clock aria-hidden /> {deck.minutes} min
        </span>
        <span>
          <Layers aria-hidden /> {deck.slides.length} slides
        </span>
        <span className="admin-training-card-go">
          Start <ArrowRight aria-hidden />
        </span>
      </span>
    </Link>
  )
}

export default async function TrainingGalleryPage() {
  const session = await getAdminSession()
  const decks = listDecksFor(Boolean(session?.isSuperAdmin))
  const teamDecks = decks.filter((deck) => deck.audience === 'team')
  const superAdminDecks = decks.filter((deck) => deck.audience === 'super_admin')

  return (
    <div className="admin-settings admin-dash admin-training">
      <header className="admin-dash-header admin-settings-header">
        <div className="admin-dash-heading">
          <span className="admin-dash-eyebrow">Help / Training</span>
          <h1 className="admin-settings-title">Training slide shows</h1>
          <p className="admin-settings-subtitle">
            Short, replayable walk-throughs. Use the arrow keys to move, F for full screen, and O for a
            text version.
          </p>
        </div>
        <Link href="/admin/help" className="admin-settings-link">
          Back to Help Center
        </Link>
      </header>

      <section aria-labelledby="training-team-heading" className="admin-training-section">
        <h2 id="training-team-heading" className="admin-training-section-title">
          For the Kader team
        </h2>
        <div className="admin-training-grid">
          {teamDecks.map((deck) => (
            <DeckCard key={deck.id} deck={deck} />
          ))}
        </div>
      </section>

      {superAdminDecks.length > 0 && (
        <section aria-labelledby="training-super-heading" className="admin-training-section">
          <h2 id="training-super-heading" className="admin-training-section-title">
            Handover (super admins)
          </h2>
          <div className="admin-training-grid">
            {superAdminDecks.map((deck) => (
              <DeckCard key={deck.id} deck={deck} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
