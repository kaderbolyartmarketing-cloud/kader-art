'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Identity Portrait
const product = {
  id: 5,
  name: 'Identity Portrait',
  price: '$2,900',
  mainImage: '/images/paintings/portraits-5.jpg',
  hoverImages: [
    '/images/paintings/portraits-5-hover-1.jpg',
    '/images/paintings/portraits-5-hover-2.jpg',
    '/images/paintings/portraits-5-hover-3.jpg',
  ],
  dimensions: '36" x 44"',
  medium: 'Acrylic on Canvas',
  year: '2024',
  description: 'Modern interpretation of portrait painting with contemporary sensibilities. This work challenges traditional portrait conventions while maintaining the emotional resonance that defines the genre. The artist\'s innovative approach explores themes of identity, representation, and the evolving nature of human self-perception.',
  isPrint: false
};

export default function IdentityPortraitPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Identity Portrait"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 