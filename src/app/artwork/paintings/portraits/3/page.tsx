'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Character Study
const product = {
  id: 3,
  name: 'Character Study',
  price: '$2,600',
  mainImage: '/images/paintings/portraits-3.jpg',
  hoverImages: [
    '/images/paintings/portraits-3-hover-1.jpg',
    '/images/paintings/portraits-3-hover-2.jpg',
    '/images/paintings/portraits-3-hover-3.jpg',
  ],
  dimensions: '40" x 52"',
  medium: 'Mixed Media on Canvas',
  year: '2024',
  description: 'Intimate portrayal of individual character and personal narrative. This mixed media work combines traditional painting techniques with contemporary elements, creating a rich texture that reflects the complexity of human personality. The artist\'s attention to detail captures the subtle nuances that define individual character.',
  isPrint: false
};

export default function CharacterStudyPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Character Study"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 