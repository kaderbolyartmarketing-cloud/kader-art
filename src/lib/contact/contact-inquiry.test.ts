import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildMailchimpNote,
  escapeHtml,
  MAILCHIMP_NOTE_LIMIT,
  splitName,
  validateContactInquiry,
} from './contact-inquiry'
import { upsertContactMember } from '../mailchimp/client'
import { recordContactInquiry } from '../mailchimp/contact-inquiry'
import { buildContactEmailHtml } from '../resend/contact-email'

const valid = {
  name: 'Ada Lovelace King',
  email: ' Ada@Example.com ',
  inquiryType: 'sales',
  subject: 'Dreamer print',
  message: 'I would like to know more about the Dreamer print.',
}

describe('validateContactInquiry', () => {
  it('accepts a complete message and normalises it', () => {
    const result = validateContactInquiry(valid)
    expect(result).toMatchObject({
      ok: true,
      inquiry: { email: 'ada@example.com', inquiryType: 'sales', inquiryLabel: 'Art Sales', marketingOptIn: false },
    })
  })

  it('only treats a literal true as marketing opt-in', () => {
    const optedIn = validateContactInquiry({ ...valid, marketingOptIn: true })
    const stringy = validateContactInquiry({ ...valid, marketingOptIn: 'true' })
    expect(optedIn.ok && optedIn.inquiry.marketingOptIn).toBe(true)
    expect(stringy.ok && stringy.inquiry.marketingOptIn).toBe(false)
  })

  it('reports each missing or invalid field', () => {
    const result = validateContactInquiry({ name: '', email: 'nope', inquiryType: 'bogus', subject: '', message: 'short' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['email', 'inquiryType', 'message', 'name', 'subject'])
    }
  })

  it('rejects non-object bodies and oversized messages', () => {
    expect(validateContactInquiry(null).ok).toBe(false)
    expect(validateContactInquiry({ ...valid, message: 'x'.repeat(5001) }).ok).toBe(false)
  })
})

describe('helpers', () => {
  it('splits names into first and last', () => {
    expect(splitName('Ada Lovelace King')).toEqual({ FNAME: 'Ada', LNAME: 'Lovelace King' })
    expect(splitName('Cher')).toEqual({ FNAME: 'Cher', LNAME: '' })
  })

  it('keeps the Mailchimp note within the 1,000 character limit', () => {
    const parsed = validateContactInquiry({ ...valid, message: 'y'.repeat(4000) })
    if (!parsed.ok) throw new Error('expected valid')
    const note = buildMailchimpNote(parsed.inquiry, new Date('2026-12-11T12:00:00Z'))
    expect(note.length).toBeLessThanOrEqual(MAILCHIMP_NOTE_LIMIT)
    expect(note).toContain('2026-12-11')
    expect(note).toContain('Art Sales')
    expect(note.endsWith('…')).toBe(true)
  })

  it('escapes HTML in the notification email', () => {
    const parsed = validateContactInquiry({
      ...valid,
      name: '<img src=x onerror=alert(1)>',
      message: '<script>alert(1)</script> hello there',
    })
    if (!parsed.ok) throw new Error('expected valid')
    const html = buildContactEmailHtml(parsed.inquiry)
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;script&gt;')
    expect(escapeHtml(`"'&`)).toBe('&quot;&#39;&amp;')
  })
})

describe('Mailchimp contact sync', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubEnv('MAILCHIMP_API_KEY', 'key')
    vi.stubEnv('MAILCHIMP_SERVER_PREFIX', 'us1')
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const ok = () => Promise.resolve(new Response('{}', { status: 200 }))
  const bodyOf = (call: number) => JSON.parse((fetchMock.mock.calls[call][1] as { body: string }).body)

  it('stores a contact without consent as transactional and never sets status', async () => {
    fetchMock.mockImplementation(ok)
    await upsertContactMember('list1', { email: 'a@b.co', subscribe: false })
    const body = bodyOf(0)
    expect(body.status_if_new).toBe('transactional')
    expect('status' in body).toBe(false)
  })

  it('subscribes with consent', async () => {
    fetchMock.mockImplementation(ok)
    await upsertContactMember('list1', { email: 'a@b.co', subscribe: true })
    const body = bodyOf(0)
    expect(body.status_if_new).toBe('subscribed')
    expect(body.status).toBe('subscribed')
  })

  it('keeps the contact when re-subscribing is refused', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'was permanently deleted' }), { status: 400 }))
      .mockImplementation(ok)
    const result = await upsertContactMember('list1', { email: 'a@b.co', subscribe: true })
    expect(result.success).toBe(true)
    expect('status' in bodyOf(1)).toBe(false)
  })

  it('adds the contact, tags it by inquiry type and attaches the note', async () => {
    fetchMock.mockImplementation(ok)
    const parsed = validateContactInquiry(valid)
    if (!parsed.ok) throw new Error('expected valid')

    const result = await recordContactInquiry('list1', parsed.inquiry)

    expect(result).toEqual({ success: true })
    const urls = fetchMock.mock.calls.map((c) => String(c[0]))
    expect(urls[0]).toMatch(/\/lists\/list1\/members\/[a-f0-9]{32}$/)
    expect(urls[1]).toMatch(/\/members\/[a-f0-9]{32}\/tags$/)
    expect(urls[2]).toMatch(/\/members\/[a-f0-9]{32}\/notes$/)
    expect(bodyOf(1).tags).toEqual([
      { name: 'Contact Inquiry', status: 'active' },
      { name: 'Inquiry: Art Sales', status: 'active' },
    ])
    expect(bodyOf(2).note).toContain('I would like to know more')
  })

  it('stops when the contact cannot be added', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ detail: 'invalid' }), { status: 400 }))
    const parsed = validateContactInquiry(valid)
    if (!parsed.ok) throw new Error('expected valid')
    const result = await recordContactInquiry('list1', parsed.inquiry)
    expect(result.success).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
