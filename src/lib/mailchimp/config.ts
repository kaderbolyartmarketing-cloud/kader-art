/**
 * Shared Mailchimp config helpers (server-only).
 */

import { getSiteUrl } from '@/lib/site-url';

export const MAILCHIMP_TAGS = {
  PROSPECT: 'Prospect',
  BUYER: 'Buyer',
  VIP_COLLECTORS: 'VIP Collectors',
  CONTACT_INQUIRY: 'Contact Inquiry',
} as const;

export const VIP_SPEND_THRESHOLD = 1000;

export function getStoreId(): string {
  return (process.env.MAILCHIMP_STORE_ID || 'kader-boly-art').trim();
}

export { getSiteUrl };

export function getCheckoutUrl(): string {
  return `${getSiteUrl()}/checkout`;
}

export function getEnvAudienceId(): string {
  return (process.env.MAILCHIMP_AUDIENCE_ID || '').trim();
}
