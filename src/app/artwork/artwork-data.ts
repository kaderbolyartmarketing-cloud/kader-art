// Category interface with interval property
export interface Category {
  id: string;
  name: string;
  slug: string;
  mainImage: string;
  hoverImages: string[];
  description: string;
  interval?: NodeJS.Timeout;
}

// Category data with existing images as placeholders
export const categories: Category[] = [
  {
    id: 'paintings',
    name: 'Original Paintings',
    slug: 'paintings',
    mainImage: '/images/original-artwork.jpg',
    hoverImages: [
      '/images/kader-bg-2.jpg',
      '/images/kader-bg-3.jpg',
      '/images/kader-bg-4.jpg',
    ],
    description: 'Unique hand-painted artworks'
  },
  {
    id: 'prints',
    name: 'Prints',
    slug: 'prints',
    mainImage: '/images/print-artwork.png',
    hoverImages: [
      '/images/kader-bg-3.jpg',
      '/images/kader-bg-4.jpg',
      '/images/kader-bg-5.jpg',
    ],
    description: 'Canvas Prints'
  },
  {
    id: 'textiles',
    name: 'Textiles / Mudcloths',
    slug: 'textiles',
    mainImage: '/images/mudcloth.jpg',
    hoverImages: [
      '/images/kader-bg-4.jpg',
      '/images/kader-bg-5.jpg',
      '/images/kader-bg-6.jpg',
    ],
    description: 'Handcrafted textile artworks'
  },
  {
    id: 'furniture',
    name: 'Furniture',
    slug: 'furniture',
    mainImage: '/images/furniture-artwork.jpg',
    hoverImages: [
      '/images/kader-bg-5.jpg',
      '/images/kader-bg-6.jpg',
      '/images/kader-bg-1.jpg',
    ],
    description: 'Furniture pieces'
  },
  {
    id: 'pottery',
    name: 'Pottery',
    slug: 'pottery',
    mainImage: '/images/kader-bg-4.jpg',
    hoverImages: [
      '/images/kader-bg-5.jpg',
      '/images/kader-bg-6.jpg',
      '/images/kader-bg-1.jpg',
    ],
    description: 'Ceramic and pottery pieces'
  },
];

