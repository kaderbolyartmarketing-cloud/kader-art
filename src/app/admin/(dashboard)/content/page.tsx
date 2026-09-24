'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '../../../../lib/supabase/client'
import { Home, User, Palette, Mail, ArrowLeft, ArrowRight, Save, Eye, Settings, ChevronDown, ChevronUp, RefreshCw, HelpCircle, FileText, LayoutGrid } from 'lucide-react'

// Define pages and their content blocks
const pages = [
  {
    id: 'home',
    name: 'Home Page',
    slug: '/',
    icon: Home,
    description: 'Main landing page content',
    hasSEO: true,
    contentBlocks: [
      {
        key: 'hero_title',
        title: 'Hero Title',
        description: 'Main title displayed on the homepage',
        placeholder: 'Enter your main headline...'
      },
      {
        key: 'hero_subtitle',
        title: 'Hero Subtitle',
        description: 'Subtitle text displayed on the homepage',
        placeholder: 'Enter supporting text...'
      }
    ]
  },
  {
    id: 'artist',
    name: 'Artist Page',
    slug: '/artist',
    icon: User,
    description: 'Artist biography and story content',
    hasSEO: true,
    contentBlocks: [
      {
        key: 'artist_bio_title',
        title: 'Artist Bio Title',
        description: 'Title for the artist biography section',
        placeholder: 'Enter artist name or bio title...'
      },
      {
        key: 'artist_bio_subtitle',
        title: 'Artist Bio Subtitle',
        description: 'Subtitle for the artist biography',
        placeholder: 'Enter subtitle...'
      },
      {
        key: 'artist_journey_title',
        title: 'Journey Section Title',
        description: 'Title for the journey section',
        placeholder: 'The Journey'
      },
      {
        key: 'artist_journey_subtitle',
        title: 'Journey Subtitle',
        description: 'Subtitle for the journey section',
        placeholder: 'From Ancient Petroglyphs to Modern Expression'
      },
      {
        key: 'artist_journey_content',
        title: 'Journey Content',
        description: 'Main content for the journey section',
        placeholder: 'Write about the artistic journey...',
        multiline: true
      },
      {
        key: 'artist_philosophy_title',
        title: 'Philosophy Title',
        description: 'Title for the artistic philosophy section',
        placeholder: 'Artistic Philosophy'
      },
      {
        key: 'artist_philosophy_subtitle',
        title: 'Philosophy Subtitle',
        description: 'Subtitle for philosophy section',
        placeholder: 'Where Ancient Wisdom Meets Modern Expression'
      },
      {
        key: 'artist_philosophy_content',
        title: 'Philosophy Content',
        description: 'Content describing the artist\'s philosophy',
        placeholder: 'Describe your artistic philosophy...',
        multiline: true
      },
      {
        key: 'artist_process_title',
        title: 'Process Title',
        description: 'Title for the creative process section',
        placeholder: 'The Creative Process'
      },
      {
        key: 'artist_process_subtitle',
        title: 'Process Subtitle',
        description: 'Subtitle for process section',
        placeholder: 'From Inspiration to Realization'
      },
      {
        key: 'artist_process_content',
        title: 'Process Content',
        description: 'Content about the creative process',
        placeholder: 'Describe your creative process...',
        multiline: true
      },
      {
        key: 'artist_exhibitions_section_title',
        title: 'Exhibitions Section Title',
        description: 'Heading displayed above the exhibition highlight cards',
        placeholder: 'Exhibition Highlights'
      },
      {
        key: 'artist_exhibition_1_year',
        title: 'Exhibition 1 — Year',
        description: 'Year for the first highlight (e.g. 2024)',
        placeholder: '2024'
      },
      {
        key: 'artist_exhibition_1_title',
        title: 'Exhibition 1 — Title',
        description: 'Title of the first exhibition',
        placeholder: 'Contemporary Expressions'
      },
      {
        key: 'artist_exhibition_1_venue',
        title: 'Exhibition 1 — Venue',
        description: 'Venue or location line for the first exhibition',
        placeholder: 'Modern Art Gallery, New York'
      },
      {
        key: 'artist_exhibition_1_description',
        title: 'Exhibition 1 — Description',
        description: 'Short description for the first exhibition',
        placeholder: 'Describe the first exhibition...',
        multiline: true
      },
      {
        key: 'artist_exhibition_2_year',
        title: 'Exhibition 2 — Year',
        description: 'Year for the second highlight',
        placeholder: '2023'
      },
      {
        key: 'artist_exhibition_2_title',
        title: 'Exhibition 2 — Title',
        description: 'Title of the second exhibition',
        placeholder: 'Ancient Echoes'
      },
      {
        key: 'artist_exhibition_2_venue',
        title: 'Exhibition 2 — Venue',
        description: 'Venue or location line for the second exhibition',
        placeholder: 'International Art Fair, London'
      },
      {
        key: 'artist_exhibition_2_description',
        title: 'Exhibition 2 — Description',
        description: 'Short description for the second exhibition',
        placeholder: 'Describe the second exhibition...',
        multiline: true
      }
    ]
  },
  {
    id: 'artwork',
    name: 'Artwork Page',
    slug: '/artwork',
    icon: Palette,
    description: 'Artwork gallery and collection content',
    hasSEO: true,
    contentBlocks: [
      {
        key: 'artwork_page_title',
        title: 'Artwork Page Title',
        description: 'Main title for the artwork page',
        placeholder: 'ARTWORK'
      },
      {
        key: 'artwork_page_description',
        title: 'Artwork Page Description',
        description: 'Description text for the artwork page',
        placeholder: 'Explore our collection...'
      },
      {
        key: 'paintings_description',
        title: 'Paintings Description',
        description: 'Description for the paintings category',
        placeholder: 'Unique hand-painted artworks'
      },
      {
        key: 'prints_description',
        title: 'Prints Description',
        description: 'Description for the prints category',
        placeholder: 'Canvas Prints'
      },
      {
        key: 'textiles_description',
        title: 'Textiles Description',
        description: 'Description for the textiles category',
        placeholder: 'Handcrafted textile artworks'
      }
    ]
  },
  {
    id: 'contact',
    name: 'Contact Page',
    slug: '/contact',
    icon: Mail,
    description: 'Contact information and form content',
    hasSEO: true,
    contentBlocks: [
      {
        key: 'contact_title',
        title: 'Contact Title',
        description: 'Title for the contact page',
        placeholder: 'Contact'
      },
      {
        key: 'contact_subtitle',
        title: 'Contact Subtitle',
        description: 'Subtitle for the contact page',
        placeholder: 'Get in touch with Kader'
      },
      {
        key: 'contact_description',
        title: 'Contact Description',
        description: 'Description text for the contact page',
        placeholder: 'We\'d love to hear from you...',
        multiline: true
      }
    ]
  },
  {
    id: 'studio-tour',
    name: 'Studio Tour Page',
    slug: '/studio-tour',
    icon: Home,
    description: 'Studio tour booking and information',
    hasSEO: true,
    contentBlocks: [
      {
        key: 'studio_tour_hero_title',
        title: 'Hero Title',
        description: 'Main title in the Studio Tour hero section',
        placeholder: 'Studio Tour'
      },
      {
        key: 'studio_tour_hero_subtitle',
        title: 'Hero Subtitle',
        description: 'Subtitle under the hero title',
        placeholder: 'Experience the creative process firsthand'
      },
      {
        key: 'studio_tour_hero_description',
        title: 'Hero Description',
        description: 'Long-form introductory text in the hero',
        placeholder: 'Join Kader in his studio...',
        multiline: true
      },
      {
        key: 'studio_tour_highlights_title',
        title: 'Highlights Section Title',
        description: 'Title above the "What to Expect" cards',
        placeholder: 'What to Expect'
      },
      {
        key: 'studio_tour_highlight_1_title',
        title: 'Highlight 1 Title',
        description: 'Title for highlight card 1',
        placeholder: 'Works in Progress'
      },
      {
        key: 'studio_tour_highlight_1_description',
        title: 'Highlight 1 Description',
        description: 'Description for highlight card 1',
        placeholder: 'See current projects...',
        multiline: true
      },
      {
        key: 'studio_tour_highlight_2_title',
        title: 'Highlight 2 Title',
        description: 'Title for highlight card 2',
        placeholder: 'Personal Q&A'
      },
      {
        key: 'studio_tour_highlight_2_description',
        title: 'Highlight 2 Description',
        description: 'Description for highlight card 2',
        placeholder: 'Ask questions about the creative process...',
        multiline: true
      },
      {
        key: 'studio_tour_highlight_3_title',
        title: 'Highlight 3 Title',
        description: 'Title for highlight card 3',
        placeholder: 'Exclusive Preview'
      },
      {
        key: 'studio_tour_highlight_3_description',
        title: 'Highlight 3 Description',
        description: 'Description for highlight card 3',
        placeholder: 'See my full inventory of artwork...',
        multiline: true
      },
      {
        key: 'studio_tour_highlight_4_title',
        title: 'Highlight 4 Title',
        description: 'Title for highlight card 4',
        placeholder: 'Technique Demonstration'
      },
      {
        key: 'studio_tour_highlight_4_description',
        title: 'Highlight 4 Description',
        description: 'Description for highlight card 4',
        placeholder: 'Watch Kader demonstrate specific techniques...',
        multiline: true
      },
      {
        key: 'studio_tour_booking_title',
        title: 'Booking Section Title',
        description: 'Title for the booking form section',
        placeholder: 'Schedule Your Visit'
      },
      {
        key: 'studio_tour_booking_description',
        title: 'Booking Section Description',
        description: 'Intro text above the booking form',
        placeholder: 'Select your preferred date and time...',
        multiline: true
      },
      {
        key: 'studio_tour_success_title',
        title: 'Success Title',
        description: 'Title shown after booking form submission',
        placeholder: 'Tour Scheduled Successfully!'
      },
      {
        key: 'studio_tour_success_message',
        title: 'Success Message',
        description: 'Primary success message after submission',
        placeholder: 'Thank you for scheduling your studio tour...',
        multiline: true
      },
      {
        key: 'studio_tour_success_note',
        title: 'Success Note',
        description: 'Secondary success note shown under the message',
        placeholder: 'Please check your email...',
        multiline: true
      },
      {
        key: 'studio_tour_gallery_title',
        title: 'Gallery Section Title',
        description: 'Heading above studio image previews',
        placeholder: 'Studio Preview'
      }
    ]
  },
  {
    id: 'privacy-policy',
    name: 'Privacy Policy',
    slug: '/privacy-policy',
    icon: Mail,
    description: 'Privacy policy page',
    hasSEO: true,
    contentBlocks: []
  },
  {
    id: 'terms-of-service',
    name: 'Terms of Service',
    slug: '/terms-of-service',
    icon: Mail,
    description: 'Terms and conditions page',
    hasSEO: true,
    contentBlocks: []
  },
  {
    id: 'faq',
    name: 'FAQ Page',
    slug: '/faq',
    icon: HelpCircle,
    description: 'Frequently asked questions',
    hasSEO: true,
    // Questions and answers live in their own editor, not in content blocks.
    manageHref: '/admin/content/faq',
    manageLabel: 'Manage questions',
    contentBlocks: [
      {
        key: 'faq_title',
        title: 'FAQ Title',
        description: 'Main title at the top of the FAQ page',
        placeholder: 'FREQUENTLY ASKED QUESTIONS'
      },
      {
        key: 'faq_subtitle',
        title: 'FAQ Subtitle',
        description: 'Supporting line beneath the FAQ title',
        placeholder: 'Answers about artwork, prints, shipping, and returns',
        multiline: true
      },
      {
        key: 'faq_contact_prompt',
        title: 'FAQ Contact Prompt',
        description: 'Message shown above the contact link at the bottom of the page',
        placeholder: 'Still have a question? Our team is happy to help.',
        multiline: true
      }
    ]
  }
]

