'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Search, X } from 'lucide-react';
import Header from '../../components/header';
import Footer from '../../components/footer';
import type { FaqCategory } from '../../lib/supabase/faq';

interface FaqClientProps {
  categories: FaqCategory[];
  content: Record<string, string>;
}

const ALL_CATEGORIES = 'all';

export default function FaqClient({ categories, content }: FaqClientProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORIES);
  const [openIds, setOpenIds] = useState<string[]>([]);

  const title = content.faq_title || 'FREQUENTLY ASKED QUESTIONS';
  const subtitle =
    content.faq_subtitle ||
    'Answers about original artwork, hand-embellished prints, shipping, and returns';
  const contactPrompt =
    content.faq_contact_prompt || 'Still have a question? Our team is happy to help.';

  const trimmedQuery = query.trim().toLowerCase();

  const visibleCategories = useMemo(() => {
    return categories
      .filter((category) => activeCategory === ALL_CATEGORIES || category.slug === activeCategory)
      .map((category) => ({
        ...category,
        items: trimmedQuery
          ? category.items.filter(
              (item) =>
                item.question.toLowerCase().includes(trimmedQuery) ||
                item.answer.toLowerCase().includes(trimmedQuery)
            )
          : category.items,
      }))
      .filter((category) => category.items.length > 0);
  }, [categories, activeCategory, trimmedQuery]);

  const matchCount = visibleCategories.reduce(
    (total, category) => total + category.items.length,
    0
  );

  // Open the matches so the answer is visible without another click.
  useEffect(() => {
    if (!trimmedQuery) {
      setOpenIds([]);
      return;
    }
    setOpenIds(
      categories.flatMap((category) =>
        category.items
          .filter(
            (item) =>
              item.question.toLowerCase().includes(trimmedQuery) ||
              item.answer.toLowerCase().includes(trimmedQuery)
          )
          .map((item) => item.id)
      )
    );
  }, [trimmedQuery, categories]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  return (
    <div className="faq-page">
      <Header />

      <main className="faq-page-main">
        <div className="faq-page-container">
          <div className="faq-page-title-section">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="faq-page-title"
            >
              {title}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="faq-page-subtitle"
            >
              {subtitle}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="faq-page-controls"
          >
            <div className="faq-page-search">
              <Search className="faq-page-search-icon" aria-hidden />
              <input
                type="search"
                className="faq-page-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search questions"
                aria-label="Search frequently asked questions"
              />
              {query ? (
                <button
                  type="button"
                  className="faq-page-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" aria-hidden />
                </button>
              ) : null}
            </div>

            <div className="faq-page-filters">
              <button
                type="button"
                className={`faq-page-pill${activeCategory === ALL_CATEGORIES ? ' is-active' : ''}`}
                onClick={() => setActiveCategory(ALL_CATEGORIES)}
              >
                All questions
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`faq-page-pill${activeCategory === category.slug ? ' is-active' : ''}`}
                  onClick={() => setActiveCategory(category.slug)}
                >
                  {category.name}
                </button>
              ))}
            </div>

            {trimmedQuery ? (
              <p className="faq-page-result-count" role="status">
                {matchCount} {matchCount === 1 ? 'question matches' : 'questions match'} &ldquo;
                {query.trim()}&rdquo;
              </p>
            ) : null}
          </motion.div>

          {visibleCategories.length === 0 ? (
            <div className="faq-page-empty">
              <p className="faq-page-empty-title">No matching questions</p>
              <p className="faq-page-empty-text">
                Try a different search, or{' '}
                <Link href="/contact" className="faq-page-inline-link">
                  contact our team
                </Link>{' '}
                and we will answer directly.
              </p>
            </div>
          ) : (
            <div className="faq-page-categories">
              {visibleCategories.map((category) => (
                <section key={category.id} className="faq-page-category" id={`faq-${category.slug}`}>
                  <h2 className="faq-page-category-title">{category.name}</h2>
                  <div className="faq-page-items">
                    {category.items.map((item) => {
                      const open = openIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className={`faq-page-item${open ? ' is-open' : ''}`}
                        >
                          <h3 className="faq-page-question-heading">
                            <button
                              type="button"
                              className="faq-page-question"
                              onClick={() => toggleItem(item.id)}
                              aria-expanded={open}
                              aria-controls={`faq-answer-${item.id}`}
                            >
                              <span>{item.question}</span>
                              <ChevronDown
                                className={`faq-page-chevron${open ? ' is-open' : ''}`}
                                aria-hidden
                              />
                            </button>
                          </h3>
                          <AnimatePresence initial={false}>
                            {open ? (
                              <motion.div
                                key="answer"
                                id={`faq-answer-${item.id}`}
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: 'easeInOut' }}
                                className="faq-page-answer-wrap"
                              >
                                <p className="faq-page-answer">{item.answer}</p>
                              </motion.div>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div className="faq-page-contact">
            <p className="faq-page-contact-text">{contactPrompt}</p>
            <Link href="/contact" className="faq-page-contact-link">
              Contact us
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
