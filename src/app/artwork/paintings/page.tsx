'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../../components/header';
import Footer from '../../../components/footer';

// Subcategory data
const subcategories = [
  {
    id: 'animal-migrations',
    name: 'Animal Migrations',
    slug: 'animal-migrations',
    mainImage: `/images/kader-bg-1.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-2.jpg?t=${Date.now()}`,
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
    ],
    description: 'Dynamic compositions capturing wildlife movement'
  },
  {
    id: 'portraits',
    name: 'Portraits',
    slug: 'portraits',
    mainImage: `/images/kader-bg-2.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
    ],
    description: 'Expressive human character studies'
  },
  {
    id: 'landscapes',
    name: 'Landscapes',
    slug: 'landscapes',
    mainImage: `/images/kader-bg-3.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
    ],
    description: 'Natural environments and scenic vistas'
  },
  {
    id: 'abstracts',
    name: 'Abstracts',
    slug: 'abstracts',
    mainImage: `/images/kader-bg-4.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
      `/images/kader-bg-1.jpg?t=${Date.now()}`,
    ],
    description: 'Non-representational artistic expressions'
  },
];

interface Subcategory {
  id: string;
  name: string;
  slug: string;
  mainImage: string;
  hoverImages: string[];
  description: string;
  interval?: NodeJS.Timeout;
}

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
              Unique hand-painted artworks exploring themes of nature, humanity, and expression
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
                  (subcategory as Subcategory).interval = interval;
                }}
                onMouseLeave={() => {
                  setHoveredSubcategory(null);
                  setHoverImageIndex(0);
                  // Clear interval
                  if ((subcategory as Subcategory).interval) {
                    clearInterval((subcategory as Subcategory).interval);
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

                {/* Subcategory Content */}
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