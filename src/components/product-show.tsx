'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Header from './header';
import Footer from './footer';
import ProductImageMagnifier from './product-image-magnifier';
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
  resolveMockupDisplaySizeId,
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
  type PrintMockupDisplaySizes,
  type PrintMockupPlacement,
  MOCKUP_GALLERY_STAGE_ASPECT,
  mockupPanelHeightPct,
  resolvePrintMockupBackgroundUrl,
} from '@/lib/products/print-options-availability';
import {
  buildOriginalBundleCartItemId,
  formatOriginalBundleCartLineSuffix,
  getOriginalEditionLabel,
  getOriginalPanelLabel,
  lookupOriginalBundlePriceCents,
  originalBundlePriceRangeCents,
  resolveOriginalBundleDisplayImage,
  sortOriginalPanels,
  type OriginalBundleConfig,
  type OriginalEditionKey,
} from '@/lib/products/original-bundle';
import {
  resolveSizeDisplay,
  resolveSizeInches,
  type PrintSizeDefinition,
} from '@/lib/products/print-sizes';
import { buildVariantQuery, VARIANT_PARAM_KEYS, type VariantSelection } from '@/lib/products/variant-url';
import { buildMerchantItemId } from '@/lib/products/merchant-id';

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
  /** Admin wall-mockup size per material + frame (legacy prints). */
  printMockupDisplaySizes?: PrintMockupDisplaySizes;
  /** Admin-dragged wall position for the mockup overlay. */
  printMockupPlacement?: PrintMockupPlacement | null;
  /** Custom wall photo for mockup; uses default room when unset. */
  printMockupBackgroundUrl?: string | null;
  /** Set / single for original multi-panel artworks. */
  originalBundle?: OriginalBundleConfig;
  /** Original kept on display but unavailable to purchase. */
  soldOut?: boolean;
  /** Primary variant cents from DB; avoids lossy rounding on `price` string. */
  variantPriceCents?: number;
  /** URL slug; also the Merchant/Meta `item_group_id`. */
  slug?: string;
  /** Feed base id (`variantSku || slug`); also the ProductGroup id. Variant ids: buildMerchantItemId. */
  catalogId?: string;
  /** Top-level category the feed uses for this product's merchant ids. */
  catalogTopCategorySlug?: string | null;
  /** When loaded from Supabase catalog */
  dbProductId?: string;
  dbVariantId?: string;
  variantSku?: string;
}

interface ProductShowProps {
  product: Product;
  printSizeCatalog?: PrintSizeDefinition[];
  /**
   * Server-validated selection from the variant deep link (?material=&frame=&size=&edition=&panel=).
   * Only seeds initial state; after mount the user's choices are mirrored back into the URL.
   */
  initialSelection?: VariantSelection;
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


/** Map admin pair placement to one panel in a multi-panel bundle. */
function resolveSinglePanelPlacementLayout(args: {
  placement: PrintMockupPlacement;
  panelIndex: number;
  panelCount: number;
  aspect: number;
  gapPct: number;
  stageAspect: number;
  maxHeightPct: number;
}): {
  groupLeftPct: number;
  topPct: number;
  panelWidthPct: number;
  heightPct: number;
} {
  const { placement, panelIndex, panelCount, aspect, gapPct, stageAspect, maxHeightPct } = args;
  let panelWidthPct =
    panelCount > 1
      ? (placement.widthPct - gapPct * (panelCount - 1)) / panelCount
      : placement.widthPct;
  const groupLeftPct =
    panelCount > 1
      ? placement.leftPct + panelIndex * (panelWidthPct + gapPct)
      : placement.leftPct;
  const heightPct = mockupPanelHeightPct(panelWidthPct, aspect, stageAspect);
  if (heightPct > maxHeightPct) {
    const scale = maxHeightPct / heightPct;
    panelWidthPct *= scale;
  }
  return {
    groupLeftPct,
    topPct: placement.topPct,
    panelWidthPct,
    heightPct: Math.min(
      mockupPanelHeightPct(panelWidthPct, aspect, stageAspect),
      maxHeightPct
    ),
  };
}

type MockupArtworkLayout = {
  mode: 'sized' | 'preview-tall' | 'preview-set' | 'preview-default';
  groupLeftPct: number;
  topPct: number;
  panelWidthPct: number;
  heightPct?: number;
  aspectRatio?: string;
  panelCount: number;
  gapPct: number;
};

export default function ProductShow({
  product,
  printSizeCatalog = [],
  initialSelection,
  breadcrumbPath
}: ProductShowProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  /** Print products: wall mockup vs complete artwork. */
  const [printGalleryView, setPrintGalleryView] = useState<'wall' | 'print'>('wall');
  const initialIsPrint = Boolean(product.isPrint);
  const [selectedPrintOption, setSelectedPrintOption] = useState<PrintMaterialKey | null>(
    initialIsPrint ? initialSelection?.material ?? null : null
  );
  const [selectedEdition, setSelectedEdition] = useState<PrintEditionKey | null>(
    initialIsPrint ? ((initialSelection?.edition as PrintEditionKey | undefined) ?? null) : null
  );
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(
    initialIsPrint ? initialSelection?.panel ?? null : null
  );
  const [selectedFrameType, setSelectedFrameType] = useState<PrintFrameKey | null>(
    initialIsPrint ? initialSelection?.frame ?? null : null
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(
    initialIsPrint ? initialSelection?.size ?? null : null
  );
  const [selectedOriginalEdition, setSelectedOriginalEdition] =
    useState<OriginalEditionKey | null>(
      initialIsPrint ? null : ((initialSelection?.edition as OriginalEditionKey | undefined) ?? null)
    );
  const [selectedOriginalPanelId, setSelectedOriginalPanelId] = useState<string | null>(
    initialIsPrint ? null : initialSelection?.panel ?? null
  );
  const [mockupPanelAspects, setMockupPanelAspects] = useState<Record<string, number>>({});
  const { addItem, setIsOpen } = useCart();

  const bundleEnabled = Boolean(product.isPrint && product.printBundle?.enabled && product.printBundle);
  const activeBundle = bundleEnabled ? product.printBundle! : null;
  const originalBundleEnabled = Boolean(
    !product.isPrint && product.originalBundle?.enabled && product.originalBundle
  );
  const activeOriginalBundle = originalBundleEnabled ? product.originalBundle! : null;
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
    if (originalBundleEnabled) {
      if (!selectedOriginalEdition) return false;
      if (selectedOriginalEdition === 'individual' && !selectedOriginalPanelId) return false;
      return true;
    }
    if (!product.isPrint) return true;
    if (!selectedPrintOption) return false;
    if (bundleEnabled) {
      if (!selectedEdition) return false;
      if (selectedEdition === 'individual' && !selectedPanelId) return false;
    }
    return Boolean(selectedFrameType && selectedSize);
  }, [
    product.isPrint,
    originalBundleEnabled,
    selectedOriginalEdition,
    selectedOriginalPanelId,
    bundleEnabled,
    selectedPrintOption,
    selectedEdition,
    selectedPanelId,
    selectedFrameType,
    selectedSize,
  ]);

