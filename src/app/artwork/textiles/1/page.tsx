'use client';

import ProductShow from '../../../../components/product-show';

// Sample product data for Woven Narrative I
const product = {
  id: 1,
  name: 'Woven Narrative I',
  price: '$1,800',
  mainImage: '/images/textiles/woven-narrative-1.jpg',
  hoverImages: [
    '/images/textiles/woven-narrative-1-hover-1.jpg',
    '/images/textiles/woven-narrative-1-hover-2.jpg',
    '/images/textiles/woven-narrative-1-hover-3.jpg',
  ],
  dimensions: '48" x 72"',
  medium: 'Handwoven Cotton',
  year: '2024',
  description: 'Handcrafted textile piece exploring traditional weaving techniques with contemporary design. This work combines age-old craftsmanship with modern aesthetic sensibilities, creating a rich tapestry of texture and color. The artist\'s mastery of traditional techniques brings new life to ancient practices.',
  isPrint: false
};

export default function WovenNarrativeIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Textiles",
        subcategory: "Textiles",
        current: "Woven Narrative I"
      }}
      baseUrl="/artwork/textiles"
    />
  );
} 