'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Migration Patterns I
const product = {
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
  description: 'A dynamic composition capturing the movement of wildlife across changing landscapes. This piece explores the natural rhythms of animal migration, with bold brushstrokes and vibrant color transitions that evoke the energy and flow of wildlife movement.',
  isPrint: false
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AnimalMigrationsProductPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Original Paintings",
        subcategory: "Animal Migrations",
        current: "Migration Patterns I"
      }}
      baseUrl="/artwork/paintings/animal-migrations"
    />
  );
} 