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
    mainImage: `/images/original-artwork.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-2.jpg?t=${Date.now()}`,
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
    ],
    description: 'Unique hand-painted artworks'
  },
  {
    id: 'prints',
    name: 'Prints',
    slug: 'prints',
    mainImage: `/images/print-artwork.png?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-3.jpg?t=${Date.now()}`,
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
    ],
    description: 'Canvas Prints'
  },
  {
    id: 'textiles',
    name: 'Textiles / Mudcloths',
    slug: 'textiles',
    mainImage: `/images/mudcloth.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-4.jpg?t=${Date.now()}`,
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
    ],
    description: 'Handcrafted textile artworks'
  },
  {
    id: 'furniture',
    name: 'Furniture',
    slug: 'furniture',
    mainImage: `/images/furniture-artwork.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
      `/images/kader-bg-1.jpg?t=${Date.now()}`,
    ],
    description: 'Furniture pieces'
  },
  {
    id: 'pottery',
    name: 'Pottery',
    slug: 'pottery',
    mainImage: `/images/kader-bg-4.jpg?t=${Date.now()}`,
    hoverImages: [
      `/images/kader-bg-5.jpg?t=${Date.now()}`,
      `/images/kader-bg-6.jpg?t=${Date.now()}`,
      `/images/kader-bg-1.jpg?t=${Date.now()}`,
    ],
    description: 'Ceramic and pottery pieces'
  },
];

