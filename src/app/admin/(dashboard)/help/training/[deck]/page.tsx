import { notFound, redirect } from 'next/navigation'
import { getAdminSession } from '@/lib/auth/admin-session'
import { canViewDeck, getDeck } from '@/lib/training/registry'
import { SlideDeckPlayer } from '../slide-deck-player'

// Admin pages require authentication.
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ deck: string }> }

export async function generateMetadata({ params }: Props) {
  const { deck: deckId } = await params
  const deck = getDeck(deckId)
  return { title: deck ? `${deck.title} - Training` : 'Training' }
}

export default async function TrainingDeckPage({ params }: Props) {
  const { deck: deckId } = await params
  const deck = getDeck(deckId)
  if (!deck) notFound()

  const session = await getAdminSession()
  const isSuperAdmin = Boolean(session?.isSuperAdmin)
  if (!canViewDeck(deck, isSuperAdmin)) redirect('/admin/help/training')

  // Only suggest a follow-up deck this person is allowed to open.
  const recap = deck.slides.find((slide) => slide.layout === 'recap')
  const suggested = recap?.layout === 'recap' && recap.nextDeckId ? getDeck(recap.nextDeckId) : undefined
  const nextDeck =
    suggested && canViewDeck(suggested, isSuperAdmin)
      ? { id: suggested.id, title: suggested.title }
      : null

  return <SlideDeckPlayer deck={deck} nextDeck={nextDeck} />
}
