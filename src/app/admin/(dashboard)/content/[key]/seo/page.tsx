'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '../../../../../../lib/supabase/client'
import { ArrowLeft, Save, Eye, Code, FileText, AlertCircle } from 'lucide-react'

interface SEOFormData {
  meta_title: string
  meta_description: string
  meta_keywords: string[]
  og_title: string
  og_description: string
  og_image: string
  og_type: string
  twitter_card: string
  twitter_title: string
  twitter_description: string
  twitter_image: string
  canonical_url: string
  robots: string
  schema_type: string
  h1_tag: string
  focus_keyword: string
  featured_image_url: string
  featured_image_alt: string
  featured_image_width: number | null
  featured_image_height: number | null
  schema_data: string
}

const defaultSchemaTemplate = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "",
  "description": "",
  "url": ""
}

const defaultFormData: SEOFormData = {
  meta_title: '',
  meta_description: '',
  meta_keywords: [],
  og_title: '',
  og_description: '',
  og_image: '',
  og_type: 'website',
  twitter_card: 'summary_large_image',
  twitter_title: '',
  twitter_description: '',
  twitter_image: '',
  canonical_url: '',
  robots: 'index, follow',
  schema_type: 'WebPage',
  h1_tag: '',
  focus_keyword: '',
  featured_image_url: '',
  featured_image_alt: '',
  featured_image_width: null,
  featured_image_height: null,
  schema_data: JSON.stringify(defaultSchemaTemplate, null, 2),
}

