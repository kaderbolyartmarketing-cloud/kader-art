'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Territory Crossing - Print with configuration options
const product = {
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
  description: 'Abstract representation of animals crossing territorial boundaries. This limited edition print explores the concept of boundaries and transitions in the natural world, making this thought-provoking work accessible to collectors who appreciate both abstract art and wildlife themes.',
  isPrint: true,
  printOptions: {
    canvas: {
      fullFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 30")', 'Extra Large (32" x 40")'],
      scrollFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 30")'],
      noFrame: ['Small (16" x 20")', 'Medium (20" x 24")', 'Large (24" x 30")', 'Extra Large (32" x 40")']
    },
    paper: {
      fullFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")', 'Extra Large (24" x 30")'],
      scrollFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")'],
      noFrame: ['Small (12" x 16")', 'Medium (16" x 20")', 'Large (20" x 24")', 'Extra Large (24" x 30")']
    }
  }
};

export default function PrintTerritoryCrossingPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Animal Migrations",
        current: "Territory Crossing - Print"
      }}
      baseUrl="/artwork/prints/animal-migrations"
    />
  );
} 