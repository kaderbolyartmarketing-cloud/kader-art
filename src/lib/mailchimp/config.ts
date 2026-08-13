/**
 * Shared Mailchimp config helpers (server-only).
 */

export const MAILCHIMP_TAGS = {
  PROSPECT: 'Prospect',
  BUYER: 'Buyer',
  VIP_COLLECTORS: 'VIP Collectors',
} as const;

export const VIP_SPEND_THRESHOLD = 1000;

export function getStoreId(): string {
  return (process.env.MAILCHIMP_STORE_ID || 'kader-boly-art').trim();
}

export function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    'https://kaderbolyart.com';
  return url.replace(/\/$/, '');
}

export function getCheckoutUrl(): string {
  return `${getSiteUrl()}/checkout`;
}

export function getEnvAudienceId(): string {
  return (process.env.MAILCHIMP_AUDIENCE_ID || '').trim();
}
