'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import type { FaqCategory } from '@/lib/supabase/faq'

type EditorPriority = 'High' | 'Medium' | 'Low' | ''

type EditorItem = {
  key: string
  id?: string
  question: string
  answer: string
  priority: EditorPriority
  sourceUrl: string
  isPublished: boolean
}

type EditorCategory = {
  key: string
  id?: string
  slug: string
  name: string
  items: EditorItem[]
}

type Props = {
  initialCategories: FaqCategory[]
}

let keyCounter = 0
function nextKey(prefix: string) {
  keyCounter += 1
  return `${prefix}-${keyCounter}`
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function toEditorState(categories: FaqCategory[]): EditorCategory[] {
  return categories.map((category) => ({
    key: nextKey('category'),
    id: category.id,
    slug: category.slug,
    name: category.name,
    items: category.items.map((item) => ({
      key: nextKey('item'),
      id: item.id,
      question: item.question,
      answer: item.answer,
      priority: (item.priority as EditorPriority) ?? '',
      sourceUrl: item.sourceUrl ?? '',
      isPublished: item.isPublished,
    })),
  }))
}

function move<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  const [entry] = next.splice(index, 1)
  next.splice(target, 0, entry)
  return next
}

export default function FaqEditorClient({ initialCategories }: Props) {
  const [categories, setCategories] = useState<EditorCategory[]>(() =>
    toEditorState(initialCategories)
  )
  const [openKeys, setOpenKeys] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)

  const totals = useMemo(() => {
    const all = categories.flatMap((category) => category.items)
    return {
      questions: all.length,
      hidden: all.filter((item) => !item.isPublished).length,
    }
  }, [categories])

  const applyCategories = (next: EditorCategory[]) => {
    setCategories(next)
    setDirty(true)
    setSavedAt(null)
  }

  const toggleOpen = (key: string) => {
    setOpenKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    )
  }

  const updateCategory = (key: string, patch: Partial<EditorCategory>) => {
    applyCategories(
      categories.map((category) => (category.key === key ? { ...category, ...patch } : category))
    )
  }

  const updateItem = (categoryKey: string, itemKey: string, patch: Partial<EditorItem>) => {
    applyCategories(
      categories.map((category) =>
        category.key === categoryKey
          ? {
              ...category,
              items: category.items.map((item) =>
                item.key === itemKey ? { ...item, ...patch } : item
              ),
            }
          : category
      )
    )
  }

  const addCategory = () => {
    const key = nextKey('category')
    applyCategories([
      ...categories,
      { key, slug: '', name: '', items: [] },
    ])
    setOpenKeys((prev) => [...prev, key])
  }

  const removeCategory = (key: string) => {
    const category = categories.find((c) => c.key === key)
    if (
      category &&
      category.items.length > 0 &&
      !confirm(`Delete "${category.name}" and its ${category.items.length} questions?`)
    ) {
      return
    }
    applyCategories(categories.filter((c) => c.key !== key))
  }

  const addItem = (categoryKey: string) => {
    applyCategories(
      categories.map((category) =>
        category.key === categoryKey
          ? {
              ...category,
              items: [
                ...category.items,
                {
                  key: nextKey('item'),
                  question: '',
                  answer: '',
                  priority: 'Medium' as EditorPriority,
                  sourceUrl: '',
                  isPublished: true,
                },
              ],
            }
          : category
      )
    )
    setOpenKeys((prev) => (prev.includes(categoryKey) ? prev : [...prev, categoryKey]))
  }

  const removeItem = (categoryKey: string, itemKey: string) => {
    applyCategories(
      categories.map((category) =>
        category.key === categoryKey
          ? { ...category, items: category.items.filter((item) => item.key !== itemKey) }
          : category
      )
    )
  }

  const moveItem = (categoryKey: string, index: number, direction: -1 | 1) => {
    applyCategories(
      categories.map((category) =>
        category.key === categoryKey
          ? { ...category, items: move(category.items, index, direction) }
          : category
      )
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const payload = {
        categories: categories.map((category) => ({
          ...(category.id ? { id: category.id } : {}),
          slug: category.slug.trim() || slugify(category.name),
          name: category.name.trim(),
          items: category.items.map((item) => ({
            ...(item.id ? { id: item.id } : {}),
            question: item.question.trim(),
            answer: item.answer.trim(),
            priority: item.priority === '' ? null : item.priority,
            sourceUrl: item.sourceUrl.trim() || null,
            isPublished: item.isPublished,
          })),
        })),
      }

      const response = await fetch('/api/admin/faq', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save FAQ content')
      }

      setCategories(toEditorState(data.categories as FaqCategory[]))
      setDirty(false)
      setSavedAt(new Date().toLocaleTimeString())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save FAQ content')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-faq">
      <div className="admin-faq-header">
        <div>
          <Link href="/admin/content" className="admin-faq-back">
            <ArrowLeft className="w-4 h-4" aria-hidden />
            Back to Content
          </Link>
          <h1 className="admin-faq-title">FAQ Questions</h1>
          <p className="admin-faq-subtitle">
            {categories.length} categories · {totals.questions} questions
            {totals.hidden > 0 ? ` · ${totals.hidden} hidden from the site` : ''}
          </p>
        </div>
        <div className="admin-faq-header-actions">
          <Link href="/faq" target="_blank" className="admin-button secondary">
            <ExternalLink className="w-4 h-4" aria-hidden />
            View page
          </Link>
          <button
            type="button"
            className="admin-button primary"
            onClick={handleSave}
            disabled={saving || !dirty}
          >
            <Save className="w-4 h-4" aria-hidden />
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      {error ? <p className="form-error admin-faq-alert">{error}</p> : null}
      {savedAt ? <p className="admin-faq-saved">All changes saved at {savedAt}</p> : null}

      <div className="admin-faq-list">
        {categories.map((category, categoryIndex) => {
          const open = openKeys.includes(category.key)
          const hiddenCount = category.items.filter((item) => !item.isPublished).length
          return (
            <section key={category.key} className="admin-faq-category">
              <div className="admin-faq-category-header">
                <button
                  type="button"
                  className="admin-faq-disclosure"
                  onClick={() => toggleOpen(category.key)}
                  aria-expanded={open}
                >
                  <ChevronDown
                    className={`admin-faq-chevron${open ? ' open' : ''}`}
                    size={16}
                    aria-hidden
                  />
                  <span className="admin-faq-category-name">
                    {category.name.trim() || 'Untitled category'}
                  </span>
                  <span className="admin-faq-badge">
                    {category.items.length} question{category.items.length === 1 ? '' : 's'}
                  </span>
                  {hiddenCount > 0 ? (
                    <span className="admin-faq-badge is-hidden">{hiddenCount} hidden</span>
                  ) : null}
                </button>
                <div className="admin-faq-category-controls">
                  <button
                    type="button"
                    className="admin-faq-order-btn"
                    title="Move category up"
                    disabled={categoryIndex === 0}
                    onClick={() => applyCategories(move(categories, categoryIndex, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-faq-order-btn"
                    title="Move category down"
                    disabled={categoryIndex === categories.length - 1}
                    onClick={() => applyCategories(move(categories, categoryIndex, 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="admin-faq-icon-btn danger"
                    title="Delete category"
                    onClick={() => removeCategory(category.key)}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
              </div>

              {open ? (
                <div className="admin-faq-category-body">
                  <div className="admin-faq-category-fields">
                    <div className="form-group">
                      <label className="form-label" htmlFor={`${category.key}-name`}>
                        Category name
                      </label>
                      <input
                        id={`${category.key}-name`}
                        className="form-input"
                        value={category.name}
                        placeholder="Shipping & Delivery"
                        onChange={(e) => {
                          const name = e.target.value
                          updateCategory(category.key, {
                            name,
                            // Keep the URL slug in step until it has been saved once.
                            slug: category.id ? category.slug : slugify(name),
                          })
                        }}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor={`${category.key}-slug`}>
                        Slug
                      </label>
                      <input
                        id={`${category.key}-slug`}
                        className="form-input"
                        value={category.slug}
                        placeholder="shipping-delivery"
                        onChange={(e) =>
                          updateCategory(category.key, { slug: slugify(e.target.value) })
                        }
                      />
                      <p className="form-help">Used for the category link on the FAQ page.</p>
                    </div>
                  </div>

                  {category.items.length === 0 ? (
                    <p className="form-help admin-faq-empty">
                      No questions in this category yet.
                    </p>
                  ) : null}

                  {category.items.map((item, itemIndex) => (
                    <div
                      key={item.key}
                      className={`admin-faq-item${item.isPublished ? '' : ' is-hidden'}`}
                    >
                      <div className="admin-faq-item-toolbar">
                        <span className="admin-faq-item-number">{itemIndex + 1}</span>
                        <div className="admin-faq-item-actions">
                          <button
                            type="button"
                            className="admin-faq-order-btn"
                            title="Move question up"
                            disabled={itemIndex === 0}
                            onClick={() => moveItem(category.key, itemIndex, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="admin-faq-order-btn"
                            title="Move question down"
                            disabled={itemIndex === category.items.length - 1}
                            onClick={() => moveItem(category.key, itemIndex, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="admin-faq-icon-btn"
                            title={
                              item.isPublished
                                ? 'Hide this question from the site'
                                : 'Show this question on the site'
                            }
                            onClick={() =>
                              updateItem(category.key, item.key, {
                                isPublished: !item.isPublished,
                              })
                            }
                          >
                            {item.isPublished ? (
                              <Eye size={16} aria-hidden />
                            ) : (
                              <EyeOff size={16} aria-hidden />
                            )}
                          </button>
                          <button
                            type="button"
                            className="admin-faq-icon-btn danger"
                            title="Delete question"
                            onClick={() => removeItem(category.key, item.key)}
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </div>
                      </div>

                      <input
                        className="form-input admin-faq-question-input"
                        value={item.question}
                        placeholder="Question"
                        aria-label="Question"
                        onChange={(e) =>
                          updateItem(category.key, item.key, { question: e.target.value })
                        }
                      />
                      <textarea
                        className="form-input admin-faq-answer-input"
                        value={item.answer}
                        rows={4}
                        placeholder="Answer"
                        aria-label="Answer"
                        onChange={(e) =>
                          updateItem(category.key, item.key, { answer: e.target.value })
                        }
                      />

                      <div className="admin-faq-item-meta">
                        <label className="admin-faq-meta-field">
                          <span className="form-help">Priority</span>
                          <select
                            className="form-input"
                            value={item.priority}
                            onChange={(e) =>
                              updateItem(category.key, item.key, {
                                priority: e.target.value as EditorPriority,
                              })
                            }
                          >
                            <option value="">Not set</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                        </label>
                        <label className="admin-faq-meta-field is-wide">
                          <span className="form-help">Source (internal only)</span>
                          <input
                            className="form-input"
                            value={item.sourceUrl}
                            placeholder="https://…"
                            onChange={(e) =>
                              updateItem(category.key, item.key, { sourceUrl: e.target.value })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="admin-button secondary admin-faq-add-item"
                    onClick={() => addItem(category.key)}
                  >
                    <Plus className="w-4 h-4" aria-hidden />
                    Add question
                  </button>
                </div>
              ) : null}
            </section>
          )
        })}
      </div>

      <button type="button" className="admin-button secondary" onClick={addCategory}>
        <Plus className="w-4 h-4" aria-hidden />
        Add category
      </button>
    </div>
  )
}
