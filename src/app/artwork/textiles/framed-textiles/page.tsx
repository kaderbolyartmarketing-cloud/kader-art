'use client';

import ProductGallery from '../../../../components/product-gallery';

// Sample product data for Framed Textiles
const products = [
  {
    id: 1,
    name: 'Framed Mudcloth I',
    price: '$1,200',
    mainImage: '/images/mudcloth.jpg',
    hoverImages: [
      '/images/studio-1.jpg',
      '/images/studio-2.jpg',
      '/images/studio-3.jpg',
    ],
    dimensions: '30" x 40"',
    medium: 'Mudcloth in Maple Frame',
    year: '2024',
    description: 'Traditional mudcloth professionally framed with UV-protective acrylic.'
  },
  {
    id: 2,
    name: 'Textile Composition – Framed',
    price: '$1,450',
    mainImage: '/images/creative.jpg',
    hoverImages: [
      '/images/artistic.jpg',
      '/images/journey.jpg',
      '/images/studio-4.jpg',
    ],
    dimensions: '32" x 42"',
    medium: 'Handwoven Textile in Walnut Frame',
    year: '2024',
    description: 'Handwoven textile mounted and framed to museum standards.'
  },
  {
    id: 3,
    name: 'Geometric Textile – Framed',
    price: '$1,350',
    mainImage: '/images/original-artwork.jpg',
    hoverImages: [
      '/images/new-1.jpg',
      '/images/new-2.jpg',
      '/images/slider3.jpg',
    ],
    dimensions: '28" x 36"',
    medium: 'Cotton Textile in Black Frame',
    year: '2024',
    description: 'Geometric pattern textile with archival backing and float mount.'
  },
];

export default function FramedTextilesPage() {
  return (
    <ProductGallery
      title="FRAMED TEXTILES"
      description="Curated textiles professionally framed for ready display"
      products={products}
      breadcrumbPath={{
        artwork: 'Artwork',
        category: 'Textiles',
        subcategory: 'Framed Textiles',
        current: products[0].name,
      }}
      baseUrl="/artwork/textiles/framed-textiles"
    />
  );
}


