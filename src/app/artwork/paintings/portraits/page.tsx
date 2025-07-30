'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Portraits paintings
const products = [
  {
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
    description: 'Expressive portrait capturing the essence of human emotion and character.'
  },
  {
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
    description: 'Contemporary portrait exploring the depth of human experience and identity.'
  },
  {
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
    description: 'Intimate portrayal of individual character and personal narrative.'
  },
  {
    id: 4,
    name: 'Expression Series',
    price: '$3,200',
    mainImage: '/images/paintings/portraits-4.jpg',
    hoverImages: [
      '/images/paintings/portraits-4-hover-1.jpg',
      '/images/paintings/portraits-4-hover-2.jpg',
      '/images/paintings/portraits-4-hover-3.jpg',
    ],
    dimensions: '44" x 56"',
    medium: 'Oil on Canvas',
    year: '2024',
    description: 'Series exploring the range of human expressions and emotional states.'
  },
  {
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
    description: 'Modern interpretation of portrait painting with contemporary sensibilities.'
  },
  {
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
    description: 'Large-scale portrait capturing the spiritual essence of the subject.'
  },
];

export default function PortraitsPage() {
  return (
    <ProductGallery
      title="PORTRAITS"
      description="Expressive human portraits capturing emotion, character, and identity"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Portraits",
        current: "Portraits"
      }}
      baseUrl="/artwork/paintings/portraits"
    />
  );
} 