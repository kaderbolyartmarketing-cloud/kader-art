'use client';

import ProductGallery from '../../../components/product-gallery';

// Sample product data for Textiles
const products = [
  {
    id: 1,
    name: 'Woven Narrative I',
    price: '$1,800',
    mainImage: '/images/textiles/woven-narrative-1.jpg',
    hoverImages: [
      '/images/textiles/woven-narrative-1-hover-1.jpg',
      '/images/textiles/woven-narrative-1-hover-2.jpg',
      '/images/textiles/woven-narrative-1-hover-3.jpg',
    ],
    dimensions: '48" x 72"',
    medium: 'Handwoven Cotton',
    year: '2024',
    description: 'Handcrafted textile piece exploring traditional weaving techniques with contemporary design.'
  },
  {
    id: 2,
    name: 'Textile Tapestry',
    price: '$2,200',
    mainImage: '/images/textiles/textile-tapestry-1.jpg',
    hoverImages: [
      '/images/textiles/textile-tapestry-1-hover-1.jpg',
      '/images/textiles/textile-tapestry-1-hover-2.jpg',
      '/images/textiles/textile-tapestry-1-hover-3.jpg',
    ],
    dimensions: '60" x 84"',
    medium: 'Mixed Fiber Tapestry',
    year: '2024',
    description: 'Large-scale tapestry combining natural and synthetic fibers for rich texture and color.'
  },
  {
    id: 3,
    name: 'Fiber Art Composition',
    price: '$1,600',
    mainImage: '/images/textiles/fiber-art-1.jpg',
    hoverImages: [
      '/images/textiles/fiber-art-1-hover-1.jpg',
      '/images/textiles/fiber-art-1-hover-2.jpg',
      '/images/textiles/fiber-art-1-hover-3.jpg',
    ],
    dimensions: '36" x 48"',
    medium: 'Hand-dyed Silk',
    year: '2024',
    description: 'Contemporary fiber art piece using hand-dyed silk with intricate stitching patterns.'
  },
  {
    id: 4,
    name: 'Textile Wall Hanging',
    price: '$1,900',
    mainImage: '/images/textiles/wall-hanging-1.jpg',
    hoverImages: [
      '/images/textiles/wall-hanging-1-hover-1.jpg',
      '/images/textiles/wall-hanging-1-hover-2.jpg',
      '/images/textiles/wall-hanging-1-hover-3.jpg',
    ],
    dimensions: '42" x 60"',
    medium: 'Wool and Cotton Blend',
    year: '2024',
    description: 'Decorative wall hanging featuring geometric patterns and natural fiber textures.'
  },
  {
    id: 5,
    name: 'Fabric Sculpture',
    price: '$2,400',
    mainImage: '/images/textiles/fabric-sculpture-1.jpg',
    hoverImages: [
      '/images/textiles/fabric-sculpture-1-hover-1.jpg',
      '/images/textiles/fabric-sculpture-1-hover-2.jpg',
      '/images/textiles/fabric-sculpture-1-hover-3.jpg',
    ],
    dimensions: '24" x 24" x 12"',
    medium: 'Mixed Media Textile',
    year: '2024',
    description: 'Three-dimensional textile sculpture exploring form, texture, and space.'
  },
  {
    id: 6,
    name: 'Traditional Weaving',
    price: '$1,400',
    mainImage: '/images/textiles/traditional-weaving-1.jpg',
    hoverImages: [
      '/images/textiles/traditional-weaving-1-hover-1.jpg',
      '/images/textiles/traditional-weaving-1-hover-2.jpg',
      '/images/textiles/traditional-weaving-1-hover-3.jpg',
    ],
    dimensions: '30" x 40"',
    medium: 'Handwoven Linen',
    year: '2024',
    description: 'Traditional handwoven piece using natural linen with contemporary color palette.'
  },
];

export default function TextilesPage() {
  return (
    <ProductGallery
      title="TEXTILES"
      description="Handcrafted textile artworks exploring traditional techniques and contemporary design"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Textiles",
        subcategory: "Woven Narrative",
        current: "Woven Narrative I"
      }}
      baseUrl="/artwork/textiles"
    />
  );
} 