  const currentPriceCents = useMemo(() => {
    if (originalBundleEnabled && activeOriginalBundle && selectedOriginalEdition) {
      const cents = lookupOriginalBundlePriceCents(
        activeOriginalBundle,
        selectedOriginalEdition,
        selectedOriginalEdition === 'individual' ? selectedOriginalPanelId : null
      );
      if (typeof cents === 'number') return cents;
    }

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
    originalBundleEnabled,
    activeOriginalBundle,
    selectedOriginalEdition,
    selectedOriginalPanelId,
    printSizeCatalog,
  ]);

  const printPriceRange = useMemo(() => {
    if (!product.isPrint) return null;
    if (activeBundle) return printBundlePriceRangeCents(activeBundle);
    return printPriceRangeCents(product.printPrices);
  }, [product.isPrint, activeBundle, product.printPrices]);

  const originalPriceRange = useMemo(() => {
    if (!activeOriginalBundle) return null;
    return originalBundlePriceRangeCents(activeOriginalBundle);
  }, [activeOriginalBundle]);

  const currentPriceDisplay = useMemo(() => {
    if (originalBundleEnabled && originalPriceRange && !selectionComplete) {
      return formatPrintPriceRangeLabel(originalPriceRange);
    }
    if (product.isPrint && printPriceRange && !selectionComplete) {
      return formatPrintPriceRangeLabel(printPriceRange);
    }
    return formatCentsToDisplayPrice(currentPriceCents);
  }, [
    product.isPrint,
    printPriceRange,
    originalBundleEnabled,
    originalPriceRange,
    selectionComplete,
    currentPriceCents,
  ]);

  const productTypeLabel = useMemo(() => {
    if (originalBundleEnabled) return 'Original Collection';
    if (!product.isPrint) return 'Original Artwork';
    if (activeBundle) return 'Print Collection';
    return 'Limited Edition Print';
  }, [product.isPrint, activeBundle, originalBundleEnabled]);

  const mockupBackgroundUrl = useMemo(
    () => resolvePrintMockupBackgroundUrl(product.printMockupBackgroundUrl),
    [product.printMockupBackgroundUrl]
  );

  const specSize = useMemo(() => {
    if (selectedSize) return resolveSizeDisplay(selectedSize, printSizeCatalog);
    return product.dimensions?.trim() || null;
  }, [selectedSize, printSizeCatalog, product.dimensions]);

  const specMaterial = useMemo(() => {
    if (selectedPrintOption === 'canvas') return 'Canvas';
    if (selectedPrintOption === 'paper') return 'Paper';
    return product.medium?.trim() || null;
  }, [selectedPrintOption, product.medium]);

  const specEdition = useMemo(() => {
    if (activeOriginalBundle && selectedOriginalEdition) {
      return getOriginalEditionLabel(activeOriginalBundle, selectedOriginalEdition);
    }
    if (activeBundle && selectedEdition) {
      return getEditionLabel(activeBundle, selectedEdition);
    }
    if (product.isPrint) return 'Open Edition';
    return product.year?.trim() || null;
  }, [
    activeBundle,
    selectedEdition,
    activeOriginalBundle,
    selectedOriginalEdition,
    product.isPrint,
    product.year,
  ]);

  const hasDescriptionSpecs = Boolean(specSize || specMaterial || specEdition);


  const sideAwareMainImage = useMemo(() => {
    if (activeOriginalBundle) {
      return resolveOriginalBundleDisplayImage({
        bundle: activeOriginalBundle,
        edition: selectedOriginalEdition,
        panelId: selectedOriginalPanelId,
        fallbackImage: product.mainImage,
      });
    }
    return resolveBundleDisplayImage({
      bundle: activeBundle,
      edition: selectedEdition,
      panelId: selectedPanelId,
      fallbackUrl: product.mainImage,
    });
  }, [
    activeBundle,
    selectedEdition,
    selectedPanelId,
    activeOriginalBundle,
    selectedOriginalEdition,
    selectedOriginalPanelId,
    product.mainImage,
  ]);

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

