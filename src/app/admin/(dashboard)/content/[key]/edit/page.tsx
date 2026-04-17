'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Eye, EyeOff, Code, Type, Maximize2, Minimize2 } from 'lucide-react';
import { createClient } from '../../../../../../lib/supabase/client';

interface ContentBlock {
  id: string;
  key: string;
  title: string;
  content: string;
  page_id: string;
  created_at: string;
  updated_at: string;
}

export default function EditContentPage() {
  const params = useParams();
  const router = useRouter();
  const contentKey = params.key as string;
  
  const [contentBlock, setContentBlock] = useState<ContentBlock | null>(null);
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');
  const [editorMode, setEditorMode] = useState<'visual' | 'code'>('visual');

  useEffect(() => {
    fetchContentBlock();
  }, [contentKey]);

  // Auto-save after 2 seconds of inactivity
  useEffect(() => {
    if (!contentBlock) return;
    
    const timer = setTimeout(() => {
      if (content !== contentBlock.content) {
        handleAutoSave();
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [content]);

  const fetchContentBlock = async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('content_blocks')
        .select('*')
        .eq('key', contentKey)
        .single();

      if (error) {
        console.error('Error fetching content block:', error);
        setSaveMessage({ type: 'error', message: 'Failed to load content block' });
      } else if (data) {
        setContentBlock(data);
        setContent(data.content);
      }
    } catch (error) {
      console.error('Error:', error);
      setSaveMessage({ type: 'error', message: 'An unexpected error occurred' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAutoSave = async () => {
    if (!contentBlock) return;

    try {
      const supabase = createClient();
      await supabase
        .from('content_blocks')
        .update({ 
          content,
          updated_at: new Date().toISOString()
        })
        .eq('key', contentKey);
    } catch (error) {
      console.error('Auto-save error:', error);
    }
  };

  const handleSave = async () => {
    if (!contentBlock) return;

    setIsSaving(true);
    setSaveMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('content_blocks')
        .update({ 
          content,
          updated_at: new Date().toISOString()
        })
        .eq('key', contentKey);

      if (error) {
        console.error('Error updating content block:', error);
        setSaveMessage({ type: 'error', message: 'Failed to save changes' });
      } else {
        setSaveMessage({ type: 'success', message: 'Content saved successfully!' });
        await fetchContentBlock();
        setTimeout(() => setSaveMessage(null), 3000);
      }
    } catch (error) {
      console.error('Error:', error);
      setSaveMessage({ type: 'error', message: 'An unexpected error occurred' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    const previewUrls: {[key: string]: string} = {
      'home': '/',
      'artist': '/artist',
      'artwork': '/artwork',
      'contact': '/contact',
      'studio-tour': '/studio-tour',
    };

    const previewUrl = contentBlock?.page_id ? previewUrls[contentBlock.page_id] : '/';
    window.open(previewUrl, '_blank');
  };

  const formatTextStyle = (style: string) => {
    const textarea = document.getElementById('content') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);

    let newText = '';
    switch (style) {
      case 'bold':
        newText = `**${selectedText}**`;
        break;
      case 'italic':
        newText = `*${selectedText}*`;
        break;
      case 'heading':
        newText = `## ${selectedText}`;
        break;
      case 'link':
        newText = `[${selectedText}](url)`;
        break;
    }

    const newContent = content.substring(0, start) + newText + content.substring(end);
    setContent(newContent);
  };

  if (isLoading) {
    return (
      <div className="admin-content">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading content editor...</div>
        </div>
      </div>
    );
  }

  if (!contentBlock) {
    return (
      <div className="admin-content">
        <div className="flex flex-col items-center justify-center h-64">
          <div className="text-gray-500 mb-4">Content block not found</div>
          <Link href="/admin/content" className="admin-button secondary">
            Back to Content
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cms-editor">
      {/* Header */}
      <div className="cms-editor-header">
        <div className="cms-editor-header-left">
          <Link href="/admin/content" className="cms-back-button">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div className="cms-editor-title-group">
            <h1 className="cms-editor-title">{contentBlock.title}</h1>
            <span className="cms-editor-badge">{contentBlock.page_id}</span>
          </div>
        </div>
        
        <div className="cms-editor-header-right">
          {/* View Mode Toggles */}
          <div className="cms-view-toggle">
            <button
              onClick={() => setViewMode('editor')}
              className={`cms-toggle-btn ${viewMode === 'editor' ? 'active' : ''}`}
              title="Editor Only"
            >
              <Code className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`cms-toggle-btn ${viewMode === 'split' ? 'active' : ''}`}
              title="Split View"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`cms-toggle-btn ${viewMode === 'preview' ? 'active' : ''}`}
              title="Preview Only"
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>

          {saveMessage && (
            <div className={`cms-save-indicator ${saveMessage.type}`}>
              {saveMessage.message}
            </div>
          )}

          <button
            onClick={handlePreview}
            className="cms-button secondary"
          >
            <Eye className="w-4 h-4" />
            Open Page
          </button>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="cms-button primary"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="cms-editor-main">
        {/* Editor Panel */}
        {(viewMode === 'editor' || viewMode === 'split') && (
          <div className={`cms-editor-panel ${viewMode === 'split' ? 'split' : 'full'}`}>
            {/* Toolbar */}
            <div className="cms-toolbar">
              <div className="cms-toolbar-group">
                <button
                  onClick={() => formatTextStyle('bold')}
                  className="cms-toolbar-btn"
                  title="Bold (Ctrl+B)"
                >
                  <strong>B</strong>
                </button>
                <button
                  onClick={() => formatTextStyle('italic')}
                  className="cms-toolbar-btn"
                  title="Italic (Ctrl+I)"
                >
                  <em>I</em>
                </button>
                <button
                  onClick={() => formatTextStyle('heading')}
                  className="cms-toolbar-btn"
                  title="Heading"
                >
                  H
                </button>
                <button
                  onClick={() => formatTextStyle('link')}
                  className="cms-toolbar-btn"
                  title="Link (Ctrl+K)"
                >
                  🔗
                </button>
              </div>
              
              <div className="cms-toolbar-info">
                <span className="cms-char-count">{content.length} characters</span>
                <span className="cms-word-count">{content.split(/\s+/).filter(w => w).length} words</span>
              </div>
            </div>

            {/* Editor */}
            <div className="cms-editor-container">
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="cms-textarea"
                placeholder="Start typing your content here...

You can use markdown:
- **bold** for bold text
- *italic* for italic text  
- ## Heading for headings
- [link text](url) for links"
                spellCheck
              />
            </div>

            {/* Status Bar */}
            <div className="cms-status-bar">
              <span className="cms-status-item">
                Last saved: {new Date(contentBlock.updated_at).toLocaleTimeString()}
              </span>
              <span className="cms-status-item">
                Key: <code>{contentBlock.key}</code>
              </span>
            </div>
          </div>
        )}

        {/* Preview Panel */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className={`cms-preview-panel ${viewMode === 'split' ? 'split' : 'full'}`}>
            <div className="cms-preview-header">
              <div className="cms-preview-title">
                <Eye className="w-4 h-4" />
                Live Preview
              </div>
              <div className="cms-preview-indicator">
                ● Live
              </div>
            </div>
            
            <div className="cms-preview-content">
              <div className="cms-preview-device">
                <div className="cms-preview-browser-bar">
                  <div className="cms-preview-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                  <div className="cms-preview-url">
                    kaderboly.art{contentBlock.page_id === 'home' ? '' : `/${contentBlock.page_id}`}
                  </div>
                </div>
                
                <div className="cms-preview-viewport">
                  <div className="cms-preview-content-area">
                    {/* Content Preview with Visual Indicators */}
                    <div className="cms-content-preview">
                      <div className="cms-preview-label">
                        <span className="cms-preview-label-badge">
                          {contentBlock.title}
                        </span>
                        <span className="cms-preview-label-text">
                          This content will appear here
                        </span>
                      </div>
                      
                      {/* Rendered Content */}
                      <div className="cms-rendered-content">
                        {content.split('\n\n').map((paragraph, index) => {
                          // Simple markdown rendering
                          let html = paragraph;
                          
                          // Bold
                          html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                          // Italic
                          html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
                          // Headings
                          if (html.startsWith('## ')) {
                            return (
                              <h2 key={index} className="cms-preview-h2">
                                {html.replace('## ', '')}
                              </h2>
                            );
                          }
                          if (html.startsWith('# ')) {
                            return (
                              <h1 key={index} className="cms-preview-h1">
                                {html.replace('# ', '')}
                              </h1>
                            );
                          }
                          
                          // Links
                          html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" class="cms-preview-link">$1</a>');
                          
                          return (
                            <p 
                              key={index} 
                              className="cms-preview-p"
                              dangerouslySetInnerHTML={{ __html: html }}
                            />
                          );
                        })}
                        
                        {!content && (
                          <p className="cms-preview-empty">
                            Start typing to see your content preview here...
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .cms-editor {
          display: flex;
          flex-direction: column;
          height: 100vh;
          background: #f8f9fa;
        }

        .cms-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          background: white;
          border-bottom: 1px solid #e5e7eb;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }

        .cms-editor-header-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .cms-back-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          color: #6b7280;
          text-decoration: none;
          border-radius: 6px;
          transition: all 0.2s;
        }

        .cms-back-button:hover {
          background: #f3f4f6;
          color: #111827;
        }

        .cms-editor-title-group {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .cms-editor-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
          margin: 0;
        }

        .cms-editor-badge {
          padding: 4px 12px;
          background: #dbeafe;
          color: #1e40af;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
          text-transform: uppercase;
        }

        .cms-editor-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .cms-view-toggle {
          display: flex;
          background: #f3f4f6;
          border-radius: 8px;
          padding: 4px;
        }

        .cms-toggle-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px 12px;
          background: transparent;
          border: none;
          border-radius: 6px;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.2s;
        }

        .cms-toggle-btn:hover {
          color: #111827;
        }

        .cms-toggle-btn.active {
          background: white;
          color: #2563eb;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }

        .cms-save-indicator {
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .cms-save-indicator.success {
          background: #dcfce7;
          color: #166534;
        }

        .cms-save-indicator.error {
          background: #fee2e2;
          color: #991b1b;
        }

        .cms-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .cms-button.primary {
          background: #2563eb;
          color: white;
        }

        .cms-button.primary:hover {
          background: #1d4ed8;
        }

        .cms-button.primary:disabled {
          background: #93c5fd;
          cursor: not-allowed;
        }

        .cms-button.secondary {
          background: #f3f4f6;
          color: #374151;
        }

        .cms-button.secondary:hover {
          background: #e5e7eb;
        }

        .cms-editor-main {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        .cms-editor-panel,
        .cms-preview-panel {
          display: flex;
          flex-direction: column;
          background: white;
        }

        .cms-editor-panel.split,
        .cms-preview-panel.split {
          width: 50%;
        }

        .cms-editor-panel.full,
        .cms-preview-panel.full {
          width: 100%;
        }

        .cms-editor-panel {
          border-right: 1px solid #e5e7eb;
        }

        .cms-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid #e5e7eb;
          background: #fafafa;
        }

        .cms-toolbar-group {
          display: flex;
          gap: 4px;
        }

        .cms-toolbar-btn {
          padding: 8px 12px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          transition: all 0.2s;
        }

        .cms-toolbar-btn:hover {
          background: #f9fafb;
          border-color: #d1d5db;
        }

        .cms-toolbar-info {
          display: flex;
          gap: 16px;
          font-size: 0.75rem;
          color: #6b7280;
        }

        .cms-editor-container {
          flex: 1;
          overflow: auto;
        }

        .cms-textarea {
          width: 100%;
          height: 100%;
          padding: 24px;
          border: none;
          outline: none;
          font-family: 'SF Mono', 'Monaco', 'Inconsolata', monospace;
          font-size: 0.9375rem;
          line-height: 1.8;
          resize: none;
          background: white;
        }

        .cms-status-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 16px;
          border-top: 1px solid #e5e7eb;
          background: #fafafa;
          font-size: 0.75rem;
          color: #6b7280;
        }

        .cms-status-item code {
          padding: 2px 6px;
          background: #e5e7eb;
          border-radius: 4px;
          font-family: monospace;
        }

        .cms-preview-panel {
          background: #f8f9fa;
        }

        .cms-preview-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid #e5e7eb;
          background: white;
        }

        .cms-preview-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
          color: #111827;
        }

        .cms-preview-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          background: #dcfce7;
          color: #166534;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .cms-preview-content {
          flex: 1;
          padding: 24px;
          overflow: auto;
        }

        .cms-preview-device {
          max-width: 1000px;
          margin: 0 auto;
          background: white;
          border-radius: 12px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }

        .cms-preview-browser-bar {
          display: flex;
          align-items: center;
          padding: 12px 16px;
          background: #f3f4f6;
          border-bottom: 1px solid #e5e7eb;
        }

        .cms-preview-dots {
          display: flex;
          gap: 6px;
          margin-right: 16px;
        }

        .cms-preview-dots span {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #d1d5db;
        }

        .cms-preview-url {
          flex: 1;
          padding: 6px 12px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          font-size: 0.875rem;
          color: #6b7280;
        }

        .cms-preview-viewport {
          min-height: 500px;
          background: white;
        }

        .cms-preview-content-area {
          padding: 40px;
        }

        .cms-content-preview {
          max-width: 800px;
          margin: 0 auto;
        }

        .cms-preview-label {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
          padding: 12px 16px;
          background: #eff6ff;
          border-left: 4px solid #2563eb;
          border-radius: 8px;
        }

        .cms-preview-label-badge {
          padding: 4px 10px;
          background: #2563eb;
          color: white;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .cms-preview-label-text {
          font-size: 0.875rem;
          color: #1e40af;
          font-weight: 500;
        }

        .cms-rendered-content {
          font-family: system-ui, -apple-system, sans-serif;
        }

        .cms-preview-h1 {
          font-size: 2.5rem;
          font-weight: 700;
          color: #111827;
          margin: 0 0 16px 0;
          line-height: 1.2;
        }

        .cms-preview-h2 {
          font-size: 1.875rem;
          font-weight: 600;
          color: #111827;
          margin: 24px 0 12px 0;
          line-height: 1.3;
        }

        .cms-preview-p {
          font-size: 1.0625rem;
          line-height: 1.8;
          color: #374151;
          margin: 0 0 16px 0;
        }

        .cms-preview-p strong {
          font-weight: 600;
          color: #111827;
        }

        .cms-preview-p em {
          font-style: italic;
        }

        .cms-preview-link {
          color: #2563eb;
          text-decoration: underline;
        }

        .cms-preview-empty {
          color: #9ca3af;
          font-style: italic;
          text-align: center;
          padding: 60px 20px;
        }
      `}</style>
    </div>
  );
}
