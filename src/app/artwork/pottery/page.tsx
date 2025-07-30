'use client';

import ProductGallery from '../../../components/product-gallery';

// Sample product data for Pottery
const products = [
  {
    id: 1,
    name: 'Ceramic Vessel I',
    price: '$450',
    mainImage: '/images/pottery/ceramic-vessel-1.jpg',
    hoverImages: [
      '/images/pottery/ceramic-vessel-1-hover-1.jpg',
      '/images/pottery/ceramic-vessel-1-hover-2.jpg',
      '/images/pottery/ceramic-vessel-1-hover-3.jpg',
    ],
    dimensions: '12" x 8" x 8"',
    medium: 'Stoneware',
    year: '2024',
    description: 'Hand-thrown ceramic vessel with organic form and natural glaze finish.'
  },
  {
    id: 2,
    name: 'Sculptural Pottery',
    price: '$680',
    mainImage: '/images/pottery/sculptural-pottery-1.jpg',
    hoverImages: [
      '/images/pottery/sculptural-pottery-1-hover-1.jpg',
      '/images/pottery/sculptural-pottery-1-hover-2.jpg',
      '/images/pottery/sculptural-pottery-1-hover-3.jpg',
    ],
    dimensions: '16" x 12" x 10"',
    medium: 'Porcelain',
    year: '2024',
    description: 'Contemporary sculptural piece exploring the relationship between form and function.'
  },
  {
    id: 3,
    name: 'Functional Ceramics',
    price: '$320',
    mainImage: '/images/pottery/functional-ceramics-1.jpg',
    hoverImages: [
      '/images/pottery/functional-ceramics-1-hover-1.jpg',
      '/images/pottery/functional-ceramics-1-hover-2.jpg',
      '/images/pottery/functional-ceramics-1-hover-3.jpg',
    ],
    dimensions: '8" x 6" x 6"',
    medium: 'Earthenware',
    year: '2024',
    description: 'Handcrafted functional pottery with traditional techniques and modern aesthetics.'
  },
  {
    id: 4,
    name: 'Ceramic Installation',
    price: '$890',
    mainImage: '/images/pottery/ceramic-installation-1.jpg',
    hoverImages: [
      '/images/pottery/ceramic-installation-1-hover-1.jpg',
      '/images/pottery/ceramic-installation-1-hover-2.jpg',
      '/images/pottery/ceramic-installation-1-hover-3.jpg',
    ],
    dimensions: '20" x 18" x 14"',
    medium: 'Mixed Clay Bodies',
    year: '2024',
    description: 'Large-scale ceramic installation piece exploring texture, form, and space.'
  },
  {
    id: 5,
    name: 'Decorative Pottery',
    price: '$380',
    mainImage: '/images/pottery/decorative-pottery-1.jpg',
    hoverImages: [
      '/images/pottery/decorative-pottery-1-hover-1.jpg',
      '/images/pottery/decorative-pottery-1-hover-2.jpg',
      '/images/pottery/decorative-pottery-1-hover-3.jpg',
    ],
    dimensions: '10" x 8" x 8"',
    medium: 'Stoneware with Glaze',
    year: '2024',
    description: 'Decorative ceramic piece with intricate surface decoration and vibrant glazes.'
  },
  {
    id: 6,
    name: 'Ceramic Sculpture',
    price: '$750',
    mainImage: '/images/pottery/ceramic-sculpture-1.jpg',
    hoverImages: [
      '/images/pottery/ceramic-sculpture-1-hover-1.jpg',
      '/images/pottery/ceramic-sculpture-1-hover-2.jpg',
      '/images/pottery/ceramic-sculpture-1-hover-3.jpg',
    ],
    dimensions: '14" x 12" x 10"',
    medium: 'Porcelain and Stoneware',
    year: '2024',
    description: 'Contemporary ceramic sculpture exploring abstract forms and material properties.'
  },
];

export default function PotteryPage() {
  return (
    <ProductGallery
      title="POTTERY"
      description="Handcrafted ceramic and pottery pieces exploring form, function, and artistic expression"
      products={products}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Pottery",
        subcategory: "Pottery",
        current: "Pottery"
      }}
      baseUrl="/artwork/pottery"
    />
  );
} 