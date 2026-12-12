/**
 * Contact form inquiry: validation and shared helpers (no I/O).
 * The form UI validates for convenience; this is the authoritative check on the server.
 */

import { inquiryTypes } from '@/app/contact/contact-data'

export interface ContactInquiry {
  name: string
  email: string
  inquiryType: string
  inquiryLabel: string
  subject: string
  message: string
  /** True only when the visitor ticked the marketing opt-in box. */
  marketingOptIn: boolean
}

export type ContactValidationResult =
  | { ok: true; inquiry: ContactInquiry }
  | { ok: false; errors: Record<string, string> }

export const CONTACT_LIMITS = {
  name: 120,
  email: 254,
  subject: 200,
  messageMin: 10,
  message: 5000,
} as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function validateContactInquiry(body: unknown): ContactValidationResult {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const errors: Record<string, string> = {}

  const name = text(input.name)
  const email = text(input.email).toLowerCase()
  const inquiryType = text(input.inquiryType)
  const subject = text(input.subject)
  const message = text(input.message)

  if (!name) errors.name = 'Name is required'
  else if (name.length > CONTACT_LIMITS.name) errors.name = 'Name is too long'

  if (!email) errors.email = 'Email is required'
  else if (!EMAIL_PATTERN.test(email) || email.length > CONTACT_LIMITS.email) {
    errors.email = 'Please enter a valid email address'
  }

  const inquiry = inquiryTypes.find((t) => t.value === inquiryType)
  if (!inquiry) errors.inquiryType = 'Please select an inquiry type'

  if (!subject) errors.subject = 'Subject is required'
  else if (subject.length > CONTACT_LIMITS.subject) errors.subject = 'Subject is too long'

  if (!message) errors.message = 'Message is required'
  else if (message.length < CONTACT_LIMITS.messageMin) {
    errors.message = `Message must be at least ${CONTACT_LIMITS.messageMin} characters long`
  } else if (message.length > CONTACT_LIMITS.message) {
    errors.message = 'Message is too long'
  }

  if (Object.keys(errors).length > 0 || !inquiry) return { ok: false, errors }

  return {
    ok: true,
    inquiry: {
      name,
      email,
      inquiryType: inquiry.value,
      inquiryLabel: inquiry.label,
      subject,
      message,
      marketingOptIn: input.marketingOptIn === true,
    },
  }
}

/** "Ada Lovelace King" -> FNAME "Ada", LNAME "Lovelace King". */
export function splitName(fullName: string): { FNAME: string; LNAME: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  return { FNAME: parts[0] ?? '', LNAME: parts.slice(1).join(' ') }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Mailchimp member notes are capped at 1,000 characters. */
export const MAILCHIMP_NOTE_LIMIT = 1000

export function buildMailchimpNote(inquiry: ContactInquiry, date = new Date()): string {
  const header = `Contact form (${date.toISOString().slice(0, 10)}) - ${inquiry.inquiryLabel}\nSubject: ${inquiry.subject}\n\n`
  const room = MAILCHIMP_NOTE_LIMIT - header.length
  const body =
    inquiry.message.length <= room
      ? inquiry.message
      : `${inquiry.message.slice(0, Math.max(0, room - 1))}…`
  return header + body
}
