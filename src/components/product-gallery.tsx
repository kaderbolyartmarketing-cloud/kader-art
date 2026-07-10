'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { GalleryProduct } from '@/lib/storefront/gallery-product';
import Header from './header';
import Footer from './footer';

export type { GalleryProduct };

// ProductGallery props interface
interface ProductGalleryProps {
  title: string;
  description: string;
  products: GalleryProduct[];
  breadcrumbPath: {
    artwork: string;
    category: string;
    subcategory: string;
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
  const [hoveredProduct, setHoveredProduct] = useState<string | number | null>(null);
  const [hoverImageIndex, setHoverImageIndex] = useState(0);

  const productKey = (p: GalleryProduct) => String(p.slug ?? p.id);
  const detailPath = (p: GalleryProduct) => `${baseUrl}/${p.slug ?? p.id}`;

  return (
    <div className="animal-migrations-page">
      <Header />
      
      {/* Main Content */}
      <main className="animal-migrations-page-main">
        <div className="animal-migrations-page-container">
          {/* Breadcrumb */}
          <div className="animal-migrations-breadcrumb">
            <nav className="animal-migrations-breadcrumb-nav">
              <Link href="/artwork" className="animal-migrations-breadcrumb-link">{breadcrumbPath.artwork}</Link>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <Link href={`/artwork/${baseUrl.split('/')[2]}`} className="animal-migrations-breadcrumb-link">{breadcrumbPath.category}</Link>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <span className="animal-migrations-breadcrumb-current">{breadcrumbPath.current}</span>
            </nav>
          </div>

          {/* Page Title */}
          <div className="animal-migrations-page-title-section">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="animal-migrations-page-title"
            >
              {title}
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="animal-migrations-page-description"
            >
              {description}
            </motion.p>
          </div>

          {/* Products Grid */}
          <div className="animal-migrations-products-grid">
            {products.length === 0 ? (
              <p className="animal-migrations-page-description" style={{ gridColumn: '1 / -1' }}>
                No pieces in this collection yet. Check back soon.
              </p>
            ) : null}
            {products.map((product, index) => (
              <motion.div
                key={productKey(product)}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="animal-migrations-product-card"
                onMouseEnter={() => {
                  setHoveredProduct(product.slug ?? product.id);
                  setHoverImageIndex(0);
                  if (product.hoverImages.length <= 1) return;
                  const interval = setInterval(() => {
                    setHoverImageIndex((prev) =>
                      prev < product.hoverImages.length - 1 ? prev + 1 : 0
                    );
                  }, 2000);
                  product.interval = interval;
                }}
                onMouseLeave={() => {
                  setHoveredProduct(null);
                  setHoverImageIndex(0);
                  if (product.interval) {
                    clearInterval(product.interval);
                  }
                }}
                onClick={() => {
                  window.location.href = detailPath(product);
                }}
              >
                {/* Image Container */}
                <div className="animal-migrations-product-image-container">
                  <motion.img
                    src={
                      hoveredProduct === (product.slug ?? product.id)
                        ? product.hoverImages[hoverImageIndex] ?? product.mainImage
                        : product.mainImage
                    }
                    alt={product.name}
                    className="animal-migrations-product-image"
                    animate={{
                      scale: hoveredProduct === (product.slug ?? product.id) ? 1.05 : 1,
                    }}
                    transition={{ duration: 0.5 }}
                  />
                  
                  {/* Hover Overlay */}
                  {hoveredProduct === (product.slug ?? product.id) && (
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
                  {product.price ? (
                    <p className="animal-migrations-product-price">{product.price}</p>
                  ) : null}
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