  useEffect(() => {
    if (originalBundleEnabled) {
      setCurrentImageIndex(0);
    }
  }, [originalBundleEnabled, selectedOriginalEdition, selectedOriginalPanelId]);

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
  // Calibrated to prints-background.jpg: hung art sits in the back-wall band.
  // Drive by BOTH inches so 24x48 and 24x68 render different shapes/sizes.
  const MOCKUP_REF_WALL_HEIGHT_INCHES = 96; // ~8 ft of hangable wall
  const MOCKUP_WALL_TOP_PCT = 12;
  const MOCKUP_WALL_BOTTOM_PCT = 76;
  const MOCKUP_WALL_CENTER_X_PCT = 40;
  const MOCKUP_MAX_WIDTH_PCT = 40;
  const MOCKUP_MAX_HEIGHT_PCT = MOCKUP_WALL_BOTTOM_PCT - MOCKUP_WALL_TOP_PCT;
  const MOCKUP_PANEL_GAP_PCT = 1.2;
  /** Soft mat behind artwork when photo aspect ≠ print size (contain letterboxing). */
  const MOCKUP_MAT_COLOR = '#f7f4ef';

  const resolveSizedMockupLayout = (
    dims: { widthInches: number; heightInches: number },
    panelCount = 1
  ) => {
    const count = Math.max(1, panelCount);
    const wallBandPct = MOCKUP_MAX_HEIGHT_PCT;
    let heightPct =
      (dims.heightInches / MOCKUP_REF_WALL_HEIGHT_INCHES) * wallBandPct;
    let panelWidthPct =
      heightPct *
      (dims.widthInches / dims.heightInches) *
      (1 / MOCKUP_GALLERY_STAGE_ASPECT);

    const totalWidthPct =
      panelWidthPct * count + MOCKUP_PANEL_GAP_PCT * Math.max(0, count - 1);
    const maxGroupWidthPct = count > 1 ? Math.min(62, MOCKUP_MAX_WIDTH_PCT + 22) : MOCKUP_MAX_WIDTH_PCT;

    const widthScale = totalWidthPct > maxGroupWidthPct ? maxGroupWidthPct / totalWidthPct : 1;
    const heightScale = heightPct > MOCKUP_MAX_HEIGHT_PCT ? MOCKUP_MAX_HEIGHT_PCT / heightPct : 1;
    const scale = Math.min(widthScale, heightScale);
    heightPct *= scale;
    panelWidthPct *= scale;

    const topPct =
      MOCKUP_WALL_TOP_PCT + (MOCKUP_MAX_HEIGHT_PCT - heightPct) / 2;
    const scaledTotalWidth =
      panelWidthPct * count + MOCKUP_PANEL_GAP_PCT * Math.max(0, count - 1);

    return {
      mode: 'sized' as const,
      groupLeftPct: MOCKUP_WALL_CENTER_X_PCT - scaledTotalWidth / 2,
      topPct,
      panelWidthPct,
      heightPct,
      aspectRatio: `${dims.widthInches} / ${dims.heightInches}`,
      panelCount: count,
      gapPct: MOCKUP_PANEL_GAP_PCT,
    };
  };

  const mockupLayoutSizeId = useMemo(() => {
    // Mockup aspect follows admin display setting for the selected frame type —
    // null = keep artwork image aspect; a size id = lock to that catalog ratio.
    // Shopper size selection drives price/cart only.
    if (!product.isPrint || !selectedFrameType) return null;
    const material = selectedPrintOption ?? availableMaterials[0];
    if (!material || !activePrintOptions) return null;

    if (activeBundle) {
      const edition =
        selectedEdition ??
        (materialHasSizesInEdition(activeBundle, 'pair', material) ? 'pair' : 'individual');
      const config = activeBundle[edition];
      return resolveMockupDisplaySizeId({
        printOptions: config.printOptions,
        mockupDisplaySizes: config.mockupDisplaySizes,
        allowedFrames: config.allowedFrames,
        material,
        frame: selectedFrameType,
        catalog: printSizeCatalog,
      });
    }

    const frames = product.printFrameOrder?.[material] ?? [];
    return resolveMockupDisplaySizeId({
      printOptions: activePrintOptions,
      mockupDisplaySizes: product.printMockupDisplaySizes,
      allowedFrames: frames.length > 0 ? frames : ['fullFrame', 'scrollFrame', 'noFrame'],
      material,
      frame: selectedFrameType,
      catalog: printSizeCatalog,
    });
  }, [
    product.isPrint,
    product.printMockupDisplaySizes,
    product.printFrameOrder,
    selectedPrintOption,
    selectedFrameType,
    availableMaterials,
    activePrintOptions,
    activeBundle,
    selectedEdition,
    printSizeCatalog,
  ]);

  /** Frame thickness / mockup proportions — fixed per frame type display size. */
  const sizeDims = resolveSizeInches(mockupLayoutSizeId ?? '', printSizeCatalog);
  /**
   * Mockup panel aspect when admin locked a catalog size for this frame.
   * Otherwise (image aspect / no size) the panel follows the artwork image.
   */
  const mockupSizeDims = mockupLayoutSizeId
    ? resolveSizeInches(mockupLayoutSizeId, printSizeCatalog)
    : null;
  const isIndividualPreview =
    bundleEnabled && selectedEdition === 'individual' && Boolean(selectedPanelId);
  // Show all panels side-by-side on load, for Pair, and for Single before a panel is picked.
  const showPairMockup =
    bundleEnabled &&
    Boolean(activeBundle) &&
    (selectedEdition !== 'individual' || !selectedPanelId);
  const useUnframedDefaultPreview =
    (isIndividualPreview || showPairMockup) && !selectedFrameType;

  const setPanelImages = useMemo(() => {
    if (!showPairMockup || !activeBundle) return [];
    return sortPanels(activeBundle.panels)
      .map((panel) => ({
        id: panel.id,
        label: panel.label,
        imageUrl: panel.imageUrl?.trim() || '',
      }))
      .filter((panel) => Boolean(panel.imageUrl));
  }, [showPairMockup, activeBundle]);

