'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Expression Series
const product = {
  id: 4,
  name: 'Expression Series',
  price: '$3,200',
  mainImage: '/images/paintings/portraits-4.jpg',
  hoverImages: [
    '/images/paintings/portraits-4-hover-1.jpg',
    '/images/paintings/portraits-4-hover-2.jpg',
    '/images/paintings/portraits-4-hover-3.jpg',
  ],
  dimensions: '44" x 56"',
  medium: 'Oil on Canvas',
  year: '2024',
  description: 'Series exploring the range of human expressions and emotional states. This work captures the fleeting moments of human emotion through masterful use of light and shadow. The artist\'s technique emphasizes the transient nature of expression while revealing the deeper emotional truths that connect all humanity.',
  isPrint: false
};

export default function ExpressionSeriesPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Expression Series"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 