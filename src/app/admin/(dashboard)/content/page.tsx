'use client'

import Link from 'next/link'
import { useState } from 'react'
import { createClient } from '../../../../lib/supabase/client'
import { Home, User, Palette, Mail, ArrowLeft } from 'lucide-react'

// Define pages and their content blocks
const pages = [
  {
    id: 'home',
    name: 'Home Page',
    slug: '/',
    icon: Home,
    description: 'Main landing page content',
    contentBlocks: [
      {
        key: 'hero_title',
        title: 'Hero Title',
        description: 'Main title displayed on the homepage'
      },
      {
        key: 'hero_subtitle',
        title: 'Hero Subtitle',
        description: 'Subtitle text displayed on the homepage'
      }
    ]
  },
  {
    id: 'artist',
    name: 'Artist Page',
    slug: '/artist',
    icon: User,
    description: 'Artist biography and story content',
    contentBlocks: [
      {
        key: 'artist_bio_title',
        title: 'Artist Bio Title',
        description: 'Title for the artist biography section'
      },
      {
        key: 'artist_bio_content',
        title: 'Artist Bio Content',
        description: 'Main biography content for the artist page'
      },
      {
        key: 'artist_philosophy_title',
        title: 'Philosophy Title',
        description: 'Title for the artistic philosophy section'
      },
      {
        key: 'artist_philosophy_content',
        title: 'Philosophy Content',
        description: 'Content describing the artist\'s philosophy'
      }
    ]
  },
  {
    id: 'artwork',
    name: 'Artwork Page',
    slug: '/artwork',
    icon: Palette,
    description: 'Artwork gallery and collection content',
    contentBlocks: [
      {
        key: 'artwork_page_title',
        title: 'Artwork Page Title',
        description: 'Main title for the artwork page'
      },
      {
        key: 'artwork_page_description',
        title: 'Artwork Page Description',
        description: 'Description text for the artwork page'
      },
      {
        key: 'paintings_description',
        title: 'Paintings Description',
        description: 'Description for the paintings category'
      },
      {
        key: 'prints_description',
        title: 'Prints Description',
        description: 'Description for the prints category'
      },
      {
        key: 'textiles_description',
        title: 'Textiles Description',
        description: 'Description for the textiles category'
      }
    ]
  },
  {
    id: 'contact',
    name: 'Contact Page',
    slug: '/contact',
    icon: Mail,
    description: 'Contact information and form content',
    contentBlocks: [
      {
        key: 'contact_title',
        title: 'Contact Title',
        description: 'Title for the contact page'
      },
      {
        key: 'contact_description',
        title: 'Contact Description',
        description: 'Description text for the contact page'
      },
      {
        key: 'contact_email',
        title: 'Contact Email',
        description: 'Email address for contact inquiries'
      },
      {
        key: 'contact_response_time',
        title: 'Response Time',
        description: 'Expected response time for inquiries'
      }
    ]
  }
]

interface ContentBlock {
  id: string
  key: string
  title: string
  content: string
  created_at: string
  updated_at: string
}

export default function ContentPage() {
  const [selectedPage, setSelectedPage] = useState<string | null>(null)
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([])

  const fetchContentBlocks = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('content_blocks')
        .select('*')
        .order('updated_at', { ascending: false })

      if (error) {
        console.error('Error fetching content blocks:', error)
      } else {
        setContentBlocks(data || [])
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handlePageSelect = (pageId: string) => {
    setSelectedPage(pageId)
    fetchContentBlocks()
  }

  const handleBackToPages = () => {
    setSelectedPage(null)
    setContentBlocks([])
  }

  const selectedPageData = pages.find(page => page.id === selectedPage)

  return (
    <div className="admin-content">
      <div className="admin-content-header">
        <div className="admin-content-title-section">
          <h1 className="admin-content-title">
            {selectedPage ? `Content Management - ${selectedPageData?.name}` : 'Content Management'}
          </h1>
          <p className="admin-content-subtitle">
            {selectedPage 
              ? `Manage content blocks for ${selectedPageData?.name.toLowerCase()}`
              : 'Select a page to manage its content blocks'
            }
          </p>
        </div>
        <div className="admin-content-actions">
          {selectedPage && (
            <button
              onClick={handleBackToPages}
              className="admin-button secondary"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Pages
            </button>
          )}
          <Link
            href="/admin"
            className="admin-button secondary"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      {!selectedPage ? (
        // Page Selection View
        <div className="admin-content-grid">
          {pages.map((page) => {
            const IconComponent = page.icon
            return (
              <div 
                key={page.id} 
                className="admin-content-card admin-page-card"
                onClick={() => handlePageSelect(page.id)}
              >
                <div className="admin-content-card-header">
                  <div className="admin-page-card-icon">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <h3 className="admin-content-card-title">
                    {page.name}
                  </h3>
                  <p className="admin-content-card-description">
                    {page.description}
                  </p>
                </div>
                <div className="admin-content-card-actions">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span style={{ color: '#6b7280' }}>
                      {page.contentBlocks.length} content blocks
                    </span>
                    <span className="admin-content-button primary">
                      Manage Content
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        // Content Blocks View
        <div className="admin-content-blocks">
          <div className="admin-content-grid">
            {selectedPageData?.contentBlocks.map((block) => {
              const existingBlock = contentBlocks?.find(cb => cb.key === block.key)
              
              return (
                <div key={block.key} className="admin-content-card">
                  <div className="admin-content-card-header">
                    <h3 className="admin-content-card-title">
                      {block.title}
                    </h3>
                    <p className="admin-content-card-description">
                      {block.description}
                    </p>
                  </div>
                  <div className="admin-content-card-actions">
                    {existingBlock ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <span style={{ color: '#16a34a', fontWeight: '500' }}>
                          ✓ Content exists
                        </span>
                        <Link
                          href={`/admin/content/${block.key}/edit`}
                          className="admin-content-button primary"
                        >
                          Edit
                        </Link>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <span style={{ color: '#6b7280' }}>
                          No content yet
                        </span>
                        <Link
                          href={`/admin/content/${block.key}/edit`}
                          className="admin-content-button primary"
                        >
                          Create
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="admin-import-instructions">
            <h4 className="admin-import-instructions-title">Content Management Tips</h4>
            <ul className="admin-import-instructions-list">
              <li>• Click &quot;Create&quot; or &quot;Edit&quot; to manage content for each section</li>
              <li>• Content supports rich text formatting</li>
              <li>• Changes are saved automatically</li>
              <li>• You can preview content before publishing</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
