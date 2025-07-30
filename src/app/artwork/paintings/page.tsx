'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../../components/header';
import Footer from '../../../components/footer';

// Subcategory interface with interval property
interface Subcategory {
  id: string;
  name: string;
  slug: string;
  mainImage: string;
  hoverImages: string[];
  description: string;
  interval?: NodeJS.Timeout;
}

// Subcategory data
const subcategories: Subcategory[] = [
  {
    id: 'animal-migrations',
    name: 'Animal Migrations',
    slug: 'animal-migrations',
    mainImage: '/images/paintings/animal-migrations-1.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-2.jpg',
      '/images/paintings/animal-migrations-3.jpg',
      '/images/paintings/animal-migrations-4.jpg',
    ],
    description: 'Dynamic compositions capturing wildlife movement'
  },
  {
    id: 'portraits',
    name: 'Portraits',
    slug: 'portraits',
    mainImage: '/images/paintings/portraits-1.jpg',
    hoverImages: [
      '/images/paintings/portraits-2.jpg',
      '/images/paintings/portraits-3.jpg',
      '/images/paintings/portraits-4.jpg',
    ],
    description: 'Expressive human portraits and character studies'
  },
  {
    id: 'landscapes',
    name: 'Landscapes',
    slug: 'landscapes',
    mainImage: '/images/paintings/landscapes-1.jpg',
    hoverImages: [
      '/images/paintings/landscapes-2.jpg',
      '/images/paintings/landscapes-3.jpg',
      '/images/paintings/landscapes-4.jpg',
    ],
    description: 'Natural landscapes and environmental themes'
  },
  {
    id: 'abstracts',
    name: 'Abstracts',
    slug: 'abstracts',
    mainImage: '/images/paintings/abstracts-1.jpg',
    hoverImages: [
      '/images/paintings/abstracts-2.jpg',
      '/images/paintings/abstracts-3.jpg',
      '/images/paintings/abstracts-4.jpg',
    ],
    description: 'Abstract compositions and experimental forms'
  },
];

export default function PaintingsPage() {
  const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null);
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

          {/* Subcategories Grid */}
          <div className="paintings-subcategories-grid">
            {subcategories.map((subcategory, index) => (
              <motion.div
                key={subcategory.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="paintings-subcategory-card"
                onMouseEnter={() => {
                  setHoveredSubcategory(subcategory.id);
                  setHoverImageIndex(0);
                  // Start image rotation
                  const interval = setInterval(() => {
                    setHoverImageIndex(prev => 
                      prev < subcategory.hoverImages.length - 1 ? prev + 1 : 0
                    );
                  }, 2000);
                  // Store interval for cleanup
                  subcategory.interval = interval;
                }}
                onMouseLeave={() => {
                  setHoveredSubcategory(null);
                  setHoverImageIndex(0);
                  // Clear interval
                  if (subcategory.interval) {
                    clearInterval(subcategory.interval);
                  }
                }}
                onClick={() => {
                  window.location.href = `/artwork/paintings/${subcategory.slug}`;
                }}
              >
                {/* Image Container */}
                <div className="paintings-subcategory-image-container">
                  <motion.img
                    src={hoveredSubcategory === subcategory.id 
                      ? subcategory.hoverImages[hoverImageIndex] 
                      : subcategory.mainImage
                    }
                    alt={subcategory.name}
                    className="paintings-subcategory-image"
                    animate={{
                      scale: hoveredSubcategory === subcategory.id ? 1.05 : 1
                    }}
                    transition={{ duration: 0.5 }}
                  />
                  
                  {/* Hover Overlay */}
                  {hoveredSubcategory === subcategory.id && (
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

                {/* Subcategory Name */}
                <div className="paintings-subcategory-content">
                  <h3 className="paintings-subcategory-name">
                    {subcategory.name}
                  </h3>
                  <p className="paintings-subcategory-description">
                    {subcategory.description}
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