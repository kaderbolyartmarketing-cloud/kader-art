'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Eye } from 'lucide-react';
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

  useEffect(() => {
    fetchContentBlock();
  }, [contentKey]);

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
        // Refresh the content block data
        await fetchContentBlock();
      }
    } catch (error) {
      console.error('Error:', error);
      setSaveMessage({ type: 'error', message: 'An unexpected error occurred' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    // Determine the preview URL based on page_id
    const previewUrls: {[key: string]: string} = {
      'home': '/',
      'artist': '/artist',
      'artwork': '/artwork',
      'contact': '/contact'
    };

    const previewUrl = contentBlock?.page_id ? previewUrls[contentBlock.page_id] : '/';
    window.open(previewUrl, '_blank');
  };

  if (isLoading) {
    return (
      <div className="admin-content">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading...</div>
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
    <div className="admin-content">
      <div className="admin-content-header">
        <div className="admin-content-title-section">
          <h1 className="admin-content-title">Edit Content Block</h1>
          <p className="admin-content-subtitle">{contentBlock.title}</p>
        </div>
        <div className="admin-content-actions">
          <button
            onClick={handlePreview}
            className="admin-button secondary"
          >
            <Eye className="w-4 h-4" />
            Preview Page
          </button>
          <Link href="/admin/content" className="admin-button secondary">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </div>

      <div className="admin-content-editor">
        <div className="admin-editor-card">
          <div className="admin-editor-header">
            <div>
              <h3 className="admin-editor-title">{contentBlock.title}</h3>
              <p className="admin-editor-description">
                Key: <code className="admin-editor-code">{contentBlock.key}</code>
              </p>
            </div>
            <div className="admin-editor-meta">
              <span className="admin-editor-meta-label">Last updated:</span>
              <span className="admin-editor-meta-value">
                {new Date(contentBlock.updated_at).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="admin-editor-body">
            <label htmlFor="content" className="admin-editor-label">
              Content
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="admin-editor-textarea"
              rows={20}
              placeholder="Enter your content here..."
            />
            <p className="admin-editor-help">
              This content will be displayed on the <strong>{contentBlock.page_id}</strong> page.
            </p>
          </div>

          <div className="admin-editor-footer">
            {saveMessage && (
              <div className={`admin-save-message ${saveMessage.type}`}>
                {saveMessage.message}
              </div>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="admin-button primary"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