  const mockupPanelImages = useMemo(() => {
    if (showPairMockup && setPanelImages.length > 0) {
      return setPanelImages;
    }
    if (isIndividualPreview && activeBundle && selectedPanelId) {
      const panel = activeBundle.panels.find((p) => p.id === selectedPanelId);
      if (panel?.imageUrl?.trim()) {
        return [
          {
            id: panel.id,
            label: panel.label,
            imageUrl: panel.imageUrl.trim(),
          },
        ];
      }
    }
    return [
      {
        id: 'main',
        label: product.name,
        imageUrl: allImages[currentImageIndex] ?? product.mainImage,
      },
    ];
  }, [
    showPairMockup,
    setPanelImages,
    isIndividualPreview,
    activeBundle,
    selectedPanelId,
    allImages,
    currentImageIndex,
    product.name,
    product.mainImage,
  ]);

  const primaryMockupImageUrl = mockupPanelImages[0]?.imageUrl ?? '';

  useEffect(() => {
    setMockupPanelAspects({});
  }, [primaryMockupImageUrl, showPairMockup, isIndividualPreview, selectedPanelId]);

  const resolvePanelAspect = (panelId: string, catalogAspect?: number | null): number =>
    catalogAspect ??
    mockupPanelAspects[panelId] ??
    (mockupSizeDims ? mockupSizeDims.heightInches / mockupSizeDims.widthInches : 2.75);

  const pairMockupLayoutAspect = useMemo(() => {
    if (!showPairMockup || setPanelImages.length === 0) return 2.75;
    return Math.max(
      ...setPanelImages.map((panel) => resolvePanelAspect(panel.id)),
      2.75
    );
  }, [showPairMockup, setPanelImages, mockupPanelAspects, mockupSizeDims]);

  const individualPanelIndex = useMemo(() => {
    if (!isIndividualPreview || !activeBundle || !selectedPanelId) return 0;
    const sorted = sortPanels(activeBundle.panels);
    const index = sorted.findIndex((p) => p.id === selectedPanelId);
    return index >= 0 ? index : 0;
  }, [isIndividualPreview, activeBundle, selectedPanelId]);

  const bundlePanelCount = activeBundle?.panels.length ?? 1;

  const mockupArtworkLayout = useMemo((): MockupArtworkLayout => {
    const placement = product.printMockupPlacement ?? null;
    const resolveImageAspect = (panelId?: string, catalogAspect?: number | null) =>
      panelId
        ? resolvePanelAspect(panelId, catalogAspect)
        : catalogAspect ??
          mockupPanelAspects[mockupPanelImages[0]?.id ?? 'main'] ??
          (mockupSizeDims
            ? mockupSizeDims.heightInches / mockupSizeDims.widthInches
            : 2.75);

    const applySinglePanelPlacement = (
      aspect: number,
      base: MockupArtworkLayout
    ): MockupArtworkLayout | null => {
      if (!placement) return null;
      if (isIndividualPreview && bundlePanelCount > 1) {
        return {
          ...base,
          ...resolveSinglePanelPlacementLayout({
            placement,
            panelIndex: individualPanelIndex,
            panelCount: bundlePanelCount,
            aspect,
            gapPct: MOCKUP_PANEL_GAP_PCT,
            stageAspect: MOCKUP_GALLERY_STAGE_ASPECT,
            maxHeightPct: MOCKUP_MAX_HEIGHT_PCT,
          }),
        };
      }
      const panelWidthPct = placement.widthPct;
      const heightPct = Math.min(
        mockupPanelHeightPct(panelWidthPct, aspect, MOCKUP_GALLERY_STAGE_ASPECT),
        MOCKUP_MAX_HEIGHT_PCT
      );
      return {
        ...base,
        groupLeftPct: placement.leftPct,
        topPct: placement.topPct,
        panelWidthPct,
        heightPct,
      };
    };

    if (isIndividualPreview) {
      const aspect = resolveImageAspect(selectedPanelId ?? undefined, null);
      const placed = applySinglePanelPlacement(aspect, {
        mode: 'preview-tall',
        groupLeftPct: 0,
        topPct: 0,
        panelWidthPct: 0,
        panelCount: 1,
        gapPct: MOCKUP_PANEL_GAP_PCT,
      });
      if (placed) {
        return placed;
      }
      const panelWidthPct = 18;
      return {
        mode: 'preview-tall' as const,
        groupLeftPct: MOCKUP_WALL_CENTER_X_PCT - panelWidthPct / 2,
        topPct: 12,
        panelWidthPct,
        heightPct: Math.min(
          mockupPanelHeightPct(panelWidthPct, aspect, MOCKUP_GALLERY_STAGE_ASPECT),
          MOCKUP_MAX_HEIGHT_PCT
        ),
        panelCount: 1,
        gapPct: MOCKUP_PANEL_GAP_PCT,
      };
    }

    if (mockupSizeDims) {
      const sized = resolveSizedMockupLayout(mockupSizeDims, mockupPanelImages.length);
      if (!placement) return sized;
      if (mockupPanelImages.length > 1) {
        return {
          ...sized,
          groupLeftPct: placement.leftPct,
          topPct: placement.topPct,
        };
      }
      const aspect = mockupSizeDims.heightInches / mockupSizeDims.widthInches;
      const placed = applySinglePanelPlacement(aspect, {
        mode: 'sized',
        groupLeftPct: 0,
        topPct: 0,
        panelWidthPct: 0,
        aspectRatio: `${mockupSizeDims.widthInches} / ${mockupSizeDims.heightInches}`,
        panelCount: 1,
        gapPct: MOCKUP_PANEL_GAP_PCT,
      });
      if (placed) return placed;
      const heightPct = mockupPanelHeightPct(
        placement.widthPct,
        aspect,
        MOCKUP_GALLERY_STAGE_ASPECT
      );
      return {
        ...sized,
        groupLeftPct: placement.leftPct,
        topPct: placement.topPct,
        panelWidthPct: placement.widthPct,
        heightPct,
      };
    }

    if (showPairMockup && mockupPanelImages.length > 1) {
      const count = mockupPanelImages.length;
      const aspect = pairMockupLayoutAspect;
      const panelWidthPct = placement
        ? (placement.widthPct - MOCKUP_PANEL_GAP_PCT * Math.max(0, count - 1)) / count
        : 16;
      let scaledPanelWidthPct = panelWidthPct;
      if (placement) {
        const naturalHeight = mockupPanelHeightPct(
          scaledPanelWidthPct,
          aspect,
          MOCKUP_GALLERY_STAGE_ASPECT
        );
        if (naturalHeight > MOCKUP_MAX_HEIGHT_PCT) {
          scaledPanelWidthPct *= MOCKUP_MAX_HEIGHT_PCT / naturalHeight;
        }
      }
      const totalWidth =
        scaledPanelWidthPct * count + MOCKUP_PANEL_GAP_PCT * Math.max(0, count - 1);
      return {
        mode: 'preview-set' as const,
        groupLeftPct: placement?.leftPct ?? MOCKUP_WALL_CENTER_X_PCT - totalWidth / 2,
        topPct: placement?.topPct ?? 14,
        panelWidthPct: scaledPanelWidthPct,
        panelCount: count,
        gapPct: MOCKUP_PANEL_GAP_PCT,
      };
    }

    const widthPct = placement?.widthPct ?? 18;
    const aspect = resolveImageAspect();
    return {
      mode: 'preview-default' as const,
      groupLeftPct: placement?.leftPct ?? MOCKUP_WALL_CENTER_X_PCT - widthPct / 2,
      topPct: placement?.topPct ?? 18,
      panelWidthPct: widthPct,
      heightPct: placement
        ? Math.min(
            mockupPanelHeightPct(widthPct, aspect, MOCKUP_GALLERY_STAGE_ASPECT),
            MOCKUP_MAX_HEIGHT_PCT
          )
        : undefined,
      panelCount: 1,
      gapPct: MOCKUP_PANEL_GAP_PCT,
    };
  }, [
    mockupSizeDims,
    isIndividualPreview,
    showPairMockup,
    mockupPanelImages.length,
    product.printMockupPlacement,
    mockupPanelAspects,
    bundlePanelCount,
    individualPanelIndex,
    selectedPanelId,
    pairMockupLayoutAspect,
    mockupPanelImages,
  ]);

