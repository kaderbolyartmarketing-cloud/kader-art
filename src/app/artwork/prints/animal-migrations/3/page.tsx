'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Seasonal Movement - Print with configuration options
const product = {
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
  description: 'Limited edition print of seasonal wildlife migration patterns. This reproduction captures the cyclical nature of animal movement through changing seasons, making the beauty of natural rhythms accessible to collectors who appreciate both art and nature.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (18" x 22")', 'Medium (22" x 28")', 'Large (28" x 36")', 'Extra Large (36" x 44")'],
      scrollFrame: ['Small (18" x 22")', 'Medium (22" x 28")', 'Large (28" x 36")'],
      noFrame: ['Small (18" x 22")', 'Medium (22" x 28")', 'Large (28" x 36")', 'Extra Large (36" x 44")']
    },
    paper: {
      fullFrame: ['Small (14" x 18")', 'Medium (18" x 22")', 'Large (22" x 28")', 'Extra Large (28" x 36")'],
      scrollFrame: ['Small (14" x 18")', 'Medium (18" x 22")', 'Large (22" x 28")'],
      noFrame: ['Small (14" x 18")', 'Medium (18" x 22")', 'Large (22" x 28")', 'Extra Large (28" x 36")']
    }
  }
};

export default function PrintSeasonalMovementPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Seasonal Movement - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 