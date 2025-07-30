'use client';

import ProductShow from '../../../../components/product-show';

// Sample product data for Ceramic Vessel I
const product = {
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
  description: 'Hand-thrown ceramic vessel with organic form and natural glaze finish. This piece demonstrates the artist\'s mastery of traditional pottery techniques while exploring contemporary form and function. The organic shapes and natural glazes create a connection to the earth and ancient ceramic traditions.',
  isPrint: false
};

export default function CeramicVesselIPage() {
  return (
    <ProductShow
      product={product}
      breadcrumbPath={{
        artwork: "Artwork",
        category: "Pottery",
        subcategory: "Pottery",
        current: "Ceramic Vessel I"
      }}
      baseUrl="/artwork/pottery"
    />
  );
} 