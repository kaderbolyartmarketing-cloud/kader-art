'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Unframed Textiles
const products = [
  {
    id: 1,
    name: 'Mudcloth Panel I',
    price: '$680',
    mainImage: '/images/mudcloth.jpg',
    hoverImages: [
      '/images/studio-2.jpg',
      '/images/studio-3.jpg',
      '/images/studio-4.jpg',
    ],
    dimensions: '36" x 60"',
    medium: 'Traditional Mudcloth',
    year: '2024',
    description: 'Authentic mudcloth panel suitable for custom framing or wall hanging.'
  },
  {
    id: 2,
    name: 'Handwoven Cotton Textile',
    price: '$720',
    mainImage: '/images/creative.jpg',
    hoverImages: [
      '/images/artistic.jpg',
      '/images/journey.jpg',
      '/images/slider2.jpeg',
    ],
    dimensions: '40" x 70"',
    medium: 'Handwoven Cotton',
    year: '2024',
    description: 'Textile piece showcasing traditional weaving techniques and contemporary patterns.'
  },
  {
    id: 3,
    name: 'Indigo Dye Textile',
    price: '$790',
    mainImage: '/images/new-1.jpg',
    hoverImages: [
      '/images/new-2.jpg',
      '/images/slider4.jpg',
      '/images/slider5.jpeg',
    ],
    dimensions: '38" x 66"',
    medium: 'Natural Indigo on Cotton',
    year: '2024',
    description: 'Hand-dyed textile with rich indigo tones and organic patterning.'
  },
];

export default function UnframedTextilesPage() {
  return (
    <ProductGallery
      title="UNFRAMED TEXTILES"
      description="Raw textiles and mudcloths ready for custom presentation"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Textiles',
        subcategory: 'Unframed Textiles',
        current: products[0].name,
      }}
      baseUrl="/artwork/textiles/unframed-textiles"
    />
  );
}


