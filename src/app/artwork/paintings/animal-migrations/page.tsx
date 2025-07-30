'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Animal Migrations paintings
const products = [
  {
    id: 1,
    name: 'Migration Patterns I',
    price: '$2,400',
    mainImage: '/images/paintings/animal-migrations-1.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-1-hover-1.jpg',
      '/images/paintings/animal-migrations-1-hover-2.jpg',
      '/images/paintings/animal-migrations-1-hover-3.jpg',
    ],
    dimensions: '36" x 48"',
    medium: 'Oil on Canvas',
    year: '2024',
    description: 'A dynamic composition capturing the movement of wildlife across changing landscapes.'
  },
  {
    id: 2,
    name: 'Wildlife Journey',
    price: '$3,200',
    mainImage: '/images/paintings/animal-migrations-2.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-2-hover-1.jpg',
      '/images/paintings/animal-migrations-2-hover-2.jpg',
      '/images/paintings/animal-migrations-2-hover-3.jpg',
    ],
    dimensions: '48" x 60"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Expressive portrayal of animal migration with vibrant color transitions.'
  },
  {
    id: 3,
    name: 'Seasonal Movement',
    price: '$2,800',
    mainImage: '/images/paintings/animal-migrations-3.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-3-hover-1.jpg',
      '/images/paintings/animal-migrations-3-hover-2.jpg',
      '/images/paintings/animal-migrations-3-hover-3.jpg',
    ],
    dimensions: '40" x 52"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Contemporary interpretation of seasonal wildlife migration patterns.'
  },
  {
    id: 4,
    name: 'Herd Dynamics',
    price: '$3,600',
    mainImage: '/images/paintings/animal-migrations-4.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-4-hover-1.jpg',
      '/images/paintings/animal-migrations-4-hover-2.jpg',
      '/images/paintings/animal-migrations-4-hover-3.jpg',
    ],
    dimensions: '52" x 64"',
    medium: 'Oil on Canvas',
    year: '2024',
    description: 'Large-scale work exploring the social dynamics of migrating animal groups.'
  },
  {
    id: 5,
    name: 'Territory Crossing',
    price: '$2,600',
    mainImage: '/images/paintings/animal-migrations-5.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-5-hover-1.jpg',
      '/images/paintings/animal-migrations-5-hover-2.jpg',
      '/images/paintings/animal-migrations-5-hover-3.jpg',
    ],
    dimensions: '36" x 44"',
    medium: 'Acrylic on Canvas',
    year: '2024',
    description: 'Abstract representation of animals crossing territorial boundaries.'
  },
  {
    id: 6,
    name: 'Migration Rhythm',
    price: '$3,400',
    mainImage: '/images/paintings/animal-migrations-6.jpg',
    hoverImages: [
      '/images/paintings/animal-migrations-6-hover-1.jpg',
      '/images/paintings/animal-migrations-6-hover-2.jpg',
      '/images/paintings/animal-migrations-6-hover-3.jpg',
    ],
    dimensions: '44" x 56"',
    medium: 'Mixed Media on Canvas',
    year: '2024',
    description: 'Rhythmic composition inspired by the natural patterns of animal migration.'
  },
];

export default function AnimalMigrationsPage() {
  return (
    <ProductGallery
      title="ANIMAL MIGRATIONS"
      description="Dynamic compositions capturing the movement and patterns of wildlife migration"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Animal Migrations",
        current: "Animal Migrations"
      }}
      baseUrl="/artwork/paintings/animal-migrations"
    />
  );
} 