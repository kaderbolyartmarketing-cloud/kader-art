import Link from 'next/link'
import { createClient } from '../../../../lib/supabase/server'

export default async function ContentPage() {
  const supabase = await createClient()
  
  const { data: contentBlocks, error } = await supabase
    .from('content_blocks')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('Error fetching content blocks:', error)
  }

  // Define default content blocks that should exist
  const defaultBlocks = [
    {
      key: 'hero_title',
      title: 'Hero Title',
      description: 'Main title displayed on the homepage'
    },
    {
      key: 'hero_subtitle',
      title: 'Hero Subtitle',
      description: 'Subtitle text displayed on the homepage'
    },
    {
      key: 'about_title',
      title: 'About Section Title',
      description: 'Title for the about section'
    },
    {
      key: 'about_content',
      title: 'About Content',
      description: 'Main content for the about section'
    },
    {
      key: 'contact_title',
      title: 'Contact Title',
      description: 'Title for the contact page'
    },
    {
      key: 'contact_description',
      title: 'Contact Description',
      description: 'Description text for the contact page'
    }
  ]

  return (
    <div className="admin-content">
      <div className="admin-content-header">
        <div className="admin-content-title-section">
          <h1 className="admin-content-title">Content Management</h1>
          <p className="admin-content-subtitle">
            Manage your site content and copy
          </p>
        </div>
        <Link
          href="/admin"
          className="admin-button secondary"
        >
          Back to Dashboard
        </Link>
      </div>

      <div className="admin-content-grid">
        {defaultBlocks.map((block) => {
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
  )
}
