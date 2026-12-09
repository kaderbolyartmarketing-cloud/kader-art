import type { Deck } from '../types'

export const ordersDeliveryDeck: Deck = {
  id: 'orders-delivery',
  title: 'Orders and delivery tracking',
  summary: 'Follow an order from payment to delivery and know what the customer is told at each step.',
  audience: 'team',
  minutes: 5,
  slides: [
    {
      id: 'intro',
      layout: 'title',
      title: 'Orders and delivery tracking',
      subtitle: 'From a paid order to a delivered one, and what your customer hears along the way.',
    },
    {
      id: 'status-flow',
      layout: 'flow',
      title: 'The four statuses',
      intro: 'Every paid order sits in one of these. Orders without prints skip Print Processing.',
      nodes: [
        { label: 'New Order', detail: 'Paid and waiting for you' },
        { label: 'Print Processing', detail: 'Print orders only: with the print partner' },
        { label: 'Shipped', detail: 'On its way to the customer' },
        { label: 'Delivered', detail: 'Arrived. The order is complete' },
      ],
    },
    {
      id: 'orders-page',
      layout: 'shot',
      title: 'The Orders page',
      caption: 'Totals at the top, a filterable list in the middle, and a recent activity feed.',
      image: {
        src: '/training/orders-delivery/orders-list.png',
        alt: 'The Orders page with summary totals and the orders table',
        pending: true,
      },
      highlights: [
        { x: 4, y: 10, w: 92, h: 14, label: 'Totals' },
        { x: 4, y: 28, w: 40, h: 8, label: 'Filter by status' },
        { x: 4, y: 40, w: 92, h: 50, label: 'Orders' },
      ],
    },
    {
      id: 'change-status',
      layout: 'shot',
      title: 'Changing a status',
      caption: 'Open the actions menu on an order and pick the next status.',
      image: {
        src: '/training/orders-delivery/status-menu.png',
        alt: 'The order actions menu with Mark as shipped and Mark as delivered',
        pending: true,
      },
      highlights: [{ x: 76, y: 38, w: 20, h: 30, label: 'Actions menu' }],
    },
    {
      id: 'menu-options',
      layout: 'steps',
      title: 'What each action does',
      steps: [
        { title: 'Mark as new', body: 'Puts the order back to New Order.' },
        {
          title: 'Send to print',
          body: 'Print orders only. Sets the status to Print Processing. The order itself is sent to the print partner automatically when payment completes.',
        },
        { title: 'Mark as shipped', body: 'Use it once the item has left. Emails the customer.' },
        { title: 'Mark as delivered', body: 'Use it when you know it has arrived. Emails the customer.' },
      ],
    },
    {
      id: 'customer-email',
      layout: 'callout',
      title: 'The customer is emailed automatically',
      tone: 'info',
      body: 'Every time you change a status, the customer gets an "Order status update" email.',
      points: [
        'The subject reads "Your order [number], [status]".',
        'It lists the items and the order total.',
        'The email invites customers to reply. It is sent from a no-reply style address (noreply@updates.kaderboly.art by default), so confirm someone monitors replies or changes the sender address.',
        'No email is sent if the status does not actually change, or if the order has no customer email.',
      ],
    },
    {
      id: 'no-tracking-number',
      layout: 'callout',
      title: 'Carrier tracking numbers',
      tone: 'warning',
      body: 'The status email does not include a carrier tracking number or link, and this page does not store one.',
      points: [
        'If a customer asks where their order is, check the carrier directly, then reply to them.',
        'Print partner shipments are tracked in the print partner dashboard.',
      ],
    },
    {
      id: 'only-paid',
      layout: 'callout',
      title: 'Good to know',
      tone: 'tip',
      body: 'Only paid orders can have their status changed here.',
      points: [
        'A "Print Processing" status is only available when the order contains a print.',
        'The bell in the top bar shows a dot while any paid order is still a New Order.',
        'Revenue and delivered totals update as you move orders along.',
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'New Order, then Print Processing for prints, then Shipped, then Delivered.',
        'Change status from the actions menu on each order.',
        'The customer is emailed every time the status changes.',
        'Carrier tracking numbers are not stored or emailed.',
      ],
      nextDeckId: 'emails-notifications',
    },
  ],
}
