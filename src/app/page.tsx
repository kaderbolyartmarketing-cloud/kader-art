import Carousel from '../components/carousel';
import Header from '../components/header';
import Footer from '../components/footer';
import { getPageContent } from '../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../lib/supabase/seo';
import HomeClient from './home-client';
import JsonLd from '../components/json-ld';

// Generate metadata for SEO
export async function generateMetadata() {
  const seo = await getSEOMetadata('home');
  return genMeta(seo);
}

// Sample artwork data - in a real application, this would come from a CMS or API
const artworkItems = [
  {
    id: 1,
    src: '/images/slider1.jpg',
    alt: 'Contemporary Abstract Painting',
  },
  {
    id: 2,
    src: '/images/slider2.jpeg',
    alt: 'Modern Art Installation',
  },
  {
    id: 3,
    src: '/images/slider3.jpg',
    alt: 'Contemporary Sculpture',
  },
  {
    id: 4,
    src: '/images/slider4.jpg',
    alt: 'Mixed Media Artwork',
  },
  {
    id: 5,
    src: '/images/slider5.jpeg',
    alt: 'Artist Studio Work',
  },
];

export default async function Home() {
  // Fetch content from database
  const content = await getPageContent('home');
  const seo = await getSEOMetadata('home');
  const structuredData = generateStructuredData(seo);

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <HomeClient 
        content={content}
        artworkItems={artworkItems}
      />
    </>
  );
}
