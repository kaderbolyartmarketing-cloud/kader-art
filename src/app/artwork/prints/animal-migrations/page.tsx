'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Animal Migrations prints
const products = [
  {
    id: 1,
    name: 'Migration (Red Rock) - Print',
    price: '$1,100',
    mainImage: '/images/animal-migrations.jpg',
    hoverImages: [
      // '/images/prints/animal-migrations-1-hover-1.jpg',
      // '/images/prints/animal-migrations-1-hover-2.jpg',
      // '/images/prints/animal-migrations-1-hover-3.jpg',
    ],
    dimensions: '24" x 32"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Limited edition print of the dynamic composition capturing wildlife migration.'
  },
  {
    id: 2,
    name: 'Wildlife Journey - Print',
    price: '$320',
    mainImage: '/images/prints/animal-migrations-2.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-2-hover-1.jpg',
      '/images/prints/animal-migrations-2-hover-2.jpg',
      '/images/prints/animal-migrations-2-hover-3.jpg',
    ],
    dimensions: '32" x 40"',
    medium: 'Archival Print',
    year: '2024',
    description: 'High-quality reproduction of the expressive animal migration artwork.'
  },
  {
    id: 3,
    name: 'Seasonal Movement - Print',
    price: '$280',
    mainImage: '/images/prints/animal-migrations-3.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-3-hover-1.jpg',
      '/images/prints/animal-migrations-3-hover-2.jpg',
      '/images/prints/animal-migrations-3-hover-3.jpg',
    ],
    dimensions: '28" x 36"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Limited edition print of seasonal wildlife migration patterns.'
  },
  {
    id: 4,
    name: 'Herd Dynamics - Print',
    price: '$360',
    mainImage: '/images/prints/animal-migrations-4.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-4-hover-1.jpg',
      '/images/prints/animal-migrations-4-hover-2.jpg',
      '/images/prints/animal-migrations-4-hover-3.jpg',
    ],
    dimensions: '36" x 48"',
    medium: 'Archival Print',
    year: '2024',
    description: 'Large-scale print exploring the social dynamics of migrating animal groups.'
  },
  {
    id: 5,
    name: 'Territory Crossing - Print',
    price: '$260',
    mainImage: '/images/prints/animal-migrations-5.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-5-hover-1.jpg',
      '/images/prints/animal-migrations-5-hover-2.jpg',
      '/images/prints/animal-migrations-5-hover-3.jpg',
    ],
    dimensions: '24" x 30"',
    medium: 'Giclee Print',
    year: '2024',
    description: 'Abstract representation of animals crossing territorial boundaries.'
  },
  {
    id: 6,
    name: 'Migration Rhythm - Print',
    price: '$340',
    mainImage: '/images/prints/animal-migrations-6.jpg',
    hoverImages: [
      '/images/prints/animal-migrations-6-hover-1.jpg',
      '/images/prints/animal-migrations-6-hover-2.jpg',
      '/images/prints/animal-migrations-6-hover-3.jpg',
    ],
    dimensions: '30" x 38"',
    medium: 'Archival Print',
    year: '2024',
    description: 'Rhythmic composition inspired by natural patterns of animal migration.'
  },
];

export default function PrintsAnimalMigrationsPage() {
  return (
    <ProductGallery
      title="ANIMAL MIGRATIONS PRINTS"
      description="Limited edition prints capturing the movement and patterns of wildlife migration"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Migration Patterns I"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 