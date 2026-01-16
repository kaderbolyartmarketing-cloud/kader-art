import { getPageContent } from '../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../lib/supabase/seo';
import HomeClient from './home-client';
import JsonLd from '../components/json-ld';

// Generate metadata for SEO
export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('home');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Kader Boly Art',
      description: 'Contemporary artwork by Kader Boly',
    };
  }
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
  // Fetch content from database with error handling
  let content: Record<string, string> = {};
  let seo = null;
  let structuredData = null;

  try {
    content = await getPageContent('home');
  } catch (error) {
    console.error('Error fetching page content:', error);
    // Continue with empty content
  }

  try {
    seo = await getSEOMetadata('home');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
    // Continue without SEO metadata
  }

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
