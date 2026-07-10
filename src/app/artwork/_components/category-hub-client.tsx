'use client'

import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import Header from '@/components/header'
import Footer from '@/components/footer'
import type { SubcategoryHubCard } from '@/lib/storefront/load-subcategory-hub'

type Card = SubcategoryHubCard & { interval?: ReturnType<typeof setInterval> }

interface CategoryHubClientProps {
  parentSlug: string
  parentName: string
  title: string
  description: string
  subcategories: SubcategoryHubCard[]
}

export default function CategoryHubClient({
  parentSlug,
  parentName,
  title,
  description,
  subcategories,
}: CategoryHubClientProps) {
  const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null)
  const [hoverImageIndex, setHoverImageIndex] = useState(0)

  return (
    <div className="prints-page">
      <Header />

      <main className="prints-page-main">
        <div className="prints-page-container">
          <div className="prints-breadcrumb">
            <nav className="prints-breadcrumb-nav">
              <Link href="/artwork" className="prints-breadcrumb-link">
                Artwork
              </Link>
              <span className="prints-breadcrumb-separator">/</span>
              <span className="prints-breadcrumb-current">{parentName}</span>
            </nav>
          </div>

          <div className="prints-page-title-section">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="prints-page-title"
            >
              {title}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="prints-page-description"
            >
              {description}
            </motion.p>
          </div>

          <div className="prints-subcategories-grid">
            {subcategories.map((subcategory: Card, index) => (
              <motion.div
                key={subcategory.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="prints-subcategory-card"
                onMouseEnter={() => {
                  setHoveredSubcategory(subcategory.id)
                  setHoverImageIndex(0)
                  if (subcategory.hoverImages.length <= 1) return
                  const interval = setInterval(() => {
                    setHoverImageIndex((prev) =>
                      prev < subcategory.hoverImages.length - 1 ? prev + 1 : 0
                    )
                  }, 2000)
                  subcategory.interval = interval
                }}
                onMouseLeave={() => {
                  setHoveredSubcategory(null)
                  setHoverImageIndex(0)
                  if (subcategory.interval) {
                    clearInterval(subcategory.interval)
                  }
                }}
                onClick={() => {
                  window.location.href = `/artwork/${parentSlug}/${subcategory.slug}`
                }}
              >
                <div className="prints-subcategory-image-container">
                  <motion.img
                    src={
                      hoveredSubcategory === subcategory.id
                        ? (subcategory.hoverImages[hoverImageIndex] ?? subcategory.mainImage)
                        : subcategory.mainImage
                    }
                    alt={subcategory.name}
                    className="prints-subcategory-image"
                    animate={{
                      scale: hoveredSubcategory === subcategory.id ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.5 }}
                  />

                  {hoveredSubcategory === subcategory.id && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="prints-subcategory-hover-overlay"
                    >
                      <div className="prints-subcategory-hover-text">
                        <p className="prints-subcategory-hover-label">View Collection</p>
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="prints-subcategory-content">
                  <h3 className="prints-subcategory-name">{subcategory.name}</h3>
                  {subcategory.priceRange ? (
                    <p className="prints-subcategory-price">{subcategory.priceRange}</p>
                  ) : null}
                  <p className="prints-subcategory-description">{subcategory.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
