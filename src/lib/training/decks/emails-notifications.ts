import type { Deck } from '../types'

export const emailsNotificationsDeck: Deck = {
  id: 'emails-notifications',
  title: 'Emails and notifications',
  summary: 'Which emails the site sends, who receives them, and how Mailchimp fits in.',
  audience: 'team',
  minutes: 5,
  slides: [
    {
      id: 'intro',
      layout: 'title',
      title: 'Emails and notifications',
      subtitle: 'Who gets which email, and what Mailchimp does separately.',
    },
    {
      id: 'two-systems',
      layout: 'flow',
      title: 'Two different email systems',
      intro: 'It helps to keep these apart.',
      nodes: [
        { label: 'Order emails', detail: 'Sent by the site through Resend, right after a purchase or a status change' },
        { label: 'Marketing emails', detail: 'Sent by Mailchimp: newsletters and abandoned-cart reminders' },
      ],
    },
    {
      id: 'order-emails',
      layout: 'steps',
      title: 'Emails sent by the site',
      steps: [
        { title: 'Order confirmation to the customer', body: 'Sent when payment succeeds. Subject: "Your Order Confirmation".' },
        { title: 'New sale alert to you', body: 'Sent to the team members who opted in. Subject starts "New Sale".' },
        { title: 'Order status update to the customer', body: 'Sent each time you change an order status in Orders.' },
      ],
    },
    {
      id: 'who-gets-sales',
      layout: 'shot',
      title: 'Who receives new sale alerts',
      caption: 'In Settings, Admin Users, each person can turn on "Receive sales emails" and choose where they go.',
      image: {
        src: '/training/emails-notifications/sales-email-settings.png',
        alt: 'The admin user email preferences with the Receive sales emails option',
        pending: true,
      },
      highlights: [
        { x: 10, y: 38, w: 80, h: 12, label: 'Notification email' },
        { x: 10, y: 54, w: 80, h: 10, label: 'Receive sales emails' },
      ],
    },
    {
      id: 'sales-email-rules',
      layout: 'callout',
      title: 'Alert recipients',
      tone: 'info',
      body: 'A new sale alert goes to everyone who has "Receive sales emails" ticked.',
      points: [
        'It uses their notification email if set, otherwise their sign-in email.',
        'A default sales address can also be set up by whoever manages the site, and it receives every alert too.',
        'Settings has a test button that sends a sample to check delivery. Use an inbox you can open.',
      ],
    },
    {
      id: 'mailchimp-tags',
      layout: 'steps',
      title: 'What Mailchimp learns about shoppers',
      steps: [
        { title: 'Newsletter sign-up', body: 'The person is added to your audience and tagged Prospect.' },
        { title: 'Completed purchase', body: 'They are tagged Buyer, and the order is recorded in Mailchimp.' },
        { title: 'Spend of $1,000 or more', body: 'They are also tagged VIP Collectors.' },
        { title: 'Abandoned checkout', body: 'If someone leaves checkout with an email entered, their cart is sent to Mailchimp.' },
      ],
    },
    {
      id: 'abandoned-cart',
      layout: 'callout',
      title: 'Abandoned-cart reminders',
      tone: 'warning',
      body: 'The site sends the cart to Mailchimp. The reminder email itself is built and sent in Mailchimp.',
      points: [
        'The timing and wording are set in a Mailchimp Customer Journey that starts when a cart is abandoned.',
        'When the person buys, their open cart is removed so the reminder stops.',
        'If no reminders go out, the journey in Mailchimp is the first place to check.',
      ],
    },
    {
      id: 'email-marketing-page',
      layout: 'shot',
      title: 'The Email Marketing page',
      caption: 'Check the Mailchimp connection and run a manual sync when you need to catch up.',
      image: {
        src: '/training/emails-notifications/email-marketing.png',
        alt: 'The Email Marketing page with the Mailchimp connection status and sync buttons',
        pending: true,
      },
      highlights: [
        { x: 4, y: 14, w: 44, h: 16, label: 'Connection status' },
        { x: 52, y: 14, w: 44, h: 30, label: 'Sync contacts and abandoned carts' },
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'The site sends order emails. Mailchimp sends marketing emails.',
        'Turn on "Receive sales emails" to get an alert for every sale.',
        'Status changes email the customer automatically.',
        'Mailchimp tags shoppers as Prospect, Buyer, and VIP Collectors.',
        'Abandoned-cart reminders are built in Mailchimp.',
      ],
      nextDeckId: 'content-management',
    },
  ],
}
