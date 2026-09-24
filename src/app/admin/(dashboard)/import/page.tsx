'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  PackageSearch,
  UploadCloud,
  XCircle,
} from 'lucide-react'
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
    <div className="admin-import admin-dash">
      <div className="admin-import-header admin-dash-header">
        <div className="admin-import-title-section admin-dash-heading">
          <span className="admin-dash-eyebrow">Products / Import</span>
          <h1 className="admin-import-title">Import Products</h1>
          <p className="admin-import-subtitle">
            Add or update your catalog in bulk with a validated CSV file.
          </p>
        </div>
        <Link
          href="/admin/products"
          className="admin-dash-button admin-dash-button--secondary"
        >
          <PackageSearch aria-hidden /> View products
        </Link>
      </div>

      <div className="admin-import-layout">
      <div className="admin-import-card">
        <div className="admin-import-card-content">
          <div className="admin-import-card-head">
            <span className="admin-import-card-icon"><UploadCloud aria-hidden /></span>
            <div>
              <h2 className="admin-import-card-title">Upload product CSV</h2>
              <p>Choose a template, prepare your catalog, then upload it for validation.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="admin-import-form">
            <div className="admin-import-field">
              <label htmlFor="file" className={`admin-import-dropzone${file ? ' has-file' : ''}`}>
                <span className="admin-import-drop-icon">
                  {file ? <FileSpreadsheet aria-hidden /> : <UploadCloud aria-hidden />}
                </span>
                <strong>{file ? file.name : 'Choose a CSV file'}</strong>
                <span>{file ? `${(file.size / 1024).toFixed(1)} KB · Ready to import` : 'Click to browse your computer · CSV up to 10 MB'}</span>
                <span className="admin-import-browse">{file ? 'Replace file' : 'Browse files'}</span>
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
                <UploadCloud aria-hidden />
                {isUploading ? 'Importing products…' : 'Import products'}
              </button>

              <button
                type="button"
                onClick={downloadTemplate}
                className="admin-import-button secondary"
              >
                <Download aria-hidden /> Download template
              </button>
            </div>
          </form>

          {error && (
            <div className="admin-import-error" role="alert">
              <XCircle aria-hidden />
              <div className="admin-import-error-text">{error}</div>
            </div>
          )}

          {result && (
            <div className="admin-import-results">
              <div className="admin-import-results-head">
                <CheckCircle2 aria-hidden />
                <h3 className="admin-import-results-title">Import complete</h3>
              </div>
              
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
                    Import completed successfully. All products were processed without errors.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="admin-import-instructions">
        <div className="admin-import-instructions-head">
          <span><Info aria-hidden /></span>
          <div>
            <h2 className="admin-import-instructions-title">Prepare your CSV</h2>
            <p>Follow these rules to avoid validation errors.</p>
          </div>
        </div>
        <ul className="admin-import-instructions-list">
          <li><CheckCircle2 aria-hidden /><span>Choose and download the template that matches your catalog.</span></li>
          <li><CheckCircle2 aria-hidden /><span>Separate categories, image URLs, and print sizes with a pipe (<code>|</code>).</span></li>
          <li><CheckCircle2 aria-hidden /><span>Use <code>top_category_slug</code> and <code>subcategory_slug</code> for collection paths.</span></li>
          <li><CheckCircle2 aria-hidden /><span>Enter prices in dollars, such as <code>25.00</code>.</span></li>
          <li><CheckCircle2 aria-hidden /><span>Every product slug and SKU must be unique.</span></li>
          <li><CheckCircle2 aria-hidden /><span>Set <code>is_print</code> to <code>true</code> for prints and <code>false</code> for originals.</span></li>
        </ul>
        <details className="admin-import-column-guide">
          <summary>Advanced print columns</summary>
          <p>
            Print templates support <code>print_canvas_full_frame</code>, <code>print_canvas_scroll_frame</code>,
            <code>print_canvas_no_frame</code>, <code>print_paper_full_frame</code>,
            <code>print_paper_scroll_frame</code>, and <code>print_paper_no_frame</code>.
          </p>
          <p>
            Optional artwork metadata includes <code>dimensions</code>, <code>medium</code>, and <code>year</code>.
          </p>
        </details>
        <Link href="/admin/help" className="admin-import-help-link">View import documentation <ArrowRight aria-hidden /></Link>
      </div>
      </div>
    </div>
  )
}
