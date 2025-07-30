'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Migration Rhythm - Print with configuration options
const product = {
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
  description: 'Rhythmic composition inspired by natural patterns of animal migration. This limited edition print captures the flowing movement and natural rhythms of wildlife migration, making this dynamic work accessible to collectors who appreciate both artistic expression and natural phenomena.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (30" x 38")', 'Extra Large (40" x 48")'],
      scrollFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (30" x 38")'],
      noFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (30" x 38")', 'Extra Large (40" x 48")']
    },
    paper: {
      fullFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (30" x 38")'],
      scrollFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")'],
      noFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (30" x 38")']
    }
  }
};

export default function PrintMigrationRhythmPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Migration Rhythm - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 