  /** Sized preview: fill print height (mat on sides or crop sides). Default: cover. */
  const useSizedContainMat = mockupArtworkLayout.mode === 'sized';

  const getFrameStyle = (): {
    backgroundColor: string
    frameShadow: string
  } => {
    const matColor = MOCKUP_MAT_COLOR
    const depthShadow =
      selectedPrintOption === 'canvas'
        ? '0 8px 24px rgba(0,0,0,0.35)'
        : '0 10px 30px rgba(0,0,0,0.35)'

    if (!selectedPrintOption) {
      return { backgroundColor: 'transparent', frameShadow: depthShadow }
    }

    // Frame thickness based on artwork size for better proportion.
    // Drawn with box-shadow *outside* the image so borders never clip the print.
    const baseFrameThickness = 6
    const sizeMultiplier = sizeDims ? Math.max(0.5, Math.min(1.5, sizeDims.widthInches / 20)) : 1
    const frameThickness = Math.round(baseFrameThickness * sizeMultiplier)

    // Default mockup for Single + panel (no frame/size yet) uses Unframed styling.
    if (useUnframedDefaultPreview || selectedFrameType === 'noFrame' || !selectedFrameType) {
      return {
        backgroundColor: 'transparent',
        frameShadow: depthShadow,
      }
    }

    if (selectedFrameType === 'fullFrame') {
      const widthInches = sizeDims?.widthInches ?? 24
      const fullFrameThickness = Math.min(3, Math.max(2, Math.round(1.8 + widthInches / 80)))
      return {
        backgroundColor: matColor,
        frameShadow: `0 0 0 ${fullFrameThickness}px #111827, ${depthShadow}`,
      }
    }
    if (selectedFrameType === 'scrollFrame') {
      const rail = Math.round(frameThickness * 0.7)
      return {
        backgroundColor: matColor,
        // Top + bottom rails only, outside the artwork bounds.
        frameShadow: `0 -${rail}px 0 0 #1f2937, 0 ${rail}px 0 0 #1f2937, ${depthShadow}`,
      }
    }
    return { backgroundColor: 'transparent', frameShadow: depthShadow }
  }

  const frameStyle = getFrameStyle()
  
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

  /** Current choice as a variant selection (panel only applies to the Single edition). */
  const currentVariantSelection = useMemo((): VariantSelection => {
    if (product.isPrint) {
      return {
        material: selectedPrintOption ?? undefined,
        frame: selectedFrameType ?? undefined,
        size: selectedSize ?? undefined,
        edition: selectedEdition ?? undefined,
        panel: selectedEdition === 'individual' ? selectedPanelId ?? undefined : undefined,
      };
    }
    return {
      edition: selectedOriginalEdition ?? undefined,
      panel:
        selectedOriginalEdition === 'individual' ? selectedOriginalPanelId ?? undefined : undefined,
    };
  }, [
    product.isPrint,
    selectedPrintOption,
    selectedFrameType,
    selectedSize,
    selectedEdition,
    selectedPanelId,
    selectedOriginalEdition,
    selectedOriginalPanelId,
  ]);

  /** Merchant/Meta catalog id for the current choice (matches the feed item `id`). */
  const currentContentId = product.catalogId
    ? buildMerchantItemId({
        sku: product.variantSku,
        slug: product.slug || product.catalogId,
        isPrint: product.isPrint,
        topCategorySlug: product.catalogTopCategorySlug,
        selection: currentVariantSelection,
        catalog: printSizeCatalog,
      })
    : undefined;

