'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import Header from '@/components/header'
import Footer from '@/components/footer'
import type { SubcategoryHubCard } from '@/lib/storefront/load-subcategory-hub'

interface PaintingsHubClientProps {
  subcategories: SubcategoryHubCard[]
}

export default function PaintingsHubClient({ subcategories }: PaintingsHubClientProps) {
  const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null)
  const [hoverImageIndex, setHoverImageIndex] = useState(0)
  const intervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({})

  const clearRotation = (id: string) => {
    const interval = intervalsRef.current[id]
    if (interval) {
      clearInterval(interval)
      delete intervalsRef.current[id]
    }
  }

  return (
    <div className="paintings-page">
      <Header />

      <main className="paintings-page-main">
        <div className="paintings-page-container">
          <div className="paintings-breadcrumb">
            <nav className="paintings-breadcrumb-nav">
              <Link href="/artwork" className="paintings-breadcrumb-link">
                Artwork
              </Link>
              <span className="paintings-breadcrumb-separator">/</span>
              <span className="paintings-breadcrumb-current">Original Paintings</span>
            </nav>
          </div>

          <div className="paintings-page-title-section">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="paintings-page-title"
            >
              ORIGINAL PAINTINGS
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="paintings-page-description"
            >
              Explore our collection of unique hand-painted artworks
            </motion.p>
          </div>

          <div className="paintings-subcategories-grid">
            {subcategories.map((subcategory, index) => (
              <motion.div
                key={subcategory.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="paintings-subcategory-card"
                onMouseEnter={() => {
                  setHoveredSubcategory(subcategory.id)
                  setHoverImageIndex(0)
                  if (subcategory.hoverImages.length <= 1) return
                  clearRotation(subcategory.id)
                  intervalsRef.current[subcategory.id] = setInterval(() => {
                    setHoverImageIndex((prev) =>
                      prev < subcategory.hoverImages.length - 1 ? prev + 1 : 0
                    )
                  }, 2000)
                }}
                onMouseLeave={() => {
                  setHoveredSubcategory(null)
                  setHoverImageIndex(0)
                  clearRotation(subcategory.id)
                }}
                onClick={() => {
                  window.location.href = `/artwork/paintings/${subcategory.slug}`
                }}
              >
                <div className="paintings-subcategory-image-container">
                  <motion.img
                    src={
                      hoveredSubcategory === subcategory.id
                        ? subcategory.hoverImages[hoverImageIndex] ?? subcategory.mainImage
                        : subcategory.mainImage
                    }
                    alt={subcategory.name}
                    className="paintings-subcategory-image"
                    animate={{
                      scale: hoveredSubcategory === subcategory.id ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.5 }}
                  />

                  {hoveredSubcategory === subcategory.id ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="paintings-subcategory-hover-overlay"
                    >
                      <div className="paintings-subcategory-hover-text">
                        <p className="paintings-subcategory-hover-label">View Collection</p>
                      </div>
                    </motion.div>
                  ) : null}
                </div>

                <div className="paintings-subcategory-content">
                  <h3 className="paintings-subcategory-name">{subcategory.name}</h3>
                  {subcategory.priceRange ? (
                    <p className="paintings-subcategory-price">{subcategory.priceRange}</p>
                  ) : null}
                  <p className="paintings-subcategory-description">{subcategory.description}</p>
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
