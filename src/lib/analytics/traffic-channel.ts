/** Buckets for traffic sources chart (matches admin UI labels). */
export type TrafficChannel = 'Direct' | 'Social' | 'Search' | 'Referral' | 'Email'

export function classifyTrafficChannel(
  referrerDomain: string | null | undefined
): TrafficChannel {
  const d = (referrerDomain || '').toLowerCase().trim()
  if (!d) return 'Direct'

  const social = [
    'facebook',
    'instagram',
    'twitter',
    't.co',
    'linkedin',
    'pinterest',
    'tiktok',
    'youtube',
    'youtu.be',
    'reddit',
    'snapchat',
  ]
  if (social.some((s) => d.includes(s))) return 'Social'

  const search = [
    'google.',
    'bing.',
    'yahoo.',
    'duckduckgo',
    'baidu',
    'yandex',
    'ecosia',
    'startpage',
  ]
  if (search.some((s) => d.includes(s))) return 'Search'

  if (
    d.includes('mail.google') ||
    d.includes('outlook.live') ||
    d.includes('mail.yahoo') ||
    d.includes('mail.') ||
    d === 'e2ma.net'
  ) {
    return 'Email'
  }

  return 'Referral'
}
