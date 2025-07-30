'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Mountain Vista
const product = {
  id: 1,
  name: 'Mountain Vista',
  price: '$2,600',
  mainImage: '/images/paintings/landscapes-1.jpg',
  hoverImages: [
    '/images/paintings/landscapes-1-hover-1.jpg',
    '/images/paintings/landscapes-1-hover-2.jpg',
    '/images/paintings/landscapes-1-hover-3.jpg',
  ],
  dimensions: '36" x 48"',
  medium: 'Oil on Canvas',
  year: '2024',
  description: 'Dramatic mountain landscape with dynamic light and atmospheric perspective. This work captures the majesty of natural landscapes through masterful use of color and composition. The artist\'s technique creates a sense of depth and scale that transports viewers into the heart of the wilderness.',
  isPrint: false
};

export default function MountainVistaPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Landscapes",
        current: "Mountain Vista"
      }}
      baseUrl="/artwork/paintings/landscapes"
    />
  );
} 