  // Mirror the current selection into the URL so any state is a shareable, price-accurate deep link
  // (the same URLs the Merchant Center feed advertises). Other query params (utm, fbclid) are kept.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const before = url.search;
    for (const key of VARIANT_PARAM_KEYS) url.searchParams.delete(key);
    new URLSearchParams(buildVariantQuery(currentVariantSelection)).forEach((value, key) =>
      url.searchParams.set(key, value)
    );
    if (url.search === before) return;
    window.history.replaceState(window.history.state, '', url.toString());
  }, [currentVariantSelection]);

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
        // Variant catalogs: view events reference the feed item_group_id (the slug).
        ...(product.slug && { content_id: product.slug, content_type: 'product_group' }),
      });
    }
  }, [product, breadcrumbPath]);

  return (
    <div className="product-show-page animal-migrations-page">
      <Header />

      <main className="product-show-main animal-migrations-page-main">
        <div className="product-show-container">
          {/* Product Information — left panel on desktop */}
          <div className="product-show-info">
            <nav className="product-show-breadcrumb" aria-label="Breadcrumb">
              <Link href="/artwork" className="product-show-breadcrumb-link">
                {breadcrumbPath.artwork}
              </Link>
              <span className="product-show-breadcrumb-separator">/</span>
              <Link
                href={`/artwork/${breadcrumbPath.categorySlug ?? breadcrumbPath.category.toLowerCase().replace(/\s+/g, '-')}`}
                className="product-show-breadcrumb-link"
              >
                {breadcrumbPath.category}
              </Link>
              {breadcrumbPath.subcategory ? (
                <>
                  <span className="product-show-breadcrumb-separator">/</span>
                  <Link
                    href={`/artwork/${breadcrumbPath.categorySlug ?? breadcrumbPath.category.toLowerCase().replace(/\s+/g, '-')}/${breadcrumbPath.subcategorySlug ?? breadcrumbPath.subcategory.toLowerCase().replace(/\s+/g, '-')}`}
                    className="product-show-breadcrumb-link"
                  >
                    {breadcrumbPath.subcategory}
                  </Link>
                </>
              ) : null}
            </nav>

            <div className="product-show-info-body">
              <p className="product-show-eyebrow">{productTypeLabel}</p>
              <h1 className="product-show-title">{product.name}</h1>

              {product.description || hasDescriptionSpecs ? (
                <div className="product-show-description">
                  {product.description
                    ? product.description
                        .split(/\n\s*\n/)
                        .map((para) => para.trim())
                        .filter(Boolean)
                        .map((para, index) => <p key={index}>{para}</p>)
                    : null}
                  {hasDescriptionSpecs ? (
                    <dl className="product-show-description-specs">
                      {specMaterial ? (
                        <div className="product-show-description-spec">
                          <dt>Material</dt>
                          <dd>{specMaterial}</dd>
                        </div>
                      ) : null}
                      {specEdition ? (
                        <div className="product-show-description-spec">
                          <dt>{product.isPrint ? 'Edition' : 'Year'}</dt>
                          <dd>{specEdition}</dd>
                        </div>
                      ) : null}
                      {specSize ? (
                        <div className="product-show-description-spec">
                          <dt>Size</dt>
                          <dd>{specSize}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                </div>
              ) : null}

              {originalBundleEnabled && activeOriginalBundle ? (
                <div className="product-show-print-options">
                  <h3 className="product-show-section-title">Configure your artwork</h3>

                  <div className="product-show-option-row">
                    <div className="product-show-option-group">
                      <h4 className="product-show-option-title">Edition</h4>
                      <div className="product-show-option-buttons">
                        {(['set', 'individual'] as OriginalEditionKey[]).map((edition) => (
                          <button
                            key={edition}
                            type="button"
                            onClick={() => {
                              setSelectedOriginalEdition(edition);
                              if (edition === 'set') {
                                setSelectedOriginalPanelId(null);
                              }
                            }}
                            className={`product-show-option-button ${
                              selectedOriginalEdition === edition ? 'selected' : ''
                            }`}
                          >
                            {getOriginalEditionLabel(activeOriginalBundle, edition)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedOriginalEdition === 'individual' ? (
                      <div className="product-show-option-group">
                        <h4 className="product-show-option-title">
                          {activeOriginalBundle.panelSectionLabel || 'Selection'}
                        </h4>
                        <div className="product-show-option-buttons">
                          {sortOriginalPanels(activeOriginalBundle.panels).map((panel) => (
                            <button
                              key={panel.id}
                              type="button"
                              onClick={() => setSelectedOriginalPanelId(panel.id)}
                              className={`product-show-option-button ${
                                selectedOriginalPanelId === panel.id ? 'selected' : ''
                              }`}
                            >
                              {panel.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {product.isPrint && availableMaterials.length > 0 ? (
                <div className="product-show-print-options">
                  <h3 className="product-show-section-title">Configure your print</h3>

                  <div className="product-show-option-group product-show-option-group--full">
                    <h4 className="product-show-option-title">Material</h4>
                    <div className="product-show-option-buttons">
                      {availableMaterials.includes('canvas') && (
                        <button
                          type="button"
                          onClick={() => handlePrintOptionSelect('canvas')}
                          className={`product-show-option-button ${selectedPrintOption === 'canvas' ? 'selected' : ''}`}
                        >
                          Canvas
                        </button>
                      )}
                      {availableMaterials.includes('paper') && (
                        <button
                          type="button"
                          onClick={() => handlePrintOptionSelect('paper')}
                          className={`product-show-option-button ${selectedPrintOption === 'paper' ? 'selected' : ''}`}
                        >
                          Paper
                        </button>
                      )}
                    </div>
                  </div>

                  {bundleEnabled && selectedPrintOption && availableEditions.length > 0 ? (
                    <div className="product-show-option-row">
                      <AnimatePresence>
                        <motion.div
                          key="edition-group"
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
                                {activeBundle ? getEditionLabel(activeBundle, edition) : edition}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      </AnimatePresence>

                      <AnimatePresence>
                        {showPanelSelection && activeBundle ? (
                          <motion.div
                            key="panel-group"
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
                        ) : null}
                      </AnimatePresence>
                    </div>
                  ) : null}

                  {showFrameSelection || selectedFrameType ? (
                    <div className="product-show-option-row">
                      <AnimatePresence>
                        {showFrameSelection ? (
                          <motion.div
                            key="frame-group"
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
                                  {getFrameTypeLabel(frameType, selectedPrintOption ?? undefined)}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>

                      <AnimatePresence>
                        {selectedFrameType ? (
                          <motion.div
                            key="size-group"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="product-show-option-group"
                          >
                            <h4 className="product-show-option-title">Size (Mock Image not to scale)</h4>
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
                        ) : null}
                      </AnimatePresence>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="product-show-info-footer">
              <div className="product-show-purchase">
                {product.soldOut ? (
                  <div className="product-show-sold-out" role="status">
                    <span className="product-show-sold-out-badge">Sold Out</span>
                    <p className="product-show-sold-out-copy">
                      This original is no longer available for purchase.
                    </p>
                  </div>
                ) : (
                  <button
                    className="product-show-purchase-button"
                    disabled={
                      product.isPrint || originalBundleEnabled ? !selectionComplete : false
                    }
                    onClick={() => {
                    if (product.soldOut) return;
                    if ((product.isPrint || originalBundleEnabled) && !selectionComplete) return;

                    const priceValue = currentPriceCents / 100;
                    const frameLabel = selectedFrameType
                      ? getFrameTypeLabel(selectedFrameType, selectedPrintOption ?? undefined)
                      : '';

                    let lineName = product.name;
                    let cartId = `${product.id}-${selectedSize || 'default'}-${selectedPrintOption || 'original'}-${selectedFrameType || 'none'}`;

                    if (
                      originalBundleEnabled &&
                      activeOriginalBundle &&
                      selectedOriginalEdition
                    ) {
                      const suffix = formatOriginalBundleCartLineSuffix({
                        bundle: activeOriginalBundle,
                        edition: selectedOriginalEdition,
                        panelId:
                          selectedOriginalEdition === 'individual'
                            ? selectedOriginalPanelId
                            : null,
                      });
                      lineName = `${product.name} — ${suffix}`;
                      cartId = buildOriginalBundleCartItemId({
                        productId: product.id,
                        edition: selectedOriginalEdition,
                        panelId:
                          selectedOriginalEdition === 'individual'
                            ? selectedOriginalPanelId
                            : null,
                      });
                    } else if (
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
                      originalEdition: selectedOriginalEdition || undefined,
                      originalPanelId:
                        selectedOriginalEdition === 'individual'
                          ? selectedOriginalPanelId || undefined
                          : undefined,
                      originalPanelLabel:
                        selectedOriginalEdition === 'individual' &&
                        selectedOriginalPanelId &&
                        activeOriginalBundle
                          ? getOriginalPanelLabel(activeOriginalBundle, selectedOriginalPanelId)
                          : undefined,
                      assetUrl: selectedImage,
                      productId: product.dbProductId,
                      variantId: product.dbVariantId,
                      variantSku: product.variantSku,
                      contentId: currentContentId,
                    });

                    setIsOpen(true);
                  }}
                >
                  Add to Cart
                </button>
                )}
              </div>

              <div className="product-show-price-bar" aria-live="polite">
                <span className="product-show-price-label">Price</span>
                <p className="product-show-price-display">{currentPriceDisplay}</p>
              </div>
            </div>
          </div>

          {/* Gallery — right panel on desktop */}
          <div
            className={`product-show-gallery${
              product.isPrint ? '' : ' is-original'
            }`}
          >
              {product.isPrint ? (
                <>
                  <div
                    className={`product-show-print-stage${
                      printGalleryView === 'print' ? ' is-fullprint' : ''
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {printGalleryView === 'wall' ? (
                        <motion.div
                          key="wall"
                          className="product-show-wall-stage"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.28 }}
                        >
                          <div
                            className="absolute inset-0 overflow-hidden"
                            style={{
                              backgroundImage: `url('${mockupBackgroundUrl}')`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }}
                            aria-hidden
                          />
                          {mockupPanelImages.map((panel, index) => {
                            const leftPct =
                              mockupArtworkLayout.groupLeftPct +
                              index *
                                (mockupArtworkLayout.panelWidthPct +
                                  (mockupArtworkLayout.gapPct ?? MOCKUP_PANEL_GAP_PCT));
                            const usesAspectBox =
                              mockupArtworkLayout.mode === 'preview-tall' ||
                              mockupArtworkLayout.mode === 'preview-set';
                            const panelAspect = resolvePanelAspect(
                              panel.id,
                              usesAspectBox
                                ? null
                                : mockupSizeDims
                                  ? mockupSizeDims.heightInches / mockupSizeDims.widthInches
                                  : null
                            );
                            /** Set pairs share one box size so panels match on the wall. */
                            const boxAspect =
                              mockupArtworkLayout.mode === 'preview-set'
                                ? pairMockupLayoutAspect
                                : panelAspect;

                            return (
                              <motion.div
                                key={panel.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: index * 0.05 }}
                                className="absolute shadow-xl z-[1]"
                                style={{
                                  left: `${leftPct}%`,
                                  top: `${mockupArtworkLayout.topPct}%`,
                                  ...(mockupArtworkLayout.mode === 'sized'
                                    ? {
                                        width: `${mockupArtworkLayout.panelWidthPct}%`,
                                        height: `${mockupArtworkLayout.heightPct}%`,
                                        aspectRatio: mockupArtworkLayout.aspectRatio,
                                      }
                                    : usesAspectBox
                                      ? {
                                          width: `${mockupArtworkLayout.panelWidthPct}%`,
                                          aspectRatio: `${1 / boxAspect}`,
                                        }
                                      : {
                                          width: `${mockupArtworkLayout.panelWidthPct}%`,
                                        }),
                                  backgroundColor: useSizedContainMat
                                    ? frameStyle.backgroundColor || MOCKUP_MAT_COLOR
                                    : frameStyle.backgroundColor || 'transparent',
                                  boxShadow: frameStyle.frameShadow,
                                  overflow: 'hidden',
                                }}
                              >
                                {useSizedContainMat ? (
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: '100%',
                                      height: '100%',
                                      backgroundColor: MOCKUP_MAT_COLOR,
                                      overflow: 'hidden',
                                    }}
                                  >
                                    <Image
                                      src={panel.imageUrl}
                                      alt={panel.label}
                                      width={400}
                                      height={300}
                                      className="block max-w-none"
                                      onLoadingComplete={(img) => {
                                        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                                          setMockupPanelAspects((prev) => ({
                                            ...prev,
                                            [panel.id]: img.naturalHeight / img.naturalWidth,
                                          }));
                                        }
                                      }}
                                      style={{
                                        height: '100%',
                                        width: 'auto',
                                        maxHeight: '100%',
                                        maxWidth: '100%',
                                        objectFit: 'contain',
                                        objectPosition: 'center',
                                      }}
                                    />
                                  </div>
                                ) : (
                                  <Image
                                    src={panel.imageUrl}
                                    alt={panel.label}
                                    width={400}
                                    height={300}
                                    className="block"
                                    onLoadingComplete={(img) => {
                                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                                        setMockupPanelAspects((prev) => ({
                                          ...prev,
                                          [panel.id]: img.naturalHeight / img.naturalWidth,
                                        }));
                                      }
                                    }}
                                    style={
                                      usesAspectBox
                                        ? {
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            objectPosition: 'center',
                                            display: 'block',
                                          }
                                        : {
                                            width: '100%',
                                            height: 'auto',
                                            display: 'block',
                                          }
                                    }
                                  />
                                )}
                              </motion.div>
                            );
                          })}
                        </motion.div>
                      ) : (
                        <motion.div
                          key={`print-${currentImageIndex}`}
                          className="product-show-fullprint-stage"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.28 }}
                        >
                          <ProductImageMagnifier
                            src={allImages[currentImageIndex] ?? product.mainImage}
                            alt={`${product.name} — complete print`}
                          />
                          {allImages.length > 1 ? (
                            <>
                              <button
                                type="button"
                                className="product-show-gallery-nav product-show-gallery-nav-prev"
                                aria-label="Previous print image"
                                onClick={() =>
                                  setCurrentImageIndex((prev) =>
                                    prev <= 0 ? allImages.length - 1 : prev - 1
                                  )
                                }
                              >
                                <ChevronLeft size={28} strokeWidth={1.25} />
                              </button>
                              <button
                                type="button"
                                className="product-show-gallery-nav product-show-gallery-nav-next"
                                aria-label="Next print image"
                                onClick={() =>
                                  setCurrentImageIndex((prev) =>
                                    prev >= allImages.length - 1 ? 0 : prev + 1
                                  )
                                }
                              >
                                <ChevronRight size={28} strokeWidth={1.25} />
                              </button>
                            </>
                          ) : null}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="product-show-thumbnails" role="tablist" aria-label="Product views">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={printGalleryView === 'wall'}
                      aria-label="Room mockup view"
                      onClick={() => setPrintGalleryView('wall')}
                      className={`product-show-thumbnail product-show-thumbnail-wall ${
                        printGalleryView === 'wall' ? 'active' : ''
                      }`}
                    >
                      <span
                        className="product-show-thumbnail-wall-bg"
                        style={{ backgroundImage: `url('${mockupBackgroundUrl}')` }}
                        aria-hidden
                      />
                      <span className="product-show-thumbnail-wall-frame" aria-hidden>
                        <Image
                          src={allImages[0] ?? product.mainImage}
                          alt=""
                          width={48}
                          height={64}
                          className="product-show-thumbnail-wall-art"
                        />
                      </span>
                    </button>

                    <span className="product-show-thumbnails-divider" aria-hidden />

                    {allImages.map((image, index) => (
                      <button
                        key={`print-thumb-${image}-${index}`}
                        type="button"
                        role="tab"
                        aria-selected={
                          printGalleryView === 'print' && currentImageIndex === index
                        }
                        aria-label={`${product.name} complete print${
                          allImages.length > 1 ? ` ${index + 1}` : ''
                        }`}
                        onClick={() => {
                          setPrintGalleryView('print');
                          setCurrentImageIndex(index);
                        }}
                        className={`product-show-thumbnail product-show-thumbnail--print ${
                          printGalleryView === 'print' && currentImageIndex === index
                            ? 'active'
                            : ''
                        }`}
                      >
                        <Image
                          src={image}
                          alt=""
                          width={56}
                          height={80}
                          className="product-show-thumbnail-media"
                        />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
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
                        fill
                        className="product-show-image-media"
                        sizes="(min-width: 1024px) 66vw, 100vw"
                        priority={currentImageIndex === 0}
                      />
                    </motion.div>
                  </div>

                  {allImages.length > 1 ? (
                    <div className="product-show-thumbnails">
                      {allImages.map((image, index) => (
                        <button
                          key={image}
                          type="button"
                          onClick={() => setCurrentImageIndex(index)}
                          className={`product-show-thumbnail ${
                            currentImageIndex === index ? 'active' : ''
                          }`}
                        >
                          <Image
                            src={image}
                            alt={`${product.name} view ${index + 1}`}
                            width={64}
                            height={64}
                            className="product-show-thumbnail-media"
                          />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
      </main>

      <Footer />
    </div>
  );
}