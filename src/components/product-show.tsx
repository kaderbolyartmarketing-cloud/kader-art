'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import Header from './header';
import Footer from './footer';
import { useCart } from '../lib/contexts/CartContext';
import { lookupPrintPriceCents, printPriceRangeCents, formatPrintPriceRangeLabel } from '@/lib/products/print-pricing';
import type { PrintPricePayload } from '@/lib/products/print-pricing';
import {
  buildBundleCartItemId,
  formatBundleCartLineSuffix,
  getAvailableFramesForEdition,
  getAvailablePrintMaterialsForBundle,
  getEditionLabel,
  getPanelLabel,
  lookupPrintPriceCentsForEdition,
  materialHasSizesInEdition,
  printBundlePriceRangeCents,
  resolveBundleDisplayImage,
  resolveDefaultPreviewSizeId,
  resolveEditionPrintOptions,
  sortPanels,
  type PrintBundleConfig,
  type PrintEditionKey,
} from '@/lib/products/print-bundle';
import {
  getAvailableFrameTypes,
  getAvailablePrintMaterials,
  getFrameTypeLabel,
  type PrintFrameKey,
  type PrintFrameOrder,
  type PrintMaterialKey,
} from '@/lib/products/print-options-availability';
import {
  resolveSizeDisplay,
  resolveSizeInches,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes';

export interface Product {
  id: string | number;
  name: string;
  price: string;
  mainImage: string;
  hoverImages: string[];
  dimensions: string;
  medium: string;
  year: string;
  description: string;
  isPrint?: boolean;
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
  /** Per configuration (cents), from `products.metadata.printPrices`. */
  printPrices?: PrintPricePayload;
  /** Pair / Individual bundle when `metadata.printBundle.enabled`. */
  printBundle?: PrintBundleConfig;
  printFrameOrder?: PrintFrameOrder;
  /** Primary variant cents from DB; avoids lossy rounding on `price` string. */
  variantPriceCents?: number;
  /** When loaded from Supabase catalog */
  dbProductId?: string;
  dbVariantId?: string;
  variantSku?: string;
}

interface ProductShowProps {
  product: Product;
  printSizeCatalog?: PrintSizeDefinition[];
  breadcrumbPath: {
    artwork: string;
    category: string;
    /** URL segment for category, e.g. paintings — used for /artwork/{slug} links */
    categorySlug?: string;
    subcategory?: string;
    subcategorySlug?: string;
    current: string;
  };
}

export default function ProductShow({
  product,
  printSizeCatalog = [],
  breadcrumbPath
}: ProductShowProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPrintOption, setSelectedPrintOption] = useState<PrintMaterialKey | null>(null);
  const [selectedEdition, setSelectedEdition] = useState<PrintEditionKey | null>(null);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(null);
  const [selectedFrameType, setSelectedFrameType] = useState<PrintFrameKey | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const { addItem, setIsOpen } = useCart();

  const bundleEnabled = Boolean(product.isPrint && product.printBundle?.enabled && product.printBundle);
  const activeBundle = bundleEnabled ? product.printBundle! : null;
  const parseDisplayPriceToCents = (priceLabel: string): number => {
    const match = priceLabel.match(/[\d,]+(?:\.\d{1,2})?/);
    if (!match) return 0;
    const value = Number(match[0].replace(/,/g, ''));
    if (!Number.isFinite(value)) return 0;
    return Math.round(value * 100);
  };

  const formatCentsToDisplayPrice = (amountCents: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amountCents / 100);
  };

  const basePriceCents = useMemo(
    () => product.variantPriceCents ?? parseDisplayPriceToCents(product.price),
    [product.variantPriceCents, product.price]
  );

  const activePrintOptions = useMemo(() => {
    if (activeBundle && selectedEdition) {
      return resolveEditionPrintOptions(activeBundle, selectedEdition);
    }
    return product.printOptions;
  }, [activeBundle, selectedEdition, product.printOptions]);

  const selectionComplete = useMemo(() => {
    if (!product.isPrint) return true;
    if (!selectedPrintOption) return false;
    if (bundleEnabled) {
      if (!selectedEdition) return false;
      if (selectedEdition === 'individual' && !selectedPanelId) return false;
    }
    return Boolean(selectedFrameType && selectedSize);
  }, [
    product.isPrint,
    bundleEnabled,
    selectedPrintOption,
    selectedEdition,
    selectedPanelId,
    selectedFrameType,
    selectedSize,
  ]);

  const currentPriceCents = useMemo(() => {
    if (
      product.isPrint &&
      activeBundle &&
      selectedEdition &&
      selectedPrintOption &&
      selectedFrameType &&
      selectedSize
    ) {
      const cents = lookupPrintPriceCentsForEdition(
        activeBundle,
        selectedEdition,
        selectedPrintOption,
        selectedFrameType,
        selectedSize,
        printSizeCatalog
      );
      if (typeof cents === 'number') return cents;
    }

    if (
      product.isPrint &&
      product.printPrices &&
      selectedPrintOption &&
      selectedFrameType &&
      selectedSize
    ) {
      const cents = lookupPrintPriceCents(
        product.printPrices,
        selectedPrintOption,
        selectedFrameType,
        selectedSize,
        printSizeCatalog
      );
      if (typeof cents === 'number') return cents;
    }

    // Legacy: no metadata.printPrices (or missing key) — approximate modifiers on base variant.
    let multiplier = 1;
    if (selectedPrintOption === 'canvas') multiplier *= 1.2;
    if (selectedFrameType === 'fullFrame') multiplier *= 1.3;
    else if (selectedFrameType === 'scrollFrame') multiplier *= 1.1;

    if (selectedSize?.includes('Large')) multiplier *= 1.4;
    else if (selectedSize?.includes('Medium')) multiplier *= 1.2;

    return Math.round(basePriceCents * multiplier);
  }, [
    basePriceCents,
    product.isPrint,
    product.printPrices,
    activeBundle,
    selectedEdition,
    selectedPrintOption,
    selectedFrameType,
    selectedSize,
  ]);

  const printPriceRange = useMemo(() => {
    if (!product.isPrint) return null;
    if (activeBundle) return printBundlePriceRangeCents(activeBundle);
    return printPriceRangeCents(product.printPrices);
  }, [product.isPrint, activeBundle, product.printPrices]);

  const currentPriceDisplay = useMemo(() => {
    if (product.isPrint && printPriceRange && !selectionComplete) {
      return formatPrintPriceRangeLabel(printPriceRange);
    }
    return formatCentsToDisplayPrice(currentPriceCents);
  }, [product.isPrint, printPriceRange, selectionComplete, currentPriceCents]);


  const sideAwareMainImage = useMemo(
    () =>
      resolveBundleDisplayImage({
        bundle: activeBundle,
        edition: selectedEdition,
        panelId: selectedPanelId,
        fallbackUrl: product.mainImage,
      }),
    [activeBundle, selectedEdition, selectedPanelId, product.mainImage]
  );

  const allImages = useMemo(
    () => [sideAwareMainImage, ...product.hoverImages.filter(Boolean)],
    [sideAwareMainImage, product.hoverImages]
  );

  useEffect(() => {
    if (currentImageIndex >= allImages.length) {
      setCurrentImageIndex(0);
    }
  }, [allImages.length, currentImageIndex]);

  useEffect(() => {
    if (bundleEnabled) {
      setCurrentImageIndex(0);
    }
  }, [bundleEnabled, selectedEdition, selectedPanelId]);

  const availableMaterials = useMemo(() => {
    if (activeBundle) return getAvailablePrintMaterialsForBundle(activeBundle);
    return getAvailablePrintMaterials(product.printOptions);
  }, [activeBundle, product.printOptions]);

  const availableEditions = useMemo((): PrintEditionKey[] => {
    if (!activeBundle || !selectedPrintOption) return [];
    const editions: PrintEditionKey[] = [];
    if (materialHasSizesInEdition(activeBundle, 'pair', selectedPrintOption)) editions.push('pair');
    if (materialHasSizesInEdition(activeBundle, 'individual', selectedPrintOption)) {
      editions.push('individual');
    }
    return editions;
  }, [activeBundle, selectedPrintOption]);

  const availableFrameTypes = useMemo(() => {
    if (!selectedPrintOption) return [];
    if (activeBundle && selectedEdition) {
      return getAvailableFramesForEdition(activeBundle, selectedEdition, selectedPrintOption);
    }
    return getAvailableFrameTypes(activePrintOptions, selectedPrintOption, product.printFrameOrder);
  }, [activeBundle, selectedEdition, selectedPrintOption, activePrintOptions, product.printFrameOrder]);

  const showPanelSelection =
    bundleEnabled && selectedEdition === 'individual' && Boolean(selectedPrintOption);

  const showFrameSelection = useMemo(() => {
    if (!selectedPrintOption) return false;
    if (bundleEnabled) {
      if (!selectedEdition) return false;
      if (selectedEdition === 'individual' && !selectedPanelId) return false;
      return availableFrameTypes.length > 0;
    }
    return availableFrameTypes.length > 0;
  }, [
    selectedPrintOption,
    bundleEnabled,
    selectedEdition,
    selectedPanelId,
    availableFrameTypes.length,
  ]);

  // Clear invalid selections when catalog data changes; do not auto-select material or frame.
  useEffect(() => {
    if (!product.isPrint) return;

    if (selectedPrintOption && !availableMaterials.includes(selectedPrintOption)) {
      setSelectedPrintOption(null);
      setSelectedEdition(null);
      setSelectedPanelId(null);
      setSelectedFrameType(null);
      setSelectedSize(null);
      return;
    }

    if (!selectedPrintOption) return;

    if (selectedEdition && !availableEditions.includes(selectedEdition)) {
      setSelectedEdition(null);
      setSelectedPanelId(null);
      setSelectedFrameType(null);
      setSelectedSize(null);
      return;
    }

    if (selectedFrameType && !availableFrameTypes.includes(selectedFrameType)) {
      setSelectedFrameType(null);
      setSelectedSize(null);
    }
  }, [
    product.isPrint,
    availableMaterials,
    availableEditions,
    availableFrameTypes,
    selectedPrintOption,
    selectedEdition,
    selectedFrameType,
  ]);
  
  // --- Wall Mockup Helpers (for prints) ---
  const getWidthPercentForInches = (widthInches: number): number => {
    const referenceWallWidthInches = 160;
    return Math.min(85, Math.max(10, (widthInches / referenceWallWidthInches) * 100));
  };

  const defaultPreviewSizeId = useMemo(() => {
    if (!product.isPrint) return null;
    const material = selectedPrintOption ?? availableMaterials[0];
    if (!material) return null;

    if (activeBundle) {
      const edition = selectedEdition ?? (materialHasSizesInEdition(activeBundle, 'pair', material) ? 'pair' : 'individual');
      const config = activeBundle[edition];
      return resolveDefaultPreviewSizeId({
        printOptions: config.printOptions,
        allowedFrames: config.allowedFrames,
        material,
      });
    }

    if (product.printOptions) {
      const frames = product.printFrameOrder?.[material] ?? [];
      return resolveDefaultPreviewSizeId({
        printOptions: product.printOptions,
        allowedFrames: frames.length > 0 ? frames : ['fullFrame', 'scrollFrame', 'noFrame'],
        material,
      });
    }
    return null;
  }, [
    product.isPrint,
    product.printOptions,
    product.printFrameOrder,
    selectedPrintOption,
    availableMaterials,
    activeBundle,
    selectedEdition,
  ]);

  const effectiveSizeId = selectedSize ?? defaultPreviewSizeId;
  const sizeDims = resolveSizeInches(effectiveSizeId ?? '', printSizeCatalog);
  const isIndividualPreview =
    bundleEnabled && selectedEdition === 'individual' && Boolean(selectedPanelId);

  const mockupArtworkLayout = useMemo(() => {
    if (sizeDims) {
      return {
        mode: 'sized' as const,
        left: '35%',
        top: '18%',
        widthPct: getWidthPercentForInches(sizeDims.widthInches),
      };
    }

    if (isIndividualPreview) {
      return {
        mode: 'preview-tall' as const,
        left: '36%',
        top: '12%',
        heightPct: 74,
        maxWidthPct: 48,
      };
    }

    return {
      mode: 'preview-default' as const,
      left: '35%',
      top: '18%',
      widthPct: 20,
    };
  }, [sizeDims, isIndividualPreview]);

  const getFrameStyle = (): { 
    borderWidth: number; 
    borderColor: string; 
    backgroundColor: string;
    borderTopWidth?: number;
    borderBottomWidth?: number;
    borderLeftWidth?: number;
    borderRightWidth?: number;
  } => {
    if (!selectedPrintOption) {
      return { borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent' };
    }
    const isCanvas = selectedPrintOption === 'canvas';
    
    // Calculate frame thickness based on artwork size for better proportion
    const baseFrameThickness = 6; // Base thickness in pixels
    const sizeMultiplier = sizeDims ? Math.max(0.5, Math.min(1.5, sizeDims.widthInches / 20)) : 1;
    const frameThickness = Math.round(baseFrameThickness * sizeMultiplier);
    
    if (selectedFrameType === 'fullFrame') {
      // Keep full-frame border visually thin across sizes.
      // Slightly scales by artwork width, but clamps to a narrow range.
      const widthInches = sizeDims?.widthInches ?? 24;
      const fullFrameThickness = Math.min(
        3,
        Math.max(2, Math.round(1.8 + widthInches / 80))
      );
      return {
        borderWidth: fullFrameThickness,
        borderColor: '#111827',
        backgroundColor: isCanvas ? '#fafafa' : '#ffffff',
      };
    }
    if (selectedFrameType === 'scrollFrame') {
      return { 
        borderWidth: 0,
        borderTopWidth: Math.round(frameThickness * 0.7), 
        borderBottomWidth: Math.round(frameThickness * 0.7),
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderColor: '#1f2937', 
        backgroundColor: isCanvas ? '#fafafa' : '#ffffff' 
      };
    }
    // noFrame
    return { borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent' };
  };

  const frameStyle = getFrameStyle();
  
  const handlePrintOptionSelect = (option: PrintMaterialKey) => {
    setSelectedPrintOption(option);
    setSelectedEdition(null);
    setSelectedPanelId(null);
    setSelectedFrameType(null);
    setSelectedSize(null);
  };

  const handleEditionSelect = (edition: PrintEditionKey) => {
    setSelectedEdition(edition);
    if (edition === 'pair') setSelectedPanelId(null);
    setSelectedFrameType(null);
    setSelectedSize(null);
  };

  const handlePanelSelect = (panelId: string) => {
    setSelectedPanelId(panelId);
  };

  const handleFrameTypeSelect = (frameType: PrintFrameKey) => {
    setSelectedFrameType(frameType);
    setSelectedSize(null);
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
  };

  const getAvailableSizes = () => {
    if (!selectedPrintOption || !selectedFrameType) return [];
    return activePrintOptions?.[selectedPrintOption]?.[selectedFrameType] || [];
  };

  // Track product view
  useEffect(() => {
    if (typeof window !== 'undefined' && window.KaderBolyAnalytics) {
      // Extract price as number (remove $ and commas)
      const priceMatch = product.price.match(/[\d,]+\.?\d*/);
      const priceValue = priceMatch ? parseFloat(priceMatch[0].replace(/,/g, '')) : null;
      
      // Determine category from breadcrumb path
      const category = breadcrumbPath.category || 'Unknown';
      
      window.KaderBolyAnalytics.trackProductView({
        product_id: product.id?.toString() || product.name,
        product_name: product.name,
        product_category: category,
        product_price: priceValue,
      });
    }
  }, [product, breadcrumbPath]);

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
              <a
                href={`/artwork/${breadcrumbPath.categorySlug ?? breadcrumbPath.category.toLowerCase().replace(/\s+/g, '-')}`}
                className="animal-migrations-breadcrumb-link"
              >
                {breadcrumbPath.category}
              </a>
              {breadcrumbPath.subcategory && (
                <>
                  <span className="animal-migrations-breadcrumb-separator">/</span>
                  <a
                    href={`/artwork/${breadcrumbPath.categorySlug ?? breadcrumbPath.category.toLowerCase().replace(/\s+/g, '-')}/${breadcrumbPath.subcategorySlug ?? breadcrumbPath.subcategory.toLowerCase().replace(/\s+/g, '-')}`}
                    className="animal-migrations-breadcrumb-link"
                  >
                    {breadcrumbPath.subcategory}
                  </a>
                </>
              )}
              <span className="animal-migrations-breadcrumb-separator">/</span>
              <span className="animal-migrations-breadcrumb-current">{breadcrumbPath.current}</span>
            </nav>
          </div>

          {/* Product Details */}
          <div className="product-show-container">
            {/* Visualizer */}
            <div className="product-show-gallery">
              {product.isPrint ? (
                <div
                  className="relative w-full overflow-hidden rounded-lg"
                  style={{
                    aspectRatio: '16 / 9',
                    backgroundImage: `url('/images/prints-background.jpg')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  {/* Artwork overlay with frame simulation */}
                  {/**
                   * NOTE: Wall placement controls
                   * - Adjust `left` and `top` below to position the artwork over the mockup scene.
                   * - `width` is determined by the selected size via `artworkWidthPct`.
                   * - This is the primary spot to tweak placement for different background scenes.
                   */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute shadow-xl"
                    style={{
                      left: mockupArtworkLayout.left,
                      top: mockupArtworkLayout.top,
                      ...(mockupArtworkLayout.mode === 'preview-tall'
                        ? {
                            height: `${mockupArtworkLayout.heightPct}%`,
                            maxWidth: `${mockupArtworkLayout.maxWidthPct}%`,
                            width: 'auto',
                          }
                        : {
                            width: `${mockupArtworkLayout.widthPct}%`,
                          }),
                      backgroundColor: frameStyle.backgroundColor,
                      // Use only longhand border properties (no shorthand) to avoid
                      // React warnings when switching frame modes.
                      borderTopWidth: `${frameStyle.borderTopWidth ?? frameStyle.borderWidth}px`,
                      borderBottomWidth: `${frameStyle.borderBottomWidth ?? frameStyle.borderWidth}px`,
                      borderLeftWidth: `${frameStyle.borderLeftWidth ?? frameStyle.borderWidth}px`,
                      borderRightWidth: `${frameStyle.borderRightWidth ?? frameStyle.borderWidth}px`,
                      borderColor: frameStyle.borderColor,
                      borderStyle: 'solid',
                      boxShadow: selectedPrintOption === 'canvas' ? '0 8px 24px rgba(0,0,0,0.35)' : '0 10px 30px rgba(0,0,0,0.35)',
                    }}
                  >
                    <Image
                      src={allImages[currentImageIndex] ?? product.mainImage}
                      alt={product.name}
                      width={400}
                      height={300}
                      style={
                        mockupArtworkLayout.mode === 'preview-tall'
                          ? {
                              display: 'block',
                              height: '100%',
                              width: 'auto',
                              maxWidth: '100%',
                              objectFit: 'contain',
                            }
                          : {
                              display: 'block',
                              width: '100%',
                              height: 'auto',
                            }
                      }
                    />
                  </motion.div>
                </div>
              ) : (
                <div className="product-show-main-image">
                  <motion.div
                    key={currentImageIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="product-show-image"
                  >
                    <Image
                      src={allImages[currentImageIndex]}
                      alt={product.name}
                      width={600}
                      height={400}
                      className="product-show-image-media"
                    />
                  </motion.div>
                </div>
              )}

              {/* Thumbnail Navigation */}
              {allImages.length > 1 ? (
              <div className="product-show-thumbnails">
                {allImages.map((image, index) => (
                  <button
                    key={image}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`product-show-thumbnail ${currentImageIndex === index ? 'active' : ''}`}
                  >
                    <Image 
                      src={image} 
                      alt={`${product.name} view ${index + 1}`} 
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
              ) : null}
            </div>

            {/* Product Information */}
            <div className="product-show-info">
              <h1 className="product-show-title">{product.name}</h1>
              
              {/* Print Configuration Options */}
              {product.isPrint && availableMaterials.length > 0 && (
                <div className="product-show-print-options">
                  <h3 className="product-show-section-title">Print Options</h3>
                  
                  {/* Material — always shown when configured; Paper hidden if this product has no paper sizes */}
                  <div className="product-show-option-group">
                    <h4 className="product-show-option-title">Material</h4>
                    <div className="product-show-option-buttons">
                      {availableMaterials.includes('canvas') && (
                        <button
                          type="button"
                          onClick={() => handlePrintOptionSelect('canvas')}
                          className={`product-show-option-button ${selectedPrintOption === 'canvas' ? 'selected' : ''}`}
                        >
                          <span className="product-show-option-icon">🖼️</span>
                          Canvas
                        </button>
                      )}
                      {availableMaterials.includes('paper') && (
                        <button
                          type="button"
                          onClick={() => handlePrintOptionSelect('paper')}
                          className={`product-show-option-button ${selectedPrintOption === 'paper' ? 'selected' : ''}`}
                        >
                          <span className="product-show-option-icon">📄</span>
                          Paper
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Edition — Pair or Individual when bundle is enabled */}
                  <AnimatePresence>
                    {bundleEnabled && selectedPrintOption && availableEditions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="product-show-option-group"
                      >
                        <h4 className="product-show-option-title">Edition</h4>
                        <div className="product-show-option-buttons">
                          {availableEditions.map((edition) => (
                            <button
                              key={edition}
                              type="button"
                              onClick={() => handleEditionSelect(edition)}
                              className={`product-show-option-button ${selectedEdition === edition ? 'selected' : ''}`}
                            >
                              <span className="product-show-option-icon">
                                {edition === 'pair' ? '👫' : '👤'}
                              </span>
                              {activeBundle ? getEditionLabel(activeBundle, edition) : edition}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Panel selection for Single edition */}
                  <AnimatePresence>
                    {showPanelSelection && activeBundle && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="product-show-option-group"
                      >
                        <h4 className="product-show-option-title">
                          {activeBundle.panelSectionLabel || 'Panel'}
                        </h4>
                        <div className="product-show-option-buttons">
                          {sortPanels(activeBundle.panels).map((panel) => (
                            <button
                              key={panel.id}
                              type="button"
                              onClick={() => handlePanelSelect(panel.id)}
                              className={`product-show-option-button ${selectedPanelId === panel.id ? 'selected' : ''}`}
                            >
                              {panel.label}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Frame Type Selection — only frame types with sizes for this material */}
                  <AnimatePresence>
                    {showFrameSelection && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="product-show-option-group"
                      >
                        <h4 className="product-show-option-title">Frame Type</h4>
                        <div className="product-show-option-buttons">
                          {availableFrameTypes.map((frameType) => (
                            <button
                              key={frameType}
                              type="button"
                              onClick={() => handleFrameTypeSelect(frameType)}
                              className={`product-show-option-button ${selectedFrameType === frameType ? 'selected' : ''}`}
                            >
                              <span className="product-show-option-icon">
                                {frameType === 'scrollFrame'
                                  ? '📜'
                                  : frameType === 'noFrame' && selectedPrintOption === 'paper'
                                    ? '📄'
                                    : frameType === 'noFrame' && selectedPrintOption === 'canvas'
                                      ? '🎨'
                                      : '🖼️'}
                              </span>
                              {getFrameTypeLabel(frameType, selectedPrintOption ?? undefined)}
                            </button>
                          ))}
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
                        transition={{ duration: 0.3 }}
                        className="product-show-option-group"
                      >
                        <h4 className="product-show-option-title">Size</h4>
                        <div className="product-show-option-buttons">
                          {getAvailableSizes().map((sizeId) => (
                            <button
                              key={sizeId}
                              onClick={() => handleSizeSelect(sizeId)}
                              className={`product-show-option-button ${selectedSize === sizeId ? 'selected' : ''}`}
                            >
                              {resolveSizeDisplay(sizeId, printSizeCatalog)}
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
                <h3 className="product-show-section-title">Description</h3>
                <p>{product.description}</p>
              </div>

              {/* Price and Purchase */}
              <div className="product-show-purchase">
                <div className="product-show-price">
                  <span className="product-show-price-label">Price:</span>
                  <span className="product-show-price-value">{currentPriceDisplay}</span>
                </div>
                <button 
                  className="product-show-purchase-button"
                  disabled={product.isPrint ? !selectionComplete : false}
                  onClick={() => {
                    if (product.isPrint && !selectionComplete) return;

                    const priceValue = currentPriceCents / 100;
                    const frameLabel = selectedFrameType
                      ? getFrameTypeLabel(selectedFrameType, selectedPrintOption ?? undefined)
                      : '';

                    let lineName = product.name;
                    let cartId = `${product.id}-${selectedSize || 'default'}-${selectedPrintOption || 'original'}-${selectedFrameType || 'none'}`;

                    if (
                      bundleEnabled &&
                      activeBundle &&
                      selectedEdition &&
                      selectedPrintOption &&
                      selectedFrameType &&
                      selectedSize
                    ) {
                      const suffix = formatBundleCartLineSuffix({
                        bundle: activeBundle,
                        edition: selectedEdition,
                        panelId: selectedEdition === 'individual' ? selectedPanelId : null,
                        material: selectedPrintOption,
                        frame: selectedFrameType,
                        sizeKey: selectedSize,
                        frameLabel,
                        catalog: printSizeCatalog,
                      });
                      lineName = `${product.name} — ${suffix}`;
                      cartId = buildBundleCartItemId({
                        productId: product.id,
                        edition: selectedEdition,
                        panelId: selectedEdition === 'individual' ? selectedPanelId : null,
                        material: selectedPrintOption,
                        frame: selectedFrameType,
                        sizeKey: selectedSize,
                      });
                    }

                    const selectedImage = allImages[currentImageIndex] ?? product.mainImage;
                    const sizeDisplay = selectedSize
                      ? resolveSizeDisplay(selectedSize, printSizeCatalog)
                      : product.dimensions;
                    addItem({
                      id: cartId,
                      name: lineName,
                      price: priceValue,
                      image: selectedImage,
                      size: sizeDisplay,
                      material: selectedPrintOption || product.medium,
                      isPrint: Boolean(product.isPrint),
                      frameType: selectedFrameType || undefined,
                      printMaterial: selectedPrintOption || undefined,
                      sizeLabel: selectedSize
                        ? resolveSizeDisplay(selectedSize, printSizeCatalog)
                        : undefined,
                      printEdition: selectedEdition || undefined,
                      printPanelId:
                        selectedEdition === 'individual' ? selectedPanelId || undefined : undefined,
                      printPanelLabel:
                        selectedEdition === 'individual' && selectedPanelId && activeBundle
                          ? getPanelLabel(activeBundle, selectedPanelId)
                          : undefined,
                      assetUrl: selectedImage,
                      productId: product.dbProductId,
                      variantId: product.dbVariantId,
                      variantSku: product.variantSku,
                    });
                    
                    setIsOpen(true);
                  }}
                >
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