export default function SEOManagementPage() {
  const router = useRouter()
  const params = useParams()
  const pageId = params.key as string
  
  const [formData, setFormData] = useState<SEOFormData>(defaultFormData)
  const [keywordInput, setKeywordInput] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [showSchemaTemplates, setShowSchemaTemplates] = useState(false)

  useEffect(() => {
    fetchSEOData()
  }, [pageId])

  const fetchSEOData = async () => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('seo_metadata')
        .select('*')
        .eq('page_id', pageId)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching SEO data:', error)
        setMessage({ type: 'error', text: 'Failed to load SEO data' })
      } else if (data) {
        setFormData({
          ...defaultFormData,
          ...data,
          meta_keywords: data.meta_keywords || [],
          schema_data: data.schema_data 
            ? JSON.stringify(data.schema_data, null, 2) 
            : JSON.stringify(defaultSchemaTemplate, null, 2),
        })
      }
    } catch (error) {
      console.error('Error:', error)
      setMessage({ type: 'error', text: 'An unexpected error occurred' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setMessage(null)

    try {
      // Validate JSON schema data
      let parsedSchemaData = null
      if (formData.schema_data.trim()) {
        try {
          parsedSchemaData = JSON.parse(formData.schema_data)
          setJsonError(null)
        } catch (err) {
          setJsonError('Invalid JSON in Schema Data')
          setIsSaving(false)
          setMessage({ type: 'error', text: 'Invalid JSON in Schema Data. Please fix and try again.' })
          return
        }
      }

      const supabase = createClient()
      
      const { error } = await supabase
        .from('seo_metadata')
        .upsert({
          page_id: pageId,
          ...formData,
          schema_data: parsedSchemaData,
        })

      if (error) {
        console.error('Error saving SEO data:', error)
        setMessage({ type: 'error', text: 'Failed to save SEO data' })
      } else {
        setMessage({ type: 'success', text: 'SEO data saved successfully!' })
        setTimeout(() => setMessage(null), 3000)
      }
    } catch (error) {
      console.error('Error:', error)
      setMessage({ type: 'error', text: 'An unexpected error occurred' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleAddKeyword = () => {
    if (keywordInput.trim() && !formData.meta_keywords.includes(keywordInput.trim())) {
      setFormData(prev => ({
        ...prev,
        meta_keywords: [...prev.meta_keywords, keywordInput.trim()]
      }))
      setKeywordInput('')
    }
  }

  const handleRemoveKeyword = (keyword: string) => {
    setFormData(prev => ({
      ...prev,
      meta_keywords: prev.meta_keywords.filter(k => k !== keyword)
    }))
  }

  const handleSchemaDataChange = (value: string) => {
    setFormData(prev => ({ ...prev, schema_data: value }))
    
    // Real-time JSON validation
    if (value.trim()) {
      try {
        JSON.parse(value)
        setJsonError(null)
      } catch (err) {
        setJsonError('Invalid JSON format')
      }
    } else {
      setJsonError(null)
    }
  }

  const loadSchemaTemplate = (template: string) => {
    const baseUrl = 'https://kaderboly.art'
    const pageUrl = pageId === 'home' ? baseUrl : `${baseUrl}/${pageId}`
    
    const templates: { [key: string]: object } = {
      WebPage: {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": formData.meta_title || "Page Title",
        "description": formData.meta_description || "Page description",
        "url": pageUrl,
      },
      WebSite: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "Kader Boly Art",
        "url": baseUrl,
        "description": "Contemporary artist website",
        "potentialAction": {
          "@type": "SearchAction",
          "target": `${baseUrl}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string"
        }
      },
      Person: {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": "Kader Boly",
        "jobTitle": "Contemporary Artist",
        "description": formData.meta_description || "Artist bio",
        "url": pageUrl,
        "sameAs": [
          "https://www.instagram.com/kaderboly/",
          "https://www.facebook.com/kaderbolyartist"
        ]
      },
      CollectionPage: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": formData.meta_title || "Collection",
        "description": formData.meta_description || "Artwork collection",
        "url": pageUrl,
      },
      ContactPage: {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        "name": "Contact",
        "description": "Get in touch with Kader Boly Art",
        "url": pageUrl,
      },
      Organization: {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "Kader Boly Art",
        "url": baseUrl,
        "logo": `${baseUrl}/images/logo.png`,
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+1-505-303-8847",
          "contactType": "customer service",
          "email": "kader@kaderbolyart.com"
        },
        "sameAs": [
          "https://www.instagram.com/kaderboly/"
        ]
      }
    }

    const selectedTemplate = templates[template] || templates.WebPage
    setFormData(prev => ({ 
      ...prev, 
      schema_data: JSON.stringify(selectedTemplate, null, 2) 
    }))
    setJsonError(null)
    setShowSchemaTemplates(false)
  }

  const formatJSON = () => {
    try {
      const parsed = JSON.parse(formData.schema_data)
      setFormData(prev => ({ 
        ...prev, 
        schema_data: JSON.stringify(parsed, null, 2) 
      }))
      setJsonError(null)
    } catch (err) {
      setJsonError('Cannot format invalid JSON')
    }
  }

  const getPageUrl = () => {
    const baseUrl = 'https://kaderboly.art'
    if (pageId === 'home') return baseUrl
    return `${baseUrl}/${pageId}`
  }

  if (isLoading) {
    return (
      <div className="admin-content">
        <div className="admin-content-header">
          <h1 className="admin-content-title">Loading SEO Settings...</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-content">
      <div className="admin-content-header">
        <div className="admin-content-title-section">
          <h1 className="admin-content-title">
            SEO Management - {pageId}
          </h1>
          <p className="admin-content-subtitle">
            Optimize search engine visibility and social media sharing
          </p>
        </div>
        <div className="admin-content-actions">
          <Link
            href="/admin/content"
            className="admin-button secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Content
          </Link>
          <a
            href={getPageUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-button secondary"
          >
            <Eye className="w-4 h-4" />
            Preview Page
          </a>
        </div>
      </div>

      {message && (
        <div
          className={`admin-message ${message.type === 'success' ? 'success' : 'error'}`}
          style={{
            padding: '16px',
            marginBottom: '24px',
            borderRadius: '8px',
            backgroundColor: message.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: message.type === 'success' ? '#166534' : '#991b1b',
            border: `1px solid ${message.type === 'success' ? '#86efac' : '#fecaca'}`
          }}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-seo-form" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {/* Basic SEO Section */}
        <div className="admin-seo-section">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
            Basic SEO
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="meta_title" className="admin-form-label">
                Meta Title <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                id="meta_title"
                name="meta_title"
                value={formData.meta_title}
                onChange={handleInputChange}
                className="admin-form-input"
                required
                placeholder="Your page title (50-60 characters)"
                maxLength={60}
              />
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '4px' }}>
                {formData.meta_title.length}/60 characters
              </p>
            </div>

            <div>
              <label htmlFor="meta_description" className="admin-form-label">
                Meta Description <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                id="meta_description"
                name="meta_description"
                value={formData.meta_description}
                onChange={handleInputChange}
                className="admin-form-textarea text-black"
                required
                rows={3}
                placeholder="Brief description of the page (150-160 characters)"
                maxLength={160}
              />
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '4px' }}>
                {formData.meta_description.length}/160 characters
              </p>
            </div>

            <div>
              <label htmlFor="meta_keywords" className="admin-form-label">
                Meta Keywords
              </label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                  className="admin-form-input"
                  placeholder="Add keyword and press Enter"
                />
                <button
                  type="button"
                  onClick={handleAddKeyword}
                  className="admin-button secondary"
                >
                  Add
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {formData.meta_keywords.map(keyword => (
                  <span
                    key={keyword}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '4px 12px',
                      backgroundColor: '#e5e7eb',
                      borderRadius: '16px',
                      fontSize: '0.875rem',
                      color: '#000'
                    }}
                  >
                    {keyword}
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(keyword)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0',
                        color: '#6b7280'
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="h1_tag" className="admin-form-label">
                H1 Tag
              </label>
              <input
                type="text"
                id="h1_tag"
                name="h1_tag"
                value={formData.h1_tag}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Main heading for the page"
              />
            </div>

            <div>
              <label htmlFor="focus_keyword" className="admin-form-label">
                Focus Keyword
              </label>
              <input
                type="text"
                id="focus_keyword"
                name="focus_keyword"
                value={formData.focus_keyword}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Primary SEO keyword for this page"
              />
            </div>
          </div>
        </div>

        {/* OpenGraph / Social Media Section */}
        <div className="admin-seo-section">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
            Social Media (OpenGraph)
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="og_title" className="admin-form-label">
                OpenGraph Title
              </label>
              <input
                type="text"
                id="og_title"
                name="og_title"
                value={formData.og_title}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Leave blank to use meta title"
              />
            </div>

            <div>
              <label htmlFor="og_description" className="admin-form-label">
                OpenGraph Description
              </label>
              <textarea
                id="og_description"
                name="og_description"
                value={formData.og_description}
                onChange={handleInputChange}
                className="admin-form-textarea text-black"
                rows={2}
                placeholder="Leave blank to use meta description"
              />
            </div>

            <div>
              <label htmlFor="og_image" className="admin-form-label">
                OpenGraph Image URL
              </label>
              <input
                type="url"
                id="og_image"
                name="og_image"
                value={formData.og_image}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="https://example.com/image.jpg"
              />
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '4px' }}>
                Recommended: 1200x630px
              </p>
            </div>

            <div>
              <label htmlFor="og_type" className="admin-form-label">
                OpenGraph Type
              </label>
              <select
                id="og_type"
                name="og_type"
                value={formData.og_type}
                onChange={handleInputChange}
                className="admin-form-select"
              >
                <option value="website">Website</option>
                <option value="article">Article</option>
                <option value="profile">Profile</option>
              </select>
            </div>
          </div>
        </div>

        {/* Twitter Card Section */}
        <div className="admin-seo-section">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
            Twitter Card
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="twitter_card" className="admin-form-label">
                Twitter Card Type
              </label>
              <select
                id="twitter_card"
                name="twitter_card"
                value={formData.twitter_card}
                onChange={handleInputChange}
                className="admin-form-select"
              >
                <option value="summary_large_image">Summary Large Image</option>
                <option value="summary">Summary</option>
              </select>
            </div>

            <div>
              <label htmlFor="twitter_title" className="admin-form-label">
                Twitter Title
              </label>
              <input
                type="text"
                id="twitter_title"
                name="twitter_title"
                value={formData.twitter_title}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Leave blank to use OG title"
              />
            </div>

            <div>
              <label htmlFor="twitter_description" className="admin-form-label">
                Twitter Description
              </label>
              <textarea
                id="twitter_description"
                name="twitter_description"
                value={formData.twitter_description}
                onChange={handleInputChange}
                className="admin-form-textarea text-black"
                rows={2}
                placeholder="Leave blank to use OG description"
              />
            </div>

            <div>
              <label htmlFor="twitter_image" className="admin-form-label">
                Twitter Image URL
              </label>
              <input
                type="url"
                id="twitter_image"
                name="twitter_image"
                value={formData.twitter_image}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Leave blank to use OG image"
              />
            </div>
          </div>
        </div>

        {/* Technical SEO Section */}
        <div className="admin-seo-section">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
            Technical SEO
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="canonical_url" className="admin-form-label">
                Canonical URL
              </label>
              <input
                type="url"
                id="canonical_url"
                name="canonical_url"
                value={formData.canonical_url}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder={getPageUrl()}
              />
            </div>

            <div>
              <label htmlFor="robots" className="admin-form-label">
                Robots Meta Tag
              </label>
              <select
                id="robots"
                name="robots"
                value={formData.robots}
                onChange={handleInputChange}
                className="admin-form-select"
              >
                <option value="index, follow">Index, Follow (Default)</option>
                <option value="noindex, follow">No Index, Follow</option>
                <option value="index, nofollow">Index, No Follow</option>
                <option value="noindex, nofollow">No Index, No Follow</option>
              </select>
            </div>

            <div>
              <label htmlFor="schema_type" className="admin-form-label">
                Schema.org Type
              </label>
              <select
                id="schema_type"
                name="schema_type"
                value={formData.schema_type}
                onChange={handleInputChange}
                className="admin-form-select"
              >
                <option value="WebPage">WebPage</option>
                <option value="WebSite">WebSite</option>
                <option value="Person">Person</option>
                <option value="CollectionPage">CollectionPage</option>
                <option value="ContactPage">ContactPage</option>
                <option value="Event">Event</option>
                <option value="Organization">Organization</option>
              </select>
            </div>
          </div>
        </div>

        {/* Featured Image Section */}
        <div className="admin-seo-section">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
            Featured Image
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="featured_image_url" className="admin-form-label">
                Featured Image URL
              </label>
              <input
                type="url"
                id="featured_image_url"
                name="featured_image_url"
                value={formData.featured_image_url}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div>
              <label htmlFor="featured_image_alt" className="admin-form-label">
                Featured Image Alt Text
              </label>
              <input
                type="text"
                id="featured_image_alt"
                name="featured_image_alt"
                value={formData.featured_image_alt}
                onChange={handleInputChange}
                className="admin-form-input"
                placeholder="Descriptive alt text for accessibility"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label htmlFor="featured_image_width" className="admin-form-label">
                  Image Width (px)
                </label>
                <input
                  type="number"
                  id="featured_image_width"
                  name="featured_image_width"
                  value={formData.featured_image_width || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, featured_image_width: e.target.value ? parseInt(e.target.value) : null }))}
                  className="admin-form-input"
                  placeholder="1200"
                />
              </div>

              <div>
                <label htmlFor="featured_image_height" className="admin-form-label">
                  Image Height (px)
                </label>
                <input
                  type="number"
                  id="featured_image_height"
                  name="featured_image_height"
                  value={formData.featured_image_height || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, featured_image_height: e.target.value ? parseInt(e.target.value) : null }))}
                  className="admin-form-input"
                  placeholder="630"
                />
              </div>
            </div>
          </div>
        </div>

        {/* JSON-LD Schema Editor */}
        <div className="admin-seo-section" style={{ background: '#f9fafb', border: '2px solid #e5e7eb', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Code className="w-5 h-5" style={{ color: '#2563eb' }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: 0 }}>
                JSON-LD Structured Data
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowSchemaTemplates(!showSchemaTemplates)}
              className="admin-button secondary"
              style={{ fontSize: '0.875rem' }}
            >
              {showSchemaTemplates ? 'Hide Templates' : 'Load Template'}
            </button>
          </div>

          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '16px' }}>
            Add Schema.org structured data to help search engines understand your content better.
            <a 
              href="https://schema.org" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ color: '#2563eb', marginLeft: '8px' }}
            >
              Learn more →
            </a>
          </p>

          {showSchemaTemplates && (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
              gap: '12px', 
              marginBottom: '16px',
              padding: '16px',
              background: 'white',
              borderRadius: '6px',
              border: '1px solid #e5e7eb'
            }}>
              {['WebPage', 'WebSite', 'Person', 'CollectionPage', 'ContactPage', 'Organization'].map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => loadSchemaTemplate(type)}
                  className="admin-button secondary"
                  style={{ 
                    fontSize: '0.8125rem',
                    justifyContent: 'center',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label htmlFor="schema_data" className="admin-form-label" style={{ margin: 0 }}>
                Schema JSON Code
              </label>
              <button
                type="button"
                onClick={formatJSON}
                className="admin-button secondary"
                style={{ fontSize: '0.75rem', padding: '4px 8px' }}
              >
                Format JSON
              </button>
            </div>
            <textarea
              id="schema_data"
              name="schema_data"
              value={formData.schema_data}
              onChange={(e) => handleSchemaDataChange(e.target.value)}
              className="admin-form-textarea text-black"
              rows={15}
              placeholder='{"@context": "https://schema.org", "@type": "WebPage"}'
              style={{ 
                fontFamily: 'Monaco, Consolas, "Courier New", monospace',
                fontSize: '0.8125rem',
                lineHeight: '1.5',
                background: '#1e293b',
                color: '#e2e8f0',
                border: jsonError ? '2px solid #ef4444' : '1px solid #334155'
              }}
            />
            {jsonError && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px', 
                marginTop: '8px',
                padding: '12px',
                background: '#fee2e2',
                border: '1px solid #fecaca',
                borderRadius: '6px',
                color: '#991b1b',
                fontSize: '0.875rem'
              }}>
                <AlertCircle className="w-4 h-4" />
                {jsonError}
              </div>
            )}
          </div>

          <div style={{ 
            marginTop: '16px',
            padding: '12px',
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '6px',
            fontSize: '0.8125rem',
            color: '#1e40af'
          }}>
            <strong>💡 Tip:</strong> This JSON-LD data will be automatically injected into your page's &lt;head&gt; section for search engines to read.
          </div>
        </div>

        {/* Robots.txt Display */}
        <div className="admin-seo-section" style={{ background: '#fef3c7', border: '2px solid #fbbf24', borderRadius: '8px', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <FileText className="w-5 h-5" style={{ color: '#d97706' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: 0 }}>
              Robots.txt Configuration (Site-Wide)
            </h2>
          </div>

          <p style={{ fontSize: '0.875rem', color: '#78350f', marginBottom: '16px' }}>
            This is your site-wide robots.txt configuration. These rules apply to all pages.
            <strong style={{ marginLeft: '4px' }}>This is view-only</strong> - edit in <code style={{ background: '#fff', padding: '2px 6px', borderRadius: '4px' }}>src/app/robots.ts</code>
          </p>

          <pre style={{
            background: '#1e293b',
            color: '#e2e8f0',
            padding: '16px',
            borderRadius: '6px',
            fontSize: '0.8125rem',
            lineHeight: '1.6',
            overflow: 'auto',
            fontFamily: 'Monaco, Consolas, "Courier New", monospace'
          }}>
{`User-agent: *
Allow: /
Disallow: /private/
Disallow: /admin/
Disallow: /api/

Sitemap: https://www.kaderboly.art/sitemap.xml`}
          </pre>

          <div style={{ 
            marginTop: '16px',
            padding: '12px',
            background: '#fff',
            border: '1px solid #fbbf24',
            borderRadius: '6px',
            fontSize: '0.8125rem',
            color: '#78350f'
          }}>
            <strong>ℹ️ Note:</strong> The "Robots Meta Tag" setting above controls per-page crawling behavior, while robots.txt controls site-wide crawler access.
          </div>
        </div>

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
          <Link href="/admin/content" className="admin-button secondary">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="admin-button primary"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save SEO Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}

