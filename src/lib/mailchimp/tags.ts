/**
 * Mailchimp list member tags (server-only).
 */

import { addOrUpdateMember, request, subscriberHash } from './client';
import { MAILCHIMP_TAGS, VIP_SPEND_THRESHOLD } from './config';

export type TagStatus = 'active' | 'inactive';

export async function setMemberTags(
  listId: string,
  email: string,
  tags: Array<{ name: string; status: TagStatus }>
): Promise<{ success: boolean; error?: string }> {
  const hash = subscriberHash(email);
  const result = await request<unknown>(
    'POST',
    `/lists/${listId}/members/${hash}/tags`,
    { tags }
  );
  if (result.error) return { success: false, error: result.error };
  return { success: true };
}

export async function applyProspectTag(
  listId: string,
  email: string,
  mergeFields?: { FNAME?: string; LNAME?: string }
): Promise<{ success: boolean; error?: string }> {
  const member = await addOrUpdateMember(listId, {
    email,
    status: 'subscribed',
    mergeFields,
  });
  if (!member.success) return member;
  return setMemberTags(listId, email, [
    { name: MAILCHIMP_TAGS.PROSPECT, status: 'active' },
  ]);
}

/**
 * Apply Buyer tag; also VIP Collectors when lifetime spend >= threshold.
 */
export async function applyPurchaseTags(
  listId: string,
  email: string,
  totalSpent: number,
  mergeFields?: { FNAME?: string; LNAME?: string }
): Promise<{ success: boolean; error?: string }> {
  const member = await addOrUpdateMember(listId, {
    email,
    status: 'subscribed',
    mergeFields,
  });
  if (!member.success) return member;

  const tags: Array<{ name: string; status: TagStatus }> = [
    { name: MAILCHIMP_TAGS.BUYER, status: 'active' },
  ];
  if (totalSpent >= VIP_SPEND_THRESHOLD) {
    tags.push({ name: MAILCHIMP_TAGS.VIP_COLLECTORS, status: 'active' });
  }

  return setMemberTags(listId, email, tags);
}

/**
 * Reconcile tags from marketing contact source + spend.
 */
export async function reconcileContactTags(
  listId: string,
  email: string,
  options: {
    source?: string | null;
    totalSpent?: number | null;
    mergeFields?: { FNAME?: string; LNAME?: string };
  }
): Promise<{ success: boolean; error?: string }> {
  const { source, totalSpent = 0, mergeFields } = options;
  const spent = Number(totalSpent) || 0;

  const member = await addOrUpdateMember(listId, {
    email,
    status: 'subscribed',
    mergeFields,
  });
  if (!member.success) return member;

  const tags: Array<{ name: string; status: TagStatus }> = [];

  const isBuyer = source === 'purchase' || spent > 0;
  const isProspect =
    source === 'newsletter' ||
    (!isBuyer && source !== 'purchase');

  if (isProspect) {
    tags.push({ name: MAILCHIMP_TAGS.PROSPECT, status: 'active' });
  }
  if (isBuyer) {
    tags.push({ name: MAILCHIMP_TAGS.BUYER, status: 'active' });
  }
  if (spent >= VIP_SPEND_THRESHOLD) {
    tags.push({ name: MAILCHIMP_TAGS.VIP_COLLECTORS, status: 'active' });
  }

  if (tags.length === 0) {
    tags.push({ name: MAILCHIMP_TAGS.PROSPECT, status: 'active' });
  }

  return setMemberTags(listId, email, tags);
}
