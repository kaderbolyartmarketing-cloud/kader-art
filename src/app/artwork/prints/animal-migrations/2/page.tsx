'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Wildlife Journey - Print with configuration options
const product = {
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
  description: 'High-quality reproduction of expressive animal migration artwork. This limited edition print captures the dynamic movement and emotional depth of the original work, making this powerful exploration of wildlife behavior accessible to art collectors and nature lovers.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")', 'Extra Large (40" x 48")'],
      scrollFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")'],
      noFrame: ['Small (20" x 24")', 'Medium (24" x 32")', 'Large (32" x 40")', 'Extra Large (40" x 48")']
    },
    paper: {
      fullFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (32" x 40")'],
      scrollFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")'],
      noFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 32")', 'Extra Large (32" x 40")']
    }
  }
};

export default function PrintWildlifeJourneyPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Wildlife Journey - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 