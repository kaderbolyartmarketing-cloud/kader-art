'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Herd Dynamics - Print with configuration options
const product = {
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
  description: 'Large-scale print exploring the social dynamics of migrating animal groups. This limited edition reproduction captures the complex interactions and collective behavior of wildlife, making this fascinating study of animal sociology accessible to art collectors.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (24" x 32")', 'Medium (32" x 40")', 'Large (36" x 48")', 'Extra Large (48" x 60")'],
      scrollFrame: ['Small (24" x 32")', 'Medium (32" x 40")', 'Large (36" x 48")'],
      noFrame: ['Small (24" x 32")', 'Medium (32" x 40")', 'Large (36" x 48")', 'Extra Large (48" x 60")']
    },
    paper: {
      fullFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")', 'Extra Large (36" x 48")'],
      scrollFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")'],
      noFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")', 'Extra Large (36" x 48")']
    }
  }
};

export default function PrintHerdDynamicsPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Herd Dynamics - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 