'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../../components/header';
import Footer from '../../../components/footer';

// Sub-category data for prints
const subCategories = [
  {
    id: 'animal-migrations',
    name: 'Animal Migrations',
    slug: 'animal-migrations',
    mainImage: '/images/prints-animal-migrations.jpg',
    hoverImages: [
      '/images/prints-animal-migrations-hover-1.jpg',
      '/images/prints-animal-migrations-hover-2.jpg',
      '/images/prints-animal-migrations-hover-3.jpg',
    ],
    description: 'Limited edition wildlife prints'
  },
  {
    id: 'portraits',
    name: 'Portraits',
    slug: 'portraits',
    mainImage: '/images/prints-portraits.jpg',
    hoverImages: [
      '/images/prints-portraits-hover-1.jpg',
      '/images/prints-portraits-hover-2.jpg',
      '/images/prints-portraits-hover-3.jpg',
    ],
    description: 'Expressive portrait prints'
  },
];

export default function PrintsPage() {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoverImageIndex, setHoverImageIndex] = useState(0);

  return (
    <div className="prints-page">
      <Header />
      
      {/* Main Content */}
      <main className="prints-page-main">
        <div className="prints-page-container">
          {/* Breadcrumb */}
          <div className="prints-breadcrumb">
            <nav className="prints-breadcrumb-nav">
              <a href="/artwork" className="prints-breadcrumb-link">Artwork</a>
              <span className="prints-breadcrumb-separator">/</span>
              <span className="prints-breadcrumb-current">Prints</span>
            </nav>
          </div>

          {/* Page Title */}
          <div className="prints-page-title-section">
            <h1 className="prints-page-title">
              PRINTS
            </h1>
            <p className="prints-page-description">
              Discover our collection of limited edition prints and reproductions
            </p>
          </div>

          {/* Sub-Categories Grid */}
          <div className="prints-subcategories-grid">
            {subCategories.map((category, index) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="prints-subcategory-card"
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
                  window.location.href = `/artwork/prints/${category.slug}`;
                }}
              >
                {/* Image Container */}
                <div className="prints-subcategory-image-container">
                  <motion.img
                    src={hoveredCategory === category.id 
                      ? category.hoverImages[hoverImageIndex] 
                      : category.mainImage
                    }
                    alt={category.name}
                    className="prints-subcategory-image"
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
                      className="prints-subcategory-hover-overlay"
                    >
                      <div className="prints-subcategory-hover-text">
                        <p className="prints-subcategory-hover-label">View Collection</p>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Category Name */}
                <div className="prints-subcategory-content">
                  <h3 className="prints-subcategory-name">
                    {category.name}
                  </h3>
                  <p className="prints-subcategory-description">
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