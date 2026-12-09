import type { Deck } from './types'
import { addProductDeck } from './decks/add-product'
import { addPrintProductDeck } from './decks/add-print-product'
import { siteTourDeck } from './decks/site-tour'
import { ordersDeliveryDeck } from './decks/orders-delivery'
import { emailsNotificationsDeck } from './decks/emails-notifications'
import { contentManagementDeck } from './decks/content-management'
import { trackingIntegrationsDeck } from './decks/tracking-integrations'
import { handoverDemoDeck } from './decks/handover-demo'

/** Display order in the gallery. */
export const DECKS: Deck[] = [
  siteTourDeck,
  addProductDeck,
  addPrintProductDeck,
  ordersDeliveryDeck,
  emailsNotificationsDeck,
  contentManagementDeck,
  trackingIntegrationsDeck,
  handoverDemoDeck,
]

export function getDeck(id: string): Deck | undefined {
  return DECKS.find((deck) => deck.id === id)
}

export function canViewDeck(deck: Deck, isSuperAdmin: boolean): boolean {
  return deck.audience === 'team' || isSuperAdmin
}

export function listDecksFor(isSuperAdmin: boolean): Deck[] {
  return DECKS.filter((deck) => canViewDeck(deck, isSuperAdmin))
}
