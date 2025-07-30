'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Abstract Harmony I
const product = {
  id: 1,
  name: 'Abstract Harmony I',
  price: '$2,800',
  mainImage: '/images/paintings/abstracts-1.jpg',
  hoverImages: [
    '/images/paintings/abstracts-1-hover-1.jpg',
    '/images/paintings/abstracts-1-hover-2.jpg',
    '/images/paintings/abstracts-1-hover-3.jpg',
  ],
  dimensions: '36" x 48"',
  medium: 'Oil on Canvas',
  year: '2024',
  description: 'Contemporary abstract composition exploring color relationships and visual rhythm. This work demonstrates the artist\'s mastery of abstract expressionism through dynamic brushwork and sophisticated color theory. The composition creates a harmonious balance between chaos and order, inviting viewers to explore the depths of pure visual experience.',
  isPrint: false
};

export default function AbstractHarmonyIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Abstracts",
        current: "Abstract Harmony I"
      }}
      baseUrl="/artwork/paintings/abstracts"
    />
  );
} 