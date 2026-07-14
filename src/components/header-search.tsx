'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Search, X, Loader2 } from 'lucide-react'

type SearchHit = {
  id: string
  title: string
  slug: string
  href: string
  imageUrl: string
}

type HeaderSearchProps = {
  /** Called when user navigates to a result (e.g. close mobile menu). */
  onNavigate?: () => void
}

const DEBOUNCE_MS = 280
const MIN_QUERY_LENGTH = 2

export default function HeaderSearch({ onNavigate }: HeaderSearchProps) {
  const router = useRouter()
  const listboxId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [searched, setSearched] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const collapseIfEmpty = useCallback(() => {
    setDropdownOpen(false)
    setActiveIndex(-1)
    if (!query.trim()) {
      setExpanded(false)
    }
  }, [query])

  const resetAll = useCallback(() => {
    setQuery('')
    setResults([])
    setSearched(false)
    setActiveIndex(-1)
    setDropdownOpen(false)
    setExpanded(false)
    abortRef.current?.abort()
  }, [])

  const openSearch = useCallback(() => {
    setExpanded(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        collapseIfEmpty()
      }
    }
    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [collapseIfEmpty])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([])
      setLoading(false)
      setSearched(false)
      setActiveIndex(-1)
      abortRef.current?.abort()
      return
    }

    setLoading(true)
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac
      try {
        const res = await fetch(`/api/search/products?q=${encodeURIComponent(trimmed)}`, {
          signal: ac.signal,
        })
        if (!res.ok) throw new Error('Search failed')
        const data = (await res.json()) as { results?: SearchHit[] }
        setResults(Array.isArray(data.results) ? data.results : [])
        setSearched(true)
        setActiveIndex(-1)
        setDropdownOpen(true)
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return
        setResults([])
        setSearched(true)
        setDropdownOpen(true)
      } finally {
        if (!ac.signal.aborted) setLoading(false)
      }
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [query])

  const goToResult = (hit: SearchHit) => {
    resetAll()
    onNavigate?.()
    router.push(hit.href)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (query) {
        setQuery('')
        setResults([])
        setSearched(false)
        setDropdownOpen(false)
        setActiveIndex(-1)
      } else {
        resetAll()
        inputRef.current?.blur()
      }
      return
    }

    const showList = dropdownOpen && (loading || searched)
    if (!showList || results.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault()
      goToResult(results[activeIndex])
    } else if (e.key === 'Enter' && activeIndex < 0 && results[0]) {
      e.preventDefault()
      goToResult(results[0])
    }
  }

  const showDropdown =
    expanded && dropdownOpen && query.trim().length >= MIN_QUERY_LENGTH && (loading || searched)

  return (
    <div
      ref={rootRef}
      className={`header-search ${expanded ? 'is-expanded' : 'is-collapsed'}`.trim()}
    >
      <button
        type="button"
        className={`header-search-toggle ${expanded ? 'is-active' : ''}`}
        aria-label={expanded ? 'Close search' : 'Search artwork'}
        aria-expanded={expanded}
        onClick={() => {
          if (expanded) {
            resetAll()
          } else {
            openSearch()
          }
        }}
      >
        {expanded ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
      </button>

      {expanded && (
        <div className="header-search-panel">
          <div className="header-search-field">
            <Search className="header-search-icon" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              className="header-search-input"
              placeholder="Search artwork…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setDropdownOpen(true)
              }}
              onFocus={() => {
                if (query.trim().length >= MIN_QUERY_LENGTH && searched) {
                  setDropdownOpen(true)
                }
              }}
              onKeyDown={onKeyDown}
              aria-label="Search products"
              aria-autocomplete="list"
              aria-controls={listboxId}
              aria-expanded={showDropdown}
              autoComplete="off"
            />
            {loading ? (
              <Loader2 className="header-search-spinner" aria-hidden />
            ) : query ? (
              <button
                type="button"
                className="header-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setResults([])
                  setSearched(false)
                  setDropdownOpen(false)
                  inputRef.current?.focus()
                }}
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          {showDropdown && (
            <div className="header-search-dropdown" role="listbox" id={listboxId}>
              {loading && results.length === 0 ? (
                <p className="header-search-status">Searching…</p>
              ) : results.length === 0 ? (
                <p className="header-search-status">No pieces found</p>
              ) : (
                <ul className="header-search-results">
                  {results.map((hit, index) => (
                    <li key={hit.id} role="option" aria-selected={index === activeIndex}>
                      <Link
                        href={hit.href}
                        className={`header-search-result ${index === activeIndex ? 'is-active' : ''}`}
                        onClick={() => {
                          resetAll()
                          onNavigate?.()
                        }}
                        onMouseEnter={() => setActiveIndex(index)}
                      >
                        <span className="header-search-thumb">
                          <Image
                            src={hit.imageUrl}
                            alt=""
                            width={44}
                            height={44}
                            className="header-search-thumb-img"
                          />
                        </span>
                        <span className="header-search-result-title">{hit.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
