'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Portraits prints
const products = [
  {
    id: 1,
    name: 'Portrait Study I - Print',
    price: '$280',
    mainImage: '/images/prints/portraits-1.jpg',
    hoverImages: [
      '/images/prints/portraits-1-hover-1.jpg',
      '/images/prints/portraits-1-hover-2.jpg',
      '/images/prints/portraits-1-hover-3.jpg',
    ],
    dimensions: '24" x 32"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Limited edition print of expressive portrait capturing human emotion and character.'
  },
  {
    id: 2,
    name: 'Human Spirit - Print',
    price: '$340',
    mainImage: '/images/prints/portraits-2.jpg',
    hoverImages: [
      '/images/prints/portraits-2-hover-1.jpg',
      '/images/prints/portraits-2-hover-2.jpg',
      '/images/prints/portraits-2-hover-3.jpg',
    ],
    dimensions: '32" x 40"',
    medium: 'Archival Print',
    year: '2024',
    description: 'High-quality reproduction of contemporary portrait exploring human experience.'
  },
  {
    id: 3,
    name: 'Character Study - Print',
    price: '$260',
    mainImage: '/images/prints/portraits-3.jpg',
    hoverImages: [
      '/images/prints/portraits-3-hover-1.jpg',
      '/images/prints/portraits-3-hover-2.jpg',
      '/images/prints/portraits-3-hover-3.jpg',
    ],
    dimensions: '28" x 36"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Limited edition print of intimate portrayal of individual character.'
  },
  {
    id: 4,
    name: 'Expression Series - Print',
    price: '$320',
    mainImage: '/images/prints/portraits-4.jpg',
    hoverImages: [
      '/images/prints/portraits-4-hover-1.jpg',
      '/images/prints/portraits-4-hover-2.jpg',
      '/images/prints/portraits-4-hover-3.jpg',
    ],
    dimensions: '30" x 38"',
    medium: 'Archival Print',
    year: '2024',
    description: 'Series exploring the range of human expressions and emotional states.'
  },
  {
    id: 5,
    name: 'Identity Portrait - Print',
    price: '$290',
    mainImage: '/images/prints/portraits-5.jpg',
    hoverImages: [
      '/images/prints/portraits-5-hover-1.jpg',
      '/images/prints/portraits-5-hover-2.jpg',
      '/images/prints/portraits-5-hover-3.jpg',
    ],
    dimensions: '24" x 30"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Modern interpretation of portrait painting with contemporary sensibilities.'
  },
  {
    id: 6,
    name: 'Soul Portrait - Print',
    price: '$360',
    mainImage: '/images/prints/portraits-6.jpg',
    hoverImages: [
      '/images/prints/portraits-6-hover-1.jpg',
      '/images/prints/portraits-6-hover-2.jpg',
      '/images/prints/portraits-6-hover-3.jpg',
    ],
    dimensions: '36" x 48"',
    medium: 'Archival Print',
    year: '2024',
    description: 'Large-scale print capturing the spiritual essence of the subject.'
  },
];

export default function PrintsPortraitsPage() {
  return (
    <ProductGallery
      title="PORTRAITS PRINTS"
      description="Limited edition prints of expressive human portraits capturing emotion and identity"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Portraits",
        current: "Portrait Study I"
      }}
      baseUrl="/artwork/prints/portraits"
    />
  );
} 