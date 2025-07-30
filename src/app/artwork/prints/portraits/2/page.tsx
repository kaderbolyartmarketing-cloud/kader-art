'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Human Spirit - Print with configuration options
const product = {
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
  description: 'High-quality reproduction of contemporary portrait exploring human experience. This limited edition print captures the depth and nuance of the original work, making this powerful exploration of human consciousness accessible to art collectors and enthusiasts.',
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

export default function PrintHumanSpiritPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Portraits",
        current: "Human Spirit - Print"
      }}
      baseUrl="/artwork/prints/portraits"
    />
  );
} 