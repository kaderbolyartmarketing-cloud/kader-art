'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from './header';
import Footer from './footer';

interface Product {
  id: number;
  name: string;
  price: string;
  mainImage: string;
  hoverImages: string[];
  dimensions: string;
  medium: string;
  year: string;
  description: string;
}

interface ProductGalleryProps {
  title: string;
  description: string;
  products: Product[];
  breadcrumbPath: {
    artwork: string;
    paintings: string;
    current: string;
  };
  baseUrl: string;
}

export default function ProductGallery({ 
  title, 
  description, 
  products, 
  breadcrumbPath,
  baseUrl 
}: ProductGalleryProps) {
  const [hoveredProduct, setHoveredProduct] = useState<number | null>(null);
  const [hoverImageIndex, setHoverImageIndex] = useState(0);

  return (
    <div className="animal-migrations-page">
      <Header />
      
      {/* Main Content */}
      <main className="animal-migrations-page-main">
        <div className="animal-migrations-page-container">
          {/* Breadcrumb */}
          <div className="animal-migrations-breadcrumb">
            <nav className="animal-migrations-breadcrumb-nav">
              <a href="/artwork" className="animal-migrations-breadcrumb-link">{breadcrumbPath.artwork}</a>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <a href="/artwork/paintings" className="animal-migrations-breadcrumb-link">{breadcrumbPath.paintings}</a>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <span className="animal-migrations-breadcrumb-current">{breadcrumbPath.current}</span>
            </nav>
          </div>

          {/* Page Title */}
          <div className="animal-migrations-page-title-section">
            <h1 className="animal-migrations-page-title">
              {title}
            </h1>
            <p className="animal-migrations-page-description">
              {description}
            </p>
          </div>

          {/* Products Grid */}
          <div className="animal-migrations-products-grid">
            {products.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="animal-migrations-product-card"
                onMouseEnter={() => {
                  setHoveredProduct(product.id);
                  setHoverImageIndex(0);
                  // Start image rotation
                  const interval = setInterval(() => {
                    setHoverImageIndex(prev => 
                      prev < product.hoverImages.length - 1 ? prev + 1 : 0
                    );
                  }, 1000);
                  // Store interval for cleanup
                  (product as any).interval = interval;
                }}
                onMouseLeave={() => {
                  setHoveredProduct(null);
                  setHoverImageIndex(0);
                  // Clear interval
                  if ((product as any).interval) {
                    clearInterval((product as any).interval);
                  }
                }}
                onClick={() => {
                  window.location.href = `${baseUrl}/${product.id}`;
                }}
              >
                {/* Image Container */}
                <div className="animal-migrations-product-image-container">
                  <motion.img
                    src={hoveredProduct === product.id 
                      ? product.hoverImages[hoverImageIndex] 
                      : product.mainImage
                    }
                    alt={product.name}
                    className="animal-migrations-product-image"
                    animate={{
                      scale: hoveredProduct === product.id ? 1.05 : 1
                    }}
                    transition={{ duration: 0.3 }}
                  />
                  
                  {/* Hover Overlay */}
                  {hoveredProduct === product.id && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="animal-migrations-product-hover-overlay"
                    >
                      <div className="animal-migrations-product-hover-text">
                        <p className="animal-migrations-product-hover-label">View Details</p>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Product Info */}
                <div className="animal-migrations-product-content">
                  <h3 className="animal-migrations-product-name">
                    {product.name}
                  </h3>
                  <p className="animal-migrations-product-details">
                    {product.dimensions} • {product.medium} • {product.year}
                  </p>
                  <p className="animal-migrations-product-price">
                    {product.price}
                  </p>
                  <p className="animal-migrations-product-description">
                    {product.description}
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