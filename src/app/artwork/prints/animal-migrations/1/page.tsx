'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Migration Patterns I - Print with configuration options
const product = {
  id: 1,
  name: 'Migration Patterns I - Print',
  price: '$240',
  mainImage: '/images/prints/animal-migrations-1.jpg',
  hoverImages: [
    '/images/prints/animal-migrations-1-hover-1.jpg',
    '/images/prints/animal-migrations-1-hover-2.jpg',
    '/images/prints/animal-migrations-1-hover-3.jpg',
  ],
  dimensions: '24" x 32"',
  medium: 'Giclee Print',
  year: '2024',
  description: 'Limited edition print of the dynamic composition capturing wildlife migration. This high-quality reproduction maintains the energy and flow of the original work, making the beauty of animal migration patterns accessible to art collectors and nature enthusiasts.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (32" x 40")'],
      scrollFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")'],
      noFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (32" x 40")']
    },
    paper: {
      fullFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")', 'Extra Large (24" x 32")'],
      scrollFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")'],
      noFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")', 'Extra Large (24" x 32")']
    }
  }
};

export default function PrintMigrationPatternsIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Migration Patterns I - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 