'use client';

import ProductGallery from '../../../components/product-gallery';

// Sample product data for Furniture
const products = [
  {
    id: 1,
    name: 'Handcrafted Coffee Table',
    price: '$2,400',
    mainImage: '/images/furniture/coffee-table-1.jpg',
    hoverImages: [
      '/images/furniture/coffee-table-1-hover-1.jpg',
      '/images/furniture/coffee-table-1-hover-2.jpg',
      '/images/furniture/coffee-table-1-hover-3.jpg',
    ],
    dimensions: '48" x 24" x 18"',
    medium: 'Reclaimed Oak',
    year: '2024',
    description: 'Handcrafted coffee table featuring reclaimed oak with live edge details and custom metal legs.'
  },
  {
    id: 2,
    name: 'Artisan Dining Table',
    price: '$3,200',
    mainImage: '/images/furniture/dining-table-1.jpg',
    hoverImages: [
      '/images/furniture/dining-table-1-hover-1.jpg',
      '/images/furniture/dining-table-1-hover-2.jpg',
      '/images/furniture/dining-table-1-hover-3.jpg',
    ],
    dimensions: '84" x 42" x 30"',
    medium: 'Walnut and Steel',
    year: '2024',
    description: 'Contemporary dining table combining rich walnut top with industrial steel base for modern elegance.'
  },
  {
    id: 3,
    name: 'Sculptural Sideboard',
    price: '$2,800',
    mainImage: '/images/furniture/sideboard-1.jpg',
    hoverImages: [
      '/images/furniture/sideboard-1-hover-1.jpg',
      '/images/furniture/sideboard-1-hover-2.jpg',
      '/images/furniture/sideboard-1-hover-3.jpg',
    ],
    dimensions: '60" x 20" x 32"',
    medium: 'Ash Wood',
    year: '2024',
    description: 'Functional art piece serving as both storage and sculptural element with flowing organic lines.'
  },
  {
    id: 4,
    name: 'Custom Bookshelf',
    price: '$1,900',
    mainImage: '/images/furniture/bookshelf-1.jpg',
    hoverImages: [
      '/images/furniture/bookshelf-1-hover-1.jpg',
      '/images/furniture/bookshelf-1-hover-2.jpg',
      '/images/furniture/bookshelf-1-hover-3.jpg',
    ],
    dimensions: '72" x 12" x 84"',
    medium: 'Cherry Wood',
    year: '2024',
    description: 'Floor-to-ceiling bookshelf with integrated lighting and adjustable shelving for maximum functionality.'
  },
  {
    id: 5,
    name: 'Artistic Console Table',
    price: '$1,600',
    mainImage: '/images/furniture/console-table-1.jpg',
    hoverImages: [
      '/images/furniture/console-table-1-hover-1.jpg',
      '/images/furniture/console-table-1-hover-2.jpg',
      '/images/furniture/console-table-1-hover-3.jpg',
    ],
    dimensions: '48" x 16" x 32"',
    medium: 'Maple and Glass',
    year: '2024',
    description: 'Sleek console table featuring maple frame with tempered glass top and integrated storage compartments.'
  },
  {
    id: 6,
    name: 'Handcrafted Bench',
    price: '$1,200',
    mainImage: '/images/furniture/bench-1.jpg',
    hoverImages: [
      '/images/furniture/bench-1-hover-1.jpg',
      '/images/furniture/bench-1-hover-2.jpg',
      '/images/furniture/bench-1-hover-3.jpg',
    ],
    dimensions: '48" x 18" x 18"',
    medium: 'Cedar and Leather',
    year: '2024',
    description: 'Rustic bench combining aromatic cedar with hand-stitched leather upholstery for comfort and style.'
  },
];

export default function FurniturePage() {
  return (
    <ProductGallery
      title="FURNITURE"
      description="Handcrafted furniture pieces that blend artistic vision with functional design"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Furniture",
        subcategory: "Furniture",
        current: "Furniture"
      }}
      baseUrl="/artwork/furniture"
    />
  );
}
