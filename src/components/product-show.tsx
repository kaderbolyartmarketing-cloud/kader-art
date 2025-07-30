'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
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
  isPrint: boolean;
  printOptions?: {
    canvas: {
      fullFrame: string[];
      scrollFrame: string[];
      noFrame: string[];
    };
    paper: {
      fullFrame: string[];
      scrollFrame: string[];
      noFrame: string[];
    };
  };
}

interface ProductShowProps {
  product: Product;
  breadcrumbPath: {
    artwork: string;
    category: string;
    subcategory: string;
    current: string;
  };
  baseUrl: string;
}

export default function ProductShow({
  product,
  breadcrumbPath
}: ProductShowProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPrintOption, setSelectedPrintOption] = useState<'canvas' | 'paper' | null>(null);
  const [selectedFrameType, setSelectedFrameType] = useState<'fullFrame' | 'scrollFrame' | 'noFrame' | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [currentPrice, setCurrentPrice] = useState(product.price);

  const handlePrintOptionSelect = (option: 'canvas' | 'paper') => {
    setSelectedPrintOption(option);
    setSelectedFrameType(null);
    setSelectedSize(null);
    updatePrice(option, null, null);
  };

  const handleFrameTypeSelect = (frameType: 'fullFrame' | 'scrollFrame' | 'noFrame') => {
    setSelectedFrameType(frameType);
    setSelectedSize(null);
    updatePrice(selectedPrintOption, frameType, null);
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    updatePrice(selectedPrintOption, selectedFrameType, size);
  };

  const updatePrice = (printOption: 'canvas' | 'paper' | null, frameType: 'fullFrame' | 'scrollFrame' | 'noFrame' | null, size: string | null) => {
    if (!printOption || !frameType || !size) return;

    let basePrice = 200; // Base price for prints
    let multiplier = 1;

    // Material multiplier
    if (printOption === 'canvas') multiplier *= 1.2;
    if (printOption === 'paper') multiplier *= 1.0;

    // Frame type multiplier
    if (frameType === 'fullFrame') multiplier *= 1.3;
    if (frameType === 'scrollFrame') multiplier *= 1.1;
    if (frameType === 'noFrame') multiplier *= 1.0;

    // Size multiplier (simplified)
    if (size.includes('Large')) multiplier *= 1.4;
    else if (size.includes('Medium')) multiplier *= 1.2;
    else if (size.includes('Small')) multiplier *= 1.0;
    else if (size.includes('Extra Large')) multiplier *= 1.6;

    const newPrice = Math.round(basePrice * multiplier);
    setCurrentPrice(`$${newPrice}`);
  };

  const getAvailableSizes = () => {
    if (!selectedPrintOption || !selectedFrameType || !product.printOptions) return [];
    return product.printOptions[selectedPrintOption][selectedFrameType] || [];
  };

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
              <a href={`/artwork/${breadcrumbPath.category.toLowerCase()}`} className="animal-migrations-breadcrumb-link">{breadcrumbPath.category}</a>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <a href={`/artwork/${breadcrumbPath.category.toLowerCase()}/${breadcrumbPath.subcategory.toLowerCase()}`} className="animal-migrations-breadcrumb-link">{breadcrumbPath.subcategory}</a>
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <span className="animal-migrations-breadcrumb-current">{breadcrumbPath.current}</span>
            </nav>
          </div>

          {/* Product Details */}
          <div className="product-show-container">
            {/* Image Gallery */}
            <div className="product-show-gallery">
              <div className="product-show-main-image">
                <Image 
                  src={product.hoverImages[currentImageIndex] || product.mainImage}
                  alt={product.name}
                  width={600}
                  height={750}
                  className="product-show-image"
                />
              </div>
              
              {/* Thumbnails */}
              <div className="product-show-thumbnails">
                {product.hoverImages.map((image, index) => (
                  <div
                    key={index}
                    className={`product-show-thumbnail ${index === currentImageIndex ? 'active' : ''}`}
                    onClick={() => setCurrentImageIndex(index)}
                  >
                    <Image 
                      src={image} 
                      alt={`${product.name} view ${index + 1}`}
                      width={64}
                      height={64}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Product Info */}
            <div className="product-show-info">
              <h1 className="product-show-title">{product.name}</h1>
              
              {/* Print Options (only for prints) */}
              {product.isPrint && product.printOptions && (
                <div className="product-show-print-options">
                  <h2 className="product-show-section-title">Print Options</h2>
                  
                  {/* Material Selection */}
                  <div className="product-show-option-group">
                    <h3 className="product-show-option-title">Material</h3>
                    <div className="product-show-option-buttons">
                      <button
                        className={`product-show-option-button ${selectedPrintOption === 'canvas' ? 'selected' : ''}`}
                        onClick={() => handlePrintOptionSelect('canvas')}
                      >
                        <span className="product-show-option-icon">🎨</span>
                        Canvas
                      </button>
                      <button
                        className={`product-show-option-button ${selectedPrintOption === 'paper' ? 'selected' : ''}`}
                        onClick={() => handlePrintOptionSelect('paper')}
                      >
                        <span className="product-show-option-icon">📄</span>
                        Paper
                      </button>
                    </div>
                  </div>

                  {/* Frame Type Selection */}
                  <AnimatePresence>
                    {selectedPrintOption && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="product-show-option-group"
                      >
                        <h3 className="product-show-option-title">Frame Type</h3>
                        <div className="product-show-option-buttons">
                          <button
                            className={`product-show-option-button ${selectedFrameType === 'fullFrame' ? 'selected' : ''}`}
                            onClick={() => handleFrameTypeSelect('fullFrame')}
                          >
                            Full Frame
                          </button>
                          <button
                            className={`product-show-option-button ${selectedFrameType === 'scrollFrame' ? 'selected' : ''}`}
                            onClick={() => handleFrameTypeSelect('scrollFrame')}
                          >
                            Scroll Frame
                          </button>
                          <button
                            className={`product-show-option-button ${selectedFrameType === 'noFrame' ? 'selected' : ''}`}
                            onClick={() => handleFrameTypeSelect('noFrame')}
                          >
                            No Frame
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Size Selection */}
                  <AnimatePresence>
                    {selectedFrameType && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="product-show-option-group"
                      >
                        <h3 className="product-show-option-title">Size</h3>
                        <div className="product-show-option-buttons">
                          {getAvailableSizes().map((size) => (
                            <button
                              key={size}
                              className={`product-show-option-button ${selectedSize === size ? 'selected' : ''}`}
                              onClick={() => handleSizeSelect(size)}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Product Details */}
              <div className="product-show-details">
                <h2 className="product-show-section-title">Details</h2>
                <div className="product-show-detail-row">
                  <span className="product-show-detail-label">Dimensions:</span>
                  <span className="product-show-detail-value">{product.dimensions}</span>
                </div>
                <div className="product-show-detail-row">
                  <span className="product-show-detail-label">Medium:</span>
                  <span className="product-show-detail-value">{product.medium}</span>
                </div>
                <div className="product-show-detail-row">
                  <span className="product-show-detail-label">Year:</span>
                  <span className="product-show-detail-value">{product.year}</span>
                </div>
              </div>

              {/* Description */}
              <div className="product-show-description">
                <h2 className="product-show-section-title">Description</h2>
                <p>{product.description}</p>
              </div>

              {/* Purchase Section */}
              <div className="product-show-purchase">
                <div className="product-show-price">
                  <span className="product-show-price-label">Price:</span>
                  <span className="product-show-price-value">{currentPrice}</span>
                </div>
                <button className="product-show-purchase-button">
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
} 