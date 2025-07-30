'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Portrait Study I
const product = {
  id: 1,
  name: 'Portrait Study I',
  price: '$2,800',
  mainImage: '/images/paintings/portraits-1.jpg',
  hoverImages: [
    '/images/paintings/portraits-1-hover-1.jpg',
    '/images/paintings/portraits-1-hover-2.jpg',
    '/images/paintings/portraits-1-hover-3.jpg',
  ],
  dimensions: '36" x 48"',
  medium: 'Oil on Canvas',
  year: '2024',
  description: 'Expressive portrait capturing the essence of human emotion and character. This contemporary work explores the depth of human experience through masterful brushwork and thoughtful composition. The artist\'s use of light and shadow creates a compelling narrative that draws the viewer into the subject\'s inner world.',
  isPrint: false
};

export default function PortraitStudyIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Portrait Study I"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 