'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../components/header';
import Footer from '../../components/footer';

// Category interface with interval property
interface Category {
  id: string;
  name: string;
  slug: string;
  mainImage: string;
  hoverImages: string[];
  description: string;
  interval?: NodeJS.Timeout;
}

// Category data with existing images as placeholders
const categories: Category[] = [
  {
    id: 'paintings',
    name: 'Original Paintings',
    slug: 'paintings',
    mainImage: `/images/original-artwork.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-2.jpg?t=${Date.now()}`,
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
    ],
    description: 'Unique hand-painted artworks'
  },
  {
    id: 'prints',
    name: 'Prints',
    slug: 'prints',
    mainImage: `/images/print-artwork.png?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
    ],
    description: 'Limited edition prints'
  },
  {
    id: 'textiles',
    name: 'Textiles / Mudcloths',
    slug: 'textiles',
    mainImage: `/images/kader-bg-3.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
    ],
    description: 'Handcrafted textile artworks'
  },
  {
    id: 'furniture',
    name: 'Furniture',
    slug: 'furniture',
    mainImage: `/images/furniture-artwork.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
      `/images/kader-bg-1.jpg?t=${Date.now()}`,
    ],
    description: 'Furniture pieces'
  },
  {
    id: 'pottery',
    name: 'Pottery',
    slug: 'pottery',
    mainImage: `/images/kader-bg-4.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
      `/images/kader-bg-1.jpg?t=${Date.now()}`,
    ],
    description: 'Ceramic and pottery pieces'
  },
];

export default function ArtworkPage() {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoverImageIndex, setHoverImageIndex] = useState(0);

  return (
    <div className="artwork-page">
      <Header />
      
      {/* Main Content - Properly spaced from header */}
      <main className="artwork-page-main">
        <div className="artwork-page-container">
          {/* Page Title */}
          <div className="artwork-page-title-section">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="artwork-page-title"
            >
              ARTWORK
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="artwork-page-description"
            >
              Explore our collection of contemporary artworks and unique pieces
            </motion.p>
          </div>

          {/* Categories Grid - Perfectly centered */}
          <div className="artwork-categories-container">
            <div className="artwork-categories-grid">
              {categories.map((category, index) => (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="artwork-category-card"
                  onMouseEnter={() => {
                    setHoveredCategory(category.id);
                    setHoverImageIndex(0);
                    // Start image rotation
                    const interval = setInterval(() => {
                      setHoverImageIndex(prev => 
                        prev < category.hoverImages.length - 1 ? prev + 1 : 0
                      );
                    }, 2000);
                    // Store interval for cleanup
                    category.interval = interval;
                  }}
                  onMouseLeave={() => {
                    setHoveredCategory(null);
                    setHoverImageIndex(0);
                    // Clear interval
                    if (category.interval) {
                      clearInterval(category.interval);
                    }
                  }}
                  onClick={() => {
                    window.location.href = `/artwork/${category.slug}`;
                  }}
                >
                  {/* Image Container */}
                  <div className="artwork-category-image-container">
                    <motion.img
                      src={hoveredCategory === category.id 
                        ? category.hoverImages[hoverImageIndex] 
                        : category.mainImage
                      }
                      alt={category.name}
                      className="artwork-category-image"
                      animate={{
                        scale: hoveredCategory === category.id ? 1.05 : 1
                      }}
                      transition={{ duration: 0.5 }}
                    />
                    
                    {/* Hover Overlay */}
                    {hoveredCategory === category.id && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="artwork-category-hover-overlay"
                      >
                        <div className="artwork-category-hover-text">
                          <p className="artwork-category-hover-label">View Collection</p>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Category Name */}
                  <div className="artwork-category-content">
                    <h3 className="artwork-category-name">
                      {category.name}
                    </h3>
                    <p className="artwork-category-description">
                      {category.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
} 