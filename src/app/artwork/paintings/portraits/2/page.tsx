'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Human Spirit
const product = {
  id: 2,
  name: 'Human Spirit',
  price: '$3,400',
  mainImage: '/images/paintings/portraits-2.jpg',
  hoverImages: [
    '/images/paintings/portraits-2-hover-1.jpg',
    '/images/paintings/portraits-2-hover-2.jpg',
    '/images/paintings/portraits-2-hover-3.jpg',
  ],
  dimensions: '48" x 60"',
  medium: 'Acrylic on Canvas',
  year: '2024',
  description: 'Contemporary portrait exploring the depth of human experience and identity. This large-scale work delves into the complexity of human emotion through bold color choices and expressive brushwork. The composition invites viewers to contemplate the universal aspects of human consciousness and spiritual depth.',
  isPrint: false
};

export default function HumanSpiritPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Human Spirit"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 