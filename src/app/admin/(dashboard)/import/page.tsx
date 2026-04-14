'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  buildImportCsvTemplate,
  CSV_TEMPLATE_VARIANTS,
  type CsvTemplateVariantId,
} from '@/lib/validation/csv-templates'

interface ImportResult {
  success: boolean
  processed: number
  created: number
  updated: number
  errors: Array<{
    row: number
    field?: string
    message: string
  }>
}

export default function ImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState('')
  const [templateVariant, setTemplateVariant] = useState<CsvTemplateVariantId>('standard')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile)
        setError('')
        setResult(null)
      } else {
        setError('Please select a CSV file')
        setFile(null)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    setIsUploading(true)
    setError('')
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('/api/admin/products/import', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  const downloadTemplate = () => {
    const csv = buildImportCsvTemplate(templateVariant)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = CSV_TEMPLATE_VARIANTS[templateVariant].filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="admin-import">
      <div className="admin-import-header">
        <div className="admin-import-title-section">
          <h1 className="admin-import-title">Import Products</h1>
          <p className="admin-import-subtitle">
            Upload a CSV file to bulk import products
          </p>
        </div>
        <Link
          href="/admin"
          className="admin-button secondary"
        >
          Back to Dashboard
        </Link>
      </div>

      <div className="admin-import-card">
        <div className="admin-import-card-content">
          <h3 className="admin-import-card-title">
            CSV Import
          </h3>

          <form onSubmit={handleSubmit} className="admin-import-form">
            <div className="admin-import-field">
              <label htmlFor="file" className="admin-import-label">
                Select CSV File
              </label>
              <input
                type="file"
                id="file"
                accept=".csv"
                onChange={handleFileChange}
                className="admin-import-file-input"
              />
            </div>

            <div className="admin-import-template-row">
              <label htmlFor="template-variant" className="admin-import-label">
                Template
              </label>
              <select
                id="template-variant"
                value={templateVariant}
                onChange={(e) => setTemplateVariant(e.target.value as CsvTemplateVariantId)}
                className="admin-import-template-select"
              >
                {(Object.keys(CSV_TEMPLATE_VARIANTS) as CsvTemplateVariantId[]).map((id) => (
                  <option key={id} value={id}>
                    {CSV_TEMPLATE_VARIANTS[id].label}
                  </option>
                ))}
              </select>
              <p className="admin-import-template-hint">
                {CSV_TEMPLATE_VARIANTS[templateVariant].description}
              </p>
            </div>

            <div className="admin-import-actions">
              <button
                type="submit"
                disabled={!file || isUploading}
                className="admin-import-button primary"
              >
                {isUploading ? 'Uploading...' : 'Upload CSV'}
              </button>

              <button
                type="button"
                onClick={downloadTemplate}
                className="admin-import-button secondary"
              >
                Download template
              </button>
            </div>
          </form>

          {error && (
            <div className="admin-import-error">
              <div className="admin-import-error-text">{error}</div>
            </div>
          )}

          {result && (
            <div className="admin-import-results">
              <h4 className="admin-import-results-title">Import Results</h4>
              
              <div className="admin-import-stats">
                <div className="admin-import-stat gray">
                  <div className="admin-import-stat-label gray">Processed</div>
                  <div className="admin-import-stat-value gray">{result.processed}</div>
                </div>
                <div className="admin-import-stat green">
                  <div className="admin-import-stat-label green">Created</div>
                  <div className="admin-import-stat-value green">{result.created}</div>
                </div>
                <div className="admin-import-stat blue">
                  <div className="admin-import-stat-label blue">Updated</div>
                  <div className="admin-import-stat-value blue">{result.updated}</div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="admin-import-errors">
                  <h5 className="admin-import-errors-title">
                    Errors ({result.errors.length})
                  </h5>
                  <div className="admin-import-errors-list">
                    {result.errors.map((error, index) => (
                      <div key={index} className="admin-import-error-item">
                        <span className="admin-import-error-row">Row {error.row}:</span>{' '}
                        {error.field && <span className="admin-import-error-field">({error.field})</span>}{' '}
                        {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.success && result.errors.length === 0 && (
                <div className="admin-import-success">
                  <div className="admin-import-success-text">
                    ✅ Import completed successfully! All products were processed without errors.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="admin-import-instructions">
        <h4 className="admin-import-instructions-title">CSV Format Instructions</h4>
        <ul className="admin-import-instructions-list">
          <li>• Choose a template variant, then download — Standard (category_slugs only), With top + subcategory (explicit collection path), or Full (includes Prodigi columns)</li>
          <li>• Separate multiple categories with pipe (|) characters in category_slugs</li>
          <li>• For hierarchical templates, set top_category_slug (e.g. paintings) and subcategory_slug (e.g. abstracts); you can leave category_slugs empty when using both</li>
          <li>• Separate multiple image URLs with pipe (|) characters</li>
          <li>• Prices should be in dollars (e.g., 25.00 for $25.00)</li>
          <li>• Product slugs must be unique and URL-friendly</li>
          <li>• SKUs must be unique across all products</li>
          <li>• <strong>dimensions</strong>: Product dimensions (e.g., &quot;24 x 36 inches&quot;)</li>
          <li>• <strong>medium</strong>: Art medium (e.g., &quot;Oil on Canvas&quot;)</li>
          <li>• <strong>year</strong>: Year created (e.g., &quot;2024&quot;)</li>
          <li>• <strong>is_print</strong>: Set to &quot;true&quot; for print products, &quot;false&quot; for originals</li>
          <li>• <strong>Print options</strong>: For prints, separate size options with pipe (|) characters</li>
          <li>• Available print option columns: print_canvas_full_frame, print_canvas_scroll_frame, print_canvas_no_frame, print_paper_full_frame, print_paper_scroll_frame, print_paper_no_frame</li>
        </ul>
      </div>
    </div>
  )
}
