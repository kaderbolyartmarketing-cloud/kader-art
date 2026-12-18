import { describe, expect, it } from 'vitest'
import { loadAnalytics } from './analytics-harness'

const addToCart = {
  product_id: 'dreamer',
  content_id: 'dreamer-canvas',
  product_name: 'Dreamer',
  product_price: 195,
  event_id: 'fb_addtocart_shared',
}

describe('tracking debug mode', () => {
  it('records nothing and stays quiet while off', () => {
    const a = loadAnalytics()
    a.track('add_to_cart', addToCart)
    expect(a.debug.enabled()).toBe(false)
    expect(a.debug.dump()).toEqual([])
    expect(a.sessionStorage.getItem('kb_debug_log')).toBeNull()
  })

  it('turns on from ?kb_debug=1 and remembers it', () => {
    const a = loadAnalytics({ search: '?kb_debug=1' })
    expect(a.debug.enabled()).toBe(true)
    expect(a.localStorage.getItem('kb_debug')).toBe('1')
  })

  it('turns off from ?kb_debug=0', () => {
    const a = loadAnalytics({ search: '?kb_debug=0', localStorage: { kb_debug: '1' } })
    expect(a.debug.enabled()).toBe(false)
  })

  it('logs each outbound call with its event id', () => {
    const a = loadAnalytics({ localStorage: { kb_debug: '1' } })
    a.track('add_to_cart', addToCart)

    const rows = a.debug.dump().filter((e) => e.channel !== 'first-party')
    expect(rows.map((e) => `${e.channel}:${e.name}`)).toEqual([
      'datalayer:add_to_cart',
      'ga4:add_to_cart',
      'meta-pixel:AddToCart',
    ])
    expect(rows.every((e) => e.sent)).toBe(true)
    expect(rows.find((e) => e.channel === 'meta-pixel')?.eventId).toBe('fb_addtocart_shared')
  })

  it('reports what reached GA4 and Meta, and what did not', () => {
    const a = loadAnalytics({ localStorage: { kb_debug: '1' } })
    a.track('add_to_cart', addToCart)
    const report = a.debug.report()
    const row = (name: string) => report.find((r) => r.conversion.startsWith(name))!

    expect(row('add_to_cart')).toMatchObject({
      ga4: 'sent x1',
      meta_pixel: 'sent x1 (1 unique id)',
      meta_event_id: 'fb_addtocart_shared',
    })
    expect(row('purchase')).toMatchObject({ ga4: '-', meta_pixel: '-' })
  })

  it('records why a call was skipped instead of failing silently', () => {
    const a = loadAnalytics({ localStorage: { kb_debug: '1' }, withGtag: false, withFbq: false })
    a.track('add_to_cart', addToCart)

    const skipped = a.debug.dump().filter((e) => !e.sent)
    expect(skipped.map((e) => `${e.channel}:${e.name}`).sort()).toEqual(['ga4:add_to_cart', 'meta-pixel:AddToCart'])
    expect(skipped.every((e) => e.note)).toBe(true)
  })

  it('records the missing consent that blocked an event', () => {
    const a = loadAnalytics({ localStorage: { kb_debug: '1' }, consent: false })
    a.track('product_view', { product_id: 'x' })

    const [entry] = a.debug.dump()
    expect(entry).toMatchObject({ channel: 'consent', name: 'product_view', sent: false, consent: false })
  })

  it('clear() starts a fresh log', () => {
    const a = loadAnalytics({ localStorage: { kb_debug: '1' } })
    a.track('add_to_cart', addToCart)
    expect(a.debug.dump().length).toBeGreaterThan(0)
    a.debug.clear()
    expect(a.debug.dump()).toEqual([])
  })

  it('does not change what is sent while on', () => {
    const off = loadAnalytics()
    const on = loadAnalytics({ localStorage: { kb_debug: '1' } })
    off.track('add_to_cart', addToCart)
    on.track('add_to_cart', addToCart)
    expect(on.fbqEvents()).toEqual(off.fbqEvents())
    expect(on.gtagEvents()).toEqual(off.gtagEvents())
    expect(on.dataLayer).toEqual(off.dataLayer)
  })
})
