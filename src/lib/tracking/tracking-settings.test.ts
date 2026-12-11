import { describe, expect, it } from 'vitest'
import { hasAnyTrackingSetting, parseTrackingSettings } from './tracking-settings'

describe('parseTrackingSettings', () => {
  it('maps each key to its field and trims whitespace', () => {
    expect(
      parseTrackingSettings([
        { setting_key: 'gtm_container_id', setting_value: ' GTM-ABC123 ' },
        { setting_key: 'facebook_pixel_id', setting_value: '692012345' },
        { setting_key: 'tracking_custom_html', setting_value: '<script>x</script>' },
        { setting_key: 'print_size_catalog', setting_value: '{}' },
      ])
    ).toEqual({
      gtmContainerId: 'GTM-ABC123',
      facebookPixelId: '692012345',
      customTrackingHtml: '<script>x</script>',
    })
  })

  it('returns empty strings when rows are missing or null', () => {
    const empty = { gtmContainerId: '', facebookPixelId: '', customTrackingHtml: '' }
    expect(parseTrackingSettings([])).toEqual(empty)
    expect(parseTrackingSettings(null)).toEqual(empty)
    expect(parseTrackingSettings([{ setting_key: 'gtm_container_id', setting_value: null }])).toEqual(empty)
  })
})

describe('hasAnyTrackingSetting', () => {
  it('is false only when every tracking field is empty', () => {
    expect(hasAnyTrackingSetting({ gtmContainerId: '', facebookPixelId: '', customTrackingHtml: '' })).toBe(false)
    expect(hasAnyTrackingSetting({ gtmContainerId: '', facebookPixelId: '1', customTrackingHtml: '' })).toBe(true)
  })
})
