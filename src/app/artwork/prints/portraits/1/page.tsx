'use client';

import ProductShow from '../../../../../components/product-show';

// Sample product data for Portrait Study I - Print with configuration options
const product = {
  id: 1,
  name: 'Portrait Study I - Print',
  price: '$280',
  mainImage: '/images/prints/portraits-1.jpg',
  hoverImages: [
    '/images/prints/portraits-1-hover-1.jpg',
    '/images/prints/portraits-1-hover-2.jpg',
    '/images/prints/portraits-1-hover-3.jpg',
  ],
  dimensions: '24" x 32"',
  medium: 'Giclee Print',
  year: '2024',
  description: 'Limited edition print of expressive portrait capturing human emotion and character. This high-quality reproduction maintains the depth and nuance of the original work, making it accessible to collectors who appreciate fine art prints.',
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

export default function PrintPortraitStudyIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Prints",
        subcategory: "Portraits",
        current: "Portrait Study I - Print"
      }}
      baseUrl="/artwork/prints/portraits"
    />
  );
} 