/**
 * Record a contact-form inquiry in Mailchimp (server-only).
 *
 * Adds the sender as a contact, tags them, and stores the message as a note on their profile.
 * Marketing consent is honoured: without the opt-in box ticked the contact is stored as
 * `transactional` and is never subscribed to campaigns.
 */

import {
  buildMailchimpNote,
  splitName,
  type ContactInquiry,
} from '@/lib/contact/contact-inquiry';
import { addMemberNote, upsertContactMember } from './client';
import { MAILCHIMP_TAGS } from './config';
import { setMemberTags } from './tags';

export function inquiryTagName(inquiryLabel: string): string {
  return `Inquiry: ${inquiryLabel}`;
}

export async function recordContactInquiry(
  listId: string,
  inquiry: ContactInquiry
): Promise<{ success: boolean; error?: string }> {
  const member = await upsertContactMember(listId, {
    email: inquiry.email,
    mergeFields: splitName(inquiry.name),
    subscribe: inquiry.marketingOptIn,
  });
  if (!member.success) return member;

  // Tags and the note are secondary: the contact already exists, so a failure here is reported
  // but does not undo the sync.
  const problems: string[] = [];

  const tags = await setMemberTags(listId, inquiry.email, [
    { name: MAILCHIMP_TAGS.CONTACT_INQUIRY, status: 'active' },
    { name: inquiryTagName(inquiry.inquiryLabel), status: 'active' },
  ]);
  if (!tags.success) problems.push(`tags: ${tags.error}`);

  const note = await addMemberNote(listId, inquiry.email, buildMailchimpNote(inquiry));
  if (!note.success) problems.push(`note: ${note.error}`);

  return problems.length ? { success: true, error: problems.join('; ') } : { success: true };
}
