'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Abstracts paintings
const products = [
  {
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
    description: 'Contemporary abstract composition exploring color relationships and visual rhythm.'
  },
  {
    id: 2,
    name: 'Form and Space',
    price: '$3,200',
    mainImage: '/images/paintings/abstracts-2.jpg',
    hoverImages: [
      '/images/paintings/abstracts-2-hover-1.jpg',
      '/images/paintings/abstracts-2-hover-2.jpg',
      '/images/paintings/abstracts-2-hover-3.jpg',
    ],
    dimensions: '48" x 60"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Dynamic abstract work investigating the relationship between form and negative space.'
  },
  {
    id: 3,
    name: 'Color Theory Study',
    price: '$2,600',
    mainImage: '/images/paintings/abstracts-3.jpg',
    hoverImages: [
      '/images/paintings/abstracts-3-hover-1.jpg',
      '/images/paintings/abstracts-3-hover-2.jpg',
      '/images/paintings/abstracts-3-hover-3.jpg',
    ],
    dimensions: '40" x 52"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Exploration of color theory through abstract geometric compositions.'
  },
  {
    id: 4,
    name: 'Gestural Expression',
    price: '$3,400',
    mainImage: '/images/paintings/abstracts-4.jpg',
    hoverImages: [
      '/images/paintings/abstracts-4-hover-1.jpg',
      '/images/paintings/abstracts-4-hover-2.jpg',
      '/images/paintings/abstracts-4-hover-3.jpg',
    ],
    dimensions: '44" x 56"',
    medium: 'Oil on Canvas',
    year: '2024',
    description: 'Expressive abstract painting emphasizing gesture and emotional content.'
  },
  {
    id: 5,
    name: 'Geometric Balance',
    price: '$2,400',
    mainImage: '/images/paintings/abstracts-5.jpg',
    hoverImages: [
      '/images/paintings/abstracts-5-hover-1.jpg',
      '/images/paintings/abstracts-5-hover-2.jpg',
      '/images/paintings/abstracts-5-hover-3.jpg',
    ],
    dimensions: '36" x 44"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Structured abstract composition with geometric forms and balanced composition.'
  },
  {
    id: 6,
    name: 'Organic Flow',
    price: '$3,600',
    mainImage: '/images/paintings/abstracts-6.jpg',
    hoverImages: [
      '/images/paintings/abstracts-6-hover-1.jpg',
      '/images/paintings/abstracts-6-hover-2.jpg',
      '/images/paintings/abstracts-6-hover-3.jpg',
    ],
    dimensions: '52" x 64"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Large-scale abstract work with organic forms and flowing movement patterns.'
  },
];

export default function AbstractsPage() {
  return (
    <ProductGallery
      title="ABSTRACTS"
      description="Contemporary abstract works exploring form, color, and visual expression"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Abstracts",
        current: "Abstracts"
      }}
      baseUrl="/artwork/paintings/abstracts"
    />
  );
} 