interface ContentBlock {
  id: string
  key: string
  title: string
  content: string
  page_id: string
  created_at: string
  updated_at: string
}

interface ContentData {
  [key: string]: string
}

export default function ContentPage() {
  const [selectedPage, setSelectedPage] = useState<string | null>(null)
  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([])
  const [contentData, setContentData] = useState<ContentData>({})
  const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(new Set())
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', text: string} | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [iframeKey, setIframeKey] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const iframeRefs = useRef<{[key: string]: HTMLIFrameElement | null}>({})
  const [highlightEnabled, setHighlightEnabled] = useState(true)

  useEffect(() => {
    if (selectedPage) {
      fetchContentBlocks()
    }
  }, [selectedPage])

  const fetchContentBlocks = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('content_blocks')
        .select('*')
        .eq('page_id', selectedPage)
        .order('updated_at', { ascending: false })

      if (error) {
        console.error('Error fetching content blocks:', error)
      } else {
        setContentBlocks(data || [])
        
        // Initialize content data
        const initialData: ContentData = {}
        data?.forEach(block => {
          initialData[block.key] = block.content
        })
        setContentData(initialData)
        
        // Expand first block by default
        if (data && data.length > 0) {
          setExpandedBlocks(new Set([data[0].key]))
        }
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handleContentChange = (key: string, value: string) => {
    setContentData(prev => ({
      ...prev,
      [key]: value
    }))
    setHasChanges(true)
  }

  const handleSaveAll = async () => {
    setIsSaving(true)
    setSaveMessage(null)

    try {
      const supabase = createClient()
      
      // Update all changed content blocks
      const updates = Object.entries(contentData).map(([key, content]) => {
        return supabase
          .from('content_blocks')
          .upsert({
            key,
            page_id: selectedPage,
            title: pages.find(p => p.id === selectedPage)?.contentBlocks.find(b => b.key === key)?.title || key,
            content,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'key'
          })
      })

      await Promise.all(updates)
      
      setSaveMessage({ type: 'success', text: 'All content saved successfully!' })
      setHasChanges(false)
      await fetchContentBlocks()
      
      // Auto-refresh preview after save
      setTimeout(() => {
        refreshPreview()
        setSaveMessage(null)
      }, 1000)
    } catch (error) {
      console.error('Error:', error)
      setSaveMessage({ type: 'error', text: 'Failed to save content' })
    } finally {
      setIsSaving(false)
    }
  }

  const refreshPreview = () => {
    setIsRefreshing(true)
    // Force reload all iframes
    setIframeKey(prev => prev + 1)
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const handleIframeLoad = (blockKey: string, content: string) => {
    if (!highlightEnabled || !content) return
    
    const iframe = iframeRefs.current[blockKey]
    if (!iframe || !iframe.contentWindow) return

    try {
      const iframeDoc = iframe.contentDocument || iframe.contentWindow.document
      
      // Inject highlighting script - AFTER React hydration is complete
      const script = iframeDoc.createElement('script')
      script.textContent = `
        (function() {
          // Wait for React hydration to complete
          // This prevents hydration mismatch errors
          setTimeout(function() {
            // Remove any existing highlights
            document.querySelectorAll('.cms-content-highlight').forEach(function(el) {
              el.classList.remove('cms-content-highlight');
            });
            document.querySelectorAll('.cms-highlight-overlay').forEach(function(el) {
              el.remove();
            });
            
            // Function to normalize text for comparison
            function normalizeText(text) {
              return text.replace(/\\s+/g, ' ').trim().toLowerCase();
            }
            
            // Search text to find
            var searchText = ${JSON.stringify(content.substring(0, 100))};
            var normalizedSearch = normalizeText(searchText);
            
            // Find all text nodes
            function findTextNodes(node, results) {
              results = results || [];
              if (node.nodeType === Node.TEXT_NODE) {
                if (node.textContent && node.textContent.trim().length > 0) {
                  results.push(node);
                }
              } else {
                for (var i = 0; i < node.childNodes.length; i++) {
                  findTextNodes(node.childNodes[i], results);
                }
              }
              return results;
            }
            
            var textNodes = findTextNodes(document.body);
            var foundElement = null;
            
            // Search for matching text
            for (var i = 0; i < textNodes.length; i++) {
              var node = textNodes[i];
              var normalizedText = normalizeText(node.textContent || '');
              if (normalizedText.includes(normalizedSearch) || normalizedSearch.includes(normalizedText.substring(0, 50))) {
                foundElement = node.parentElement;
                break;
              }
            }
            
            if (foundElement) {
              // Get element position
              var rect = foundElement.getBoundingClientRect();
              var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
              var scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
              
              // Create overlay instead of modifying the element directly
              var overlay = document.createElement('div');
              overlay.className = 'cms-highlight-overlay';
              overlay.style.cssText = 'position: absolute; top: ' + (rect.top + scrollTop) + 'px; left: ' + (rect.left + scrollLeft) + 'px; width: ' + rect.width + 'px; height: ' + rect.height + 'px; pointer-events: none; z-index: 9999;';
              
              // Create highlight box
              var highlightBox = document.createElement('div');
              highlightBox.className = 'cms-highlight-box';
              overlay.appendChild(highlightBox);
              
              // Create label
              var label = document.createElement('div');
              label.className = 'cms-highlight-label';
              label.innerHTML = '📍 Editing this content';
              overlay.appendChild(label);
              
              document.body.appendChild(overlay);
              
              // Scroll into view
              setTimeout(function() {
                foundElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 100);
              
              // Update overlay position on scroll
              var updatePosition = function() {
                var newRect = foundElement.getBoundingClientRect();
                var newScrollTop = window.pageYOffset || document.documentElement.scrollTop;
                var newScrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
                overlay.style.top = (newRect.top + newScrollTop) + 'px';
                overlay.style.left = (newRect.left + newScrollLeft) + 'px';
                overlay.style.width = newRect.width + 'px';
                overlay.style.height = newRect.height + 'px';
              };
              
              window.addEventListener('scroll', updatePosition);
              window.addEventListener('resize', updatePosition);
            }
            
            // Add styles if not already present
            if (!document.getElementById('cms-highlight-styles')) {
              var style = document.createElement('style');
              style.id = 'cms-highlight-styles';
              style.textContent = \`
                .cms-highlight-overlay {
                  position: absolute;
                  pointer-events: none;
                  z-index: 9999;
                }
                
                .cms-highlight-box {
                  position: absolute;
                  top: 0;
                  left: 0;
                  right: 0;
                  bottom: 0;
                  outline: 3px solid #3b82f6;
                  outline-offset: 4px;
                  background: rgba(59, 130, 246, 0.05);
                  border-radius: 4px;
                  animation: cms-pulse 2s ease-in-out infinite;
                }
                
                @keyframes cms-pulse {
                  0%, 100% {
                    outline-color: #3b82f6;
                    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
                  }
                  50% {
                    outline-color: #60a5fa;
                    box-shadow: 0 0 0 8px rgba(59, 130, 246, 0);
                  }
                }
                
                .cms-highlight-label {
                  position: absolute;
                  top: -32px;
                  left: 0;
                  padding: 6px 12px;
                  background: #3b82f6;
                  color: white;
                  font-size: 12px;
                  font-weight: 600;
                  border-radius: 6px;
                  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
                  white-space: nowrap;
                  pointer-events: none;
                  animation: cms-bounce 0.5s ease-out;
                }
                
                @keyframes cms-bounce {
                  0% {
                    transform: translateY(10px);
                    opacity: 0;
                  }
                  100% {
                    transform: translateY(0);
                    opacity: 1;
                  }
                }
              \`;
              document.head.appendChild(style);
            }
          }, 2000); // Wait 2 seconds for React hydration to complete
        })();
      `
      
      iframeDoc.body.appendChild(script)
    } catch (error) {
      console.error('Error highlighting content:', error)
    }
  }

  const handlePageSelect = (pageId: string) => {
    if (hasChanges) {
      const confirm = window.confirm('You have unsaved changes. Are you sure you want to leave?')
      if (!confirm) return
    }
    setSelectedPage(pageId)
    setHasChanges(false)
  }

  const handleBackToPages = () => {
    if (hasChanges) {
      const confirm = window.confirm('You have unsaved changes. Are you sure you want to leave?')
      if (!confirm) return
    }
    setSelectedPage(null)
    setContentData({})
    setHasChanges(false)
  }

  const toggleBlockExpand = (key: string) => {
    setExpandedBlocks(prev => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const selectedPageData = pages.find(page => page.id === selectedPage)

  const getPreviewUrl = () => {
    if (!selectedPageData) return '/'
    return selectedPageData.slug === '/' ? '/' : selectedPageData.slug
  }

  if (!selectedPage) {
    return (
      <div className="admin-content admin-dash">
        <div className="admin-content-header admin-dash-header">
          <div className="admin-content-title-section admin-dash-heading">
            <span className="admin-dash-eyebrow">Website / Content</span>
            <h1 className="admin-content-title">Content Management</h1>
            <p className="admin-content-subtitle">
              Update storefront copy, page metadata, and customer-facing information.
            </p>
          </div>
          <div className="admin-content-summary">
            <LayoutGrid aria-hidden />
            <span><strong>{pages.length}</strong> managed pages</span>
          </div>
        </div>

        <div className="admin-content-grid">
          {pages.map((page) => {
            const IconComponent = page.icon
            return (
              <article
                key={page.id} 
                className="admin-content-card admin-page-card"
              >
                <div className="admin-content-card-header">
                  <div className="admin-page-card-icon">
                    <IconComponent aria-hidden />
                  </div>
                  <div className="admin-content-card-copy">
                    <span className="admin-content-card-path">{page.slug}</span>
                    <h2 className="admin-content-card-title">{page.name}</h2>
                    <p className="admin-content-card-description">{page.description}</p>
                  </div>
                </div>
                <div className="admin-content-card-meta">
                  <FileText aria-hidden />
                  <span>{page.contentBlocks.length} content {page.contentBlocks.length === 1 ? 'block' : 'blocks'}</span>
                </div>
                <div className="admin-content-card-actions">
                    <button type="button" className="admin-content-button primary" onClick={() => handlePageSelect(page.id)}>
                      Edit content <ArrowRight aria-hidden />
                    </button>
                    {'manageHref' in page && page.manageHref && (
                      <Link
                        href={page.manageHref}
                        className="admin-content-button secondary"
                      >
                        {page.manageLabel}
                      </Link>
                    )}
                    {page.hasSEO && (
                      <Link
                        href={`/admin/content/${page.id}/seo`}
                        className="admin-content-button secondary"
                      >
                        <Settings aria-hidden /> SEO
                      </Link>
                    )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="content-editor-page admin-content-editor-v2">
      {/* Header */}
      <div className="content-editor-header">
        <div className="content-editor-header-left">
          <button onClick={handleBackToPages} className="content-back-button">
            <ArrowLeft className="w-4 h-4" />
            All pages
          </button>
          <div className="content-editor-title-group">
            <div>
              <span className="admin-dash-eyebrow">Content editor</span>
              <h1 className="content-editor-title">{selectedPageData?.name}</h1>
            </div>
            <span className="content-editor-badge">
              {selectedPageData?.contentBlocks.length} blocks
            </span>
          </div>
        </div>
        
        <div className="content-editor-header-right">
          {hasChanges && (
            <span className="content-changes-indicator">
              ● Unsaved changes
            </span>
          )}
          
          {saveMessage && (
            <div className={`content-save-message ${saveMessage.type}`}>
              {saveMessage.text}
            </div>
          )}

          <a
            href={getPreviewUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="content-button secondary"
          >
            <Eye className="w-4 h-4" />
            Preview Page
          </a>

          <Link
            href={`/admin/content/${selectedPage}/seo`}
            className="content-button secondary text-black"
          >
            <Settings className="w-4 h-4 text-black" />
            SEO Settings
          </Link>

          <button
            onClick={handleSaveAll}
            disabled={isSaving || !hasChanges}
            className="content-button primary"
            title="Save all changes and refresh preview"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save All & Refresh'}
          </button>
        </div>
      </div>

      {/* Content Blocks */}
      <div className="content-editor-main">
        <div className="content-editor-container">
          {selectedPageData?.contentBlocks.length === 0 ? (
            <div className="content-empty-state">
              <p>No content blocks available for this page.</p>
              <p className="content-empty-help">
                Content blocks need to be defined in the system first.
              </p>
            </div>
          ) : (
            <div className="content-blocks-list">
              {selectedPageData?.contentBlocks.map((block) => {
                const isExpanded = expandedBlocks.has(block.key)
                const currentContent = contentData[block.key] || ''
                const existingBlock = contentBlocks.find(cb => cb.key === block.key)

                return (
                  <div key={block.key} className="content-block-item">
                    {/* Block Header */}
                    <div
                      className="content-block-header"
                      onClick={() => toggleBlockExpand(block.key)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          toggleBlockExpand(block.key)
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                    >
                      <div className="content-block-header-left">
                        <span className="content-block-toggle" aria-hidden>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </span>
                        <div className="content-block-info">
                          <h3 className="content-block-title">
                            {block.title}
                          </h3>
                          <p className="content-block-description">
                            {block.description}
                          </p>
                        </div>
                      </div>
                      <div className="content-block-header-right">
                        <span className="content-block-key">
                          {block.key}
                        </span>
                        {existingBlock && (
                          <span className="content-block-status">
                            ✓ Has content
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Block Content */}
                    {isExpanded && (
                      <div className="content-block-body">
                        <div className="content-block-editor-section">
                          <label className="content-block-label">
                            Content Editor
                          </label>
                          {block.multiline ? (
                            <textarea
                              value={currentContent}
                              onChange={(e) => handleContentChange(block.key, e.target.value)}
                              className="content-block-textarea text-black"
                              placeholder={block.placeholder}
                              rows={8}
                            />
                          ) : (
                            <input
                              type="text"
                              value={currentContent}
                              onChange={(e) => handleContentChange(block.key, e.target.value)}
                              className="content-block-input text-black"
                              placeholder={block.placeholder}
                            />
                          )}
                          <div className="content-block-meta">
                            <span className="content-meta-item">
                              {currentContent.length} characters
                            </span>
                            {block.multiline && (
                              <span className="content-meta-item">
                                {currentContent.split(/\s+/).filter(w => w).length} words
                              </span>
                            )}
                            {existingBlock && (
                              <span className="content-meta-item">
                                Last updated: {new Date(existingBlock.updated_at).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Live Website Preview */}
                        <div className="content-block-preview-section">
                          <div className="preview-section-header">
                            <label className="content-block-label">
                              <Eye className="w-4 h-4" />
                              Live Website Preview
                            </label>
                            <div className="preview-controls">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setHighlightEnabled(!highlightEnabled)
                                  refreshPreview()
                                }}
                                className={`preview-toggle-btn ${highlightEnabled ? 'active' : ''}`}
                                title={highlightEnabled ? 'Disable content highlighting' : 'Enable content highlighting'}
                              >
                                📍 {highlightEnabled ? 'Highlight On' : 'Highlight Off'}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  refreshPreview()
                                }}
                                className="preview-refresh-btn"
                                disabled={isRefreshing}
                                title="Refresh preview to see saved changes"
                              >
                                <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'spinning' : ''}`} />
                                {isRefreshing ? 'Refreshing...' : 'Refresh'}
                              </button>
                            </div>
                          </div>
                          
                          <div className="content-block-preview">
                            <div className="content-preview-indicator">
                              <span className="preview-badge">{block.title}</span>
                              <span className="preview-text">
                                Live preview • Save to see changes
                              </span>
                            </div>
                            
                            {/* Website Mockup Frame with REAL IFRAME */}
                            <div className="preview-browser-frame">
                              <div className="preview-browser-bar">
                                <div className="preview-browser-dots">
                                  <span className="dot-red"></span>
                                  <span className="dot-yellow"></span>
                                  <span className="dot-green"></span>
                                </div>
                                <div className="preview-browser-url">
                                  <span className="url-icon">🔒</span>
                                  {typeof window !== 'undefined' && window.location.origin}
                                  {selectedPageData?.slug}
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    window.open(getPreviewUrl(), '_blank')
                                  }}
                                  className="preview-open-btn"
                                  title="Open in new tab"
                                >
                                  <Eye className="w-3 h-3" />
                                </button>
                              </div>
                              
                              {/* REAL IFRAME - Shows actual live website */}
                              <div className="preview-iframe-container">
                                <iframe
                                  key={`${block.key}-${iframeKey}`}
                                  ref={(el) => {
                                    iframeRefs.current[block.key] = el
                                  }}
                                  src={getPreviewUrl()}
                                  className="preview-iframe"
                                  title={`Preview of ${block.title}`}
                                  sandbox="allow-same-origin allow-scripts allow-forms"
                                  onLoad={() => handleIframeLoad(block.key, currentContent)}
                                />
                                
                                {/* Loading overlay */}
                                {isRefreshing && (
                                  <div className="preview-loading-overlay">
                                    <div className="preview-loading-spinner">
                                      <RefreshCw className="w-6 h-6 spinning" />
                                      <span>Refreshing preview...</span>
                                    </div>
                                  </div>
                                )}
                                
                                {/* Helpful instructions */}
                                {highlightEnabled && (
                                  <div className="preview-instructions">
                                    <span className="preview-instruction-icon">📍</span>
                                    <span className="preview-instruction-text">
                                      This content is highlighted with a blue outline on the page below
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .content-editor-page {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          background: #f8f9fa;
        }

        .content-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          background: white;
          border-bottom: 1px solid #e5e7eb;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .content-editor-header-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .content-back-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: transparent;
          border: none;
          color: #6b7280;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .content-back-button:hover {
          background: #f3f4f6;
          color: #111827;
        }

        .content-editor-title-group {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .content-editor-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
          margin: 0;
        }

        .content-editor-badge {
          padding: 4px 12px;
          background: #dbeafe;
          color: #1e40af;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .content-editor-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .content-changes-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: #fef3c7;
          color: #92400e;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .content-save-message {
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .content-save-message.success {
          background: #dcfce7;
          color: #166534;
        }

        .content-save-message.error {
          background: #fee2e2;
          color: #991b1b;
        }

        .content-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          text-decoration: none;
        }

        .content-button.primary {
          background: #2563eb;
          color: white;
        }

        .content-button.primary:hover:not(:disabled) {
          background: #1d4ed8;
        }

        .content-button.primary:disabled {
          background: #93c5fd;
          cursor: not-allowed;
        }

        .content-button.secondary {
          background: #f3f4f6;
          color: #374151;
        }

        .content-button.secondary:hover {
          background: #e5e7eb;
        }

        .content-editor-main {
          flex: 1;
          padding: 24px;
        }

        .content-editor-container {
          max-width: 1400px;
          margin: 0 auto;
        }

        .content-empty-state {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border-radius: 12px;
          color: #6b7280;
        }

        .content-empty-help {
          margin-top: 8px;
          font-size: 0.875rem;
        }

        .content-blocks-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .content-block-item {
          background: white;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          overflow: hidden;
          transition: all 0.2s;
        }

        .content-block-item:hover {
          border-color: #d1d5db;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
        }

        .content-block-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          cursor: pointer;
          background: #fafafa;
          border-bottom: 1px solid #e5e7eb;
          transition: background 0.2s;
        }

        .content-block-header:hover {
          background: #f3f4f6;
        }

        .content-block-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }

        .content-block-toggle {
          background: none;
          border: none;
          padding: 4px;
          color: #6b7280;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .content-block-info {
          flex: 1;
        }

        .content-block-title {
          font-size: 1rem;
          font-weight: 600;
          color: #111827;
          margin: 0 0 4px 0;
        }

        .content-block-description {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
        }

        .content-block-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .content-block-key {
          padding: 4px 10px;
          background: #e5e7eb;
          color: #374151;
          border-radius: 6px;
          font-size: 0.75rem;
          font-family: monospace;
        }

        .content-block-status {
          padding: 4px 10px;
          background: #dcfce7;
          color: #166534;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .content-block-body {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0;
          border-top: 1px solid #e5e7eb;
        }

        .content-block-editor-section {
          padding: 24px;
          border-right: 1px solid #e5e7eb;
        }

        .content-block-preview-section {
          padding: 24px;
          background: #f9fafb;
        }

        .preview-section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .content-block-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin: 0;
        }

        .preview-controls {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .preview-toggle-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.2s;
        }

        .preview-toggle-btn:hover {
          background: #f3f4f6;
          border-color: #3b82f6;
        }

        .preview-toggle-btn.active {
          background: #eff6ff;
          border-color: #3b82f6;
          color: #3b82f6;
          font-weight: 600;
        }

        .preview-refresh-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 500;
          color: #374151;
          cursor: pointer;
          transition: all 0.2s;
        }

        .preview-refresh-btn:hover:not(:disabled) {
          background: #f3f4f6;
          border-color: #2563eb;
          color: #2563eb;
        }

        .preview-refresh-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .spinning {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .content-block-input,
        .content-block-textarea {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 0.9375rem;
          line-height: 1.6;
          transition: all 0.2s;
        }

        .content-block-input:focus,
        .content-block-textarea:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .content-block-textarea {
          font-family: inherit;
          resize: vertical;
          min-height: 120px;
        }

        .content-block-meta {
          display: flex;
          gap: 16px;
          margin-top: 8px;
          font-size: 0.75rem;
          color: #6b7280;
        }

        .content-block-preview {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background: white;
          overflow: hidden;
        }

        .content-preview-indicator {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          background: #eff6ff;
          border-bottom: 1px solid #dbeafe;
        }

        /* Browser Mockup Frame */
        .preview-browser-frame {
          margin: 12px;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          border: 1px solid #d1d5db;
        }

        .preview-browser-bar {
          display: flex;
          align-items: center;
          padding: 10px 12px;
          background: #f3f4f6;
          border-bottom: 1px solid #e5e7eb;
        }

        .preview-browser-dots {
          display: flex;
          gap: 6px;
          margin-right: 12px;
        }

        .preview-browser-dots span {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }

        .dot-red {
          background: #ff5f56;
        }

        .dot-yellow {
          background: #ffbd2e;
        }

        .dot-green {
          background: #27c93f;
        }

        .preview-browser-url {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          font-size: 0.8125rem;
          color: #6b7280;
        }

        .url-icon {
          font-size: 0.75rem;
        }

        .preview-open-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px 8px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
          margin-left: 8px;
        }

        .preview-open-btn:hover {
          background: #f3f4f6;
          border-color: #2563eb;
          color: #2563eb;
        }

        /* Iframe Container */
        .preview-iframe-container {
          position: relative;
          width: 100%;
          height: 600px;
          background: white;
        }

        .preview-iframe {
          width: 100%;
          height: 100%;
          border: none;
          display: block;
        }

        .preview-loading-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(255, 255, 255, 0.95);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
        }

        .preview-loading-spinner {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: #2563eb;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .preview-instructions {
          position: absolute;
          bottom: 16px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: rgba(37, 99, 235, 0.95);
          backdrop-filter: blur(10px);
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
          z-index: 5;
          pointer-events: none;
        }

        .preview-instruction-icon {
          font-size: 1rem;
        }

        .preview-instruction-text {
          font-size: 0.75rem;
          color: white;
          font-weight: 500;
          line-height: 1.4;
        }

        .preview-badge {
          padding: 4px 8px;
          background: #2563eb;
          color: white;
          border-radius: 4px;
          font-size: 0.625rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .preview-text {
          font-size: 0.75rem;
          color: #1e40af;
          font-weight: 500;
        }


        @media (max-width: 1024px) {
          .content-block-body {
            grid-template-columns: 1fr;
          }

          .content-block-editor-section {
            border-right: none;
            border-bottom: 1px solid #e5e7eb;
          }
        }
      `}</style>
    </div>
  )
}
