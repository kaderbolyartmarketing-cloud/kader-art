'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Landscapes paintings
const products = [
  {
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
    description: 'Dramatic mountain landscape with dynamic light and atmospheric perspective.'
  },
  {
    id: 2,
    name: 'Urban Horizon',
    price: '$3,000',
    mainImage: '/images/paintings/landscapes-2.jpg',
    hoverImages: [
      '/images/paintings/landscapes-2-hover-1.jpg',
      '/images/paintings/landscapes-2-hover-2.jpg',
      '/images/paintings/landscapes-2-hover-3.jpg',
    ],
    dimensions: '48" x 60"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Contemporary urban landscape exploring the intersection of nature and city.'
  },
  {
    id: 3,
    name: 'Coastal Reflections',
    price: '$2,800',
    mainImage: '/images/paintings/landscapes-3.jpg',
    hoverImages: [
      '/images/paintings/landscapes-3-hover-1.jpg',
      '/images/paintings/landscapes-3-hover-2.jpg',
      '/images/paintings/landscapes-3-hover-3.jpg',
    ],
    dimensions: '40" x 52"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Serene coastal scene with reflective water and changing light conditions.'
  },
  {
    id: 4,
    name: 'Desert Dunes',
    price: '$3,200',
    mainImage: '/images/paintings/landscapes-4.jpg',
    hoverImages: [
      '/images/paintings/landscapes-4-hover-1.jpg',
      '/images/paintings/landscapes-4-hover-2.jpg',
      '/images/paintings/landscapes-4-hover-3.jpg',
    ],
    dimensions: '44" x 56"',
    medium: 'Oil on Canvas',
    year: '2024',
    description: 'Abstract interpretation of desert landscape with flowing sand formations.'
  },
  {
    id: 5,
    name: 'Forest Canopy',
    price: '$2,400',
    mainImage: '/images/paintings/landscapes-5.jpg',
    hoverImages: [
      '/images/paintings/landscapes-5-hover-1.jpg',
      '/images/paintings/landscapes-5-hover-2.jpg',
      '/images/paintings/landscapes-5-hover-3.jpg',
    ],
    dimensions: '36" x 44"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Lush forest scene with intricate detail and natural color harmonies.'
  },
  {
    id: 6,
    name: 'Rural Pastoral',
    price: '$3,400',
    mainImage: '/images/paintings/landscapes-6.jpg',
    hoverImages: [
      '/images/paintings/landscapes-6-hover-1.jpg',
      '/images/paintings/landscapes-6-hover-2.jpg',
      '/images/paintings/landscapes-6-hover-3.jpg',
    ],
    dimensions: '52" x 64"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Peaceful rural landscape celebrating the beauty of agricultural countryside.'
  },
];

export default function LandscapesPage() {
  return (
    <ProductGallery
      title="LANDSCAPES"
      description="Natural and urban landscapes capturing the beauty of diverse environments"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Landscapes",
        current: "Landscapes"
      }}
      baseUrl="/artwork/paintings/landscapes"
    />
  );
} 