'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Soul Portrait
const product = {
  id: 6,
  name: 'Soul Portrait',
  price: '$3,600',
  mainImage: '/images/paintings/portraits-6.jpg',
  hoverImages: [
    '/images/paintings/portraits-6-hover-1.jpg',
    '/images/paintings/portraits-6-hover-2.jpg',
    '/images/paintings/portraits-6-hover-3.jpg',
  ],
  dimensions: '52" x 64"',
  medium: 'Mixed Media on Canvas',
  year: '2024',
  description: 'Large-scale portrait capturing the spiritual essence of the subject. This monumental work transcends traditional portraiture to explore the metaphysical aspects of human existence. Through layered techniques and symbolic elements, the artist creates a visual meditation on the soul\'s journey and the eternal nature of human consciousness.',
  isPrint: false
};

export default function SoulPortraitPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Soul Portrait"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 