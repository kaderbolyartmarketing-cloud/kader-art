import { createClient } from './server'

export interface SEOMetadata {
  id: string
  page_id: string
  meta_title: string
  meta_description: string
  meta_keywords: string[]
  og_title: string | null
  og_description: string | null
  og_image: string | null
  og_type: string
  twitter_card: string
  twitter_title: string | null
  twitter_description: string | null
  twitter_image: string | null
  canonical_url: string | null
  robots: string
  schema_type: string | null
  schema_data: Record<string, unknown>
  h1_tag: string | null
  focus_keyword: string | null
  featured_image_url: string | null
  featured_image_alt: string | null
  featured_image_width: number | null
  featured_image_height: number | null
  created_at: string
  updated_at: string
}

/**
 * Fetch SEO metadata for a specific page
 */
export async function getSEOMetadata(pageId: string): Promise<SEOMetadata | null> {
  try {
    const supabase = await createClient()
    
    const { data, error } = await supabase
      .from('seo_metadata')
      .select('*')
      .eq('page_id', pageId)
      .single()

    if (error) {
      console.error(`Error fetching SEO metadata for page "${pageId}":`, error)
      return null
    }

    return data as SEOMetadata
  } catch (error) {
    console.error(`Error creating Supabase client for SEO metadata "${pageId}":`, error)
    return null
  }
}

/**
 * Generate Next.js metadata object from SEO metadata
 */
export function generateMetadata(seo: SEOMetadata | null, baseUrl: string = 'https://kaderboly.art') {
  if (!seo) {
    return {
      title: 'Kader Boly Art',
      description: 'Contemporary artwork by Kader Boly',
    }
  }

  return {
    title: seo.meta_title,
    description: seo.meta_description,
    keywords: seo.meta_keywords,
    authors: [{ name: 'Kader Boly' }],
    creator: 'Kader Boly',
    publisher: 'Kader Boly Art',
    robots: seo.robots,
    alternates: {
      canonical: seo.canonical_url || undefined,
    },
    openGraph: {
      title: seo.og_title || seo.meta_title,
      description: seo.og_description || seo.meta_description,
      url: seo.canonical_url || baseUrl,
      siteName: 'Kader Boly Art',
      images: seo.og_image
        ? [
            {
              url: seo.og_image,
              width: seo.featured_image_width || 1200,
              height: seo.featured_image_height || 630,
              alt: seo.featured_image_alt || seo.meta_title,
            },
          ]
        : [],
      locale: 'en_US',
      type: seo.og_type as 'website' | 'article' | undefined,
    },
    twitter: {
      card: seo.twitter_card as 'summary_large_image' | 'summary' | undefined,
      title: seo.twitter_title || seo.meta_title,
      description: seo.twitter_description || seo.meta_description,
      images: seo.twitter_image ? [seo.twitter_image] : seo.og_image ? [seo.og_image] : [],
    },
  }
}

/**
 * Generate structured data (JSON-LD) based on schema type
 */
export function generateStructuredData(seo: SEOMetadata | null, baseUrl: string = 'https://kaderboly.art') {
  if (!seo || !seo.schema_type) {
    return null
  }

  // Base structured data
  const baseData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': seo.schema_type,
    ...seo.schema_data,
  }

  // Add common properties based on schema type
  switch (seo.schema_type) {
    case 'WebSite':
      return {
        ...baseData,
        name: 'Kader Boly Art',
        description: seo.meta_description,
        url: baseUrl,
        author: {
          '@type': 'Person',
          name: 'Kader Boly',
          url: `${baseUrl}/artist`,
        },
      }

    case 'WebPage':
      return {
        ...baseData,
        name: seo.meta_title,
        description: seo.meta_description,
        url: seo.canonical_url || baseUrl,
      }

    case 'Person':
      return {
        ...baseData,
        name: 'Kader Boly',
        jobTitle: 'Contemporary Artist',
        url: `${baseUrl}/artist`,
        description: seo.meta_description,
        image: seo.featured_image_url || seo.og_image,
        sameAs: [
          'https://www.instagram.com/kaderboly',
          // Add more social media profiles here
        ],
      }

    case 'CollectionPage':
      return {
        ...baseData,
        name: seo.meta_title,
        description: seo.meta_description,
        url: seo.canonical_url || baseUrl,
        author: {
          '@type': 'Person',
          name: 'Kader Boly',
        },
      }

    case 'ContactPage':
      return {
        ...baseData,
        name: seo.meta_title,
        description: seo.meta_description,
        url: seo.canonical_url || baseUrl,
      }

    case 'Event':
      return {
        ...baseData,
        name: seo.meta_title,
        description: seo.meta_description,
        url: seo.canonical_url || baseUrl,
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        organizer: {
          '@type': 'Person',
          name: 'Kader Boly',
          url: `${baseUrl}/artist`,
        },
      }

    default:
      return baseData
  }
}

/**
 * Generate BreadcrumbList structured data
 */
export function generateBreadcrumbData(pageId: string, pageName: string, baseUrl: string = 'https://kaderboly.art') {
  const items = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: baseUrl,
    },
  ]

  if (pageId !== 'home') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: pageName,
      item: `${baseUrl}/${pageId === 'home' ? '' : pageId}`,
    })
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  }
}

/**
 * Generate Organization structured data
 */
export function generateOrganizationData(baseUrl: string = 'https://kaderboly.art') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Kader Boly Art',
    url: baseUrl,
    logo: `${baseUrl}/images/logo.png`,
    description: 'Contemporary artwork by Kader Boly',
    founder: {
      '@type': 'Person',
      name: 'Kader Boly',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'kader@kaderbolyart.com',
      contactType: 'Customer Service',
    },
    sameAs: [
      'https://www.instagram.com/kaderboly',
      // Add more social media profiles
    ],
  }
}

