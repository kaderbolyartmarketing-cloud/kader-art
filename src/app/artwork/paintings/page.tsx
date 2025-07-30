'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../../components/header';
import Footer from '../../../components/footer';

// Sub-category data for paintings
const subCategories = [
  {
    id: 'animal-migrations',
    name: 'Animal Migrations',
    slug: 'animal-migrations',
    mainImage: '/images/paintings-animal-migrations.jpg',
    hoverImages: [
      '/images/paintings-animal-migrations-hover-1.jpg',
      '/images/paintings-animal-migrations-hover-2.jpg',
      '/images/paintings-animal-migrations-hover-3.jpg',
    ],
    description: 'Dynamic wildlife compositions'
  },
  {
    id: 'portraits',
    name: 'Portraits',
    slug: 'portraits',
    mainImage: '/images/paintings-portraits.jpg',
    hoverImages: [
      '/images/paintings-portraits-hover-1.jpg',
      '/images/paintings-portraits-hover-2.jpg',
      '/images/paintings-portraits-hover-3.jpg',
    ],
    description: 'Expressive human portraits'
  },
  {
    id: 'landscapes',
    name: 'Landscapes',
    slug: 'landscapes',
    mainImage: '/images/paintings-landscapes.jpg',
    hoverImages: [
      '/images/paintings-landscapes-hover-1.jpg',
      '/images/paintings-landscapes-hover-2.jpg',
      '/images/paintings-landscapes-hover-3.jpg',
    ],
    description: 'Natural and urban landscapes'
  },
  {
    id: 'abstracts',
    name: 'Abstracts',
    slug: 'abstracts',
    mainImage: '/images/paintings-abstracts.jpg',
    hoverImages: [
      '/images/paintings-abstracts-hover-1.jpg',
      '/images/paintings-abstracts-hover-2.jpg',
      '/images/paintings-abstracts-hover-3.jpg',
    ],
    description: 'Contemporary abstract works'
  },
];

export default function PaintingsPage() {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoverImageIndex, setHoverImageIndex] = useState(0);

  return (
    <div className="paintings-page">
      <Header />
      
      {/* Main Content */}
      <main className="paintings-page-main">
        <div className="paintings-page-container">
          {/* Breadcrumb */}
          <div className="paintings-breadcrumb">
            <nav className="paintings-breadcrumb-nav">
              <a href="/artwork" className="paintings-breadcrumb-link">Artwork</a>
              <span className="paintings-breadcrumb-separator">/</span>
              <span className="paintings-breadcrumb-current">Original Paintings</span>
            </nav>
          </div>

          {/* Page Title */}
          <div className="paintings-page-title-section">
            <h1 className="paintings-page-title">
              ORIGINAL PAINTINGS
            </h1>
            <p className="paintings-page-description">
              Explore our collection of hand-painted artworks across various themes and styles
            </p>
          </div>

          {/* Sub-Categories Grid */}
          <div className="paintings-subcategories-grid">
            {subCategories.map((category, index) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="paintings-subcategory-card"
                onMouseEnter={() => {
                  setHoveredCategory(category.id);
                  setHoverImageIndex(0);
                  // Start image rotation
                  const interval = setInterval(() => {
                    setHoverImageIndex(prev => 
                      prev < category.hoverImages.length - 1 ? prev + 1 : 0
                    );
                  }, 1000);
                  // Store interval for cleanup
                  (category as any).interval = interval;
                }}
                onMouseLeave={() => {
                  setHoveredCategory(null);
                  setHoverImageIndex(0);
                  // Clear interval
                  if ((category as any).interval) {
                    clearInterval((category as any).interval);
                  }
                }}
                onClick={() => {
                  window.location.href = `/artwork/paintings/${category.slug}`;
                }}
              >
                {/* Image Container */}
                <div className="paintings-subcategory-image-container">
                  <motion.img
                    src={hoveredCategory === category.id 
                      ? category.hoverImages[hoverImageIndex] 
                      : category.mainImage
                    }
                    alt={category.name}
                    className="paintings-subcategory-image"
                    animate={{
                      scale: hoveredCategory === category.id ? 1.05 : 1
                    }}
                    transition={{ duration: 0.3 }}
                  />
                  
                  {/* Hover Overlay */}
                  {hoveredCategory === category.id && (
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
                  )}
                </div>

                {/* Category Name */}
                <div className="paintings-subcategory-content">
                  <h3 className="paintings-subcategory-name">
                    {category.name}
                  </h3>
                  <p className="paintings-subcategory-description">
                    {category.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
} 