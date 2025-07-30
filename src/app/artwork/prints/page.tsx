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

// Subcategory data for prints
const subcategories: Subcategory[] = [
  {
    id: 'animal-migrations',
    name: 'Animal Migrations',
    slug: 'animal-migrations',
    mainImage: '/images/prints/animal-migrations-1.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-2.jpg',
      '/images/prints/animal-migrations-3.jpg',
      '/images/prints/animal-migrations-4.jpg',
    ],
    description: 'Limited edition prints of wildlife compositions'
  },
  {
    id: 'portraits',
    name: 'Portraits',
    slug: 'portraits',
    mainImage: '/images/prints/portraits-1.jpg',
    hoverImages: [
      '/images/prints/portraits-2.jpg',
      '/images/prints/portraits-3.jpg',
      '/images/prints/portraits-4.jpg',
    ],
    description: 'Reproductions of expressive portrait works'
  },
];

export default function PrintsPage() {
  const [hoveredSubcategory, setHoveredSubcategory] = useState<string | null>(null);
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
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="prints-page-title"
            >
              PRINTS
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="prints-page-description"
            >
              Discover our collection of limited edition prints and reproductions
            </motion.p>
          </div>

          {/* Subcategories Grid */}
          <div className="prints-subcategories-grid">
            {subcategories.map((subcategory, index) => (
              <motion.div
                key={subcategory.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="prints-subcategory-card"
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
                  window.location.href = `/artwork/prints/${subcategory.slug}`;
                }}
              >
                {/* Image Container */}
                <div className="prints-subcategory-image-container">
                  <motion.img
                    src={hoveredSubcategory === subcategory.id 
                      ? subcategory.hoverImages[hoverImageIndex] 
                      : subcategory.mainImage
                    }
                    alt={subcategory.name}
                    className="prints-subcategory-image"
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
                      className="prints-subcategory-hover-overlay"
                    >
                      <div className="prints-subcategory-hover-text">
                        <p className="prints-subcategory-hover-label">View Collection</p>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Subcategory Name */}
                <div className="prints-subcategory-content">
                  <h3 className="prints-subcategory-name">
                    {subcategory.name}
                  </h3>
                  <p className="prints-subcategory-description">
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