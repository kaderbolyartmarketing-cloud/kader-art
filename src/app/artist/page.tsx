import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import ArtistClient from './artist-client';

// Generate metadata for SEO
export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('artist');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Artist - Kader Boly Art',
      description: 'Learn about contemporary artist Kader Boly',
    };
  }
}

export default async function ArtistPage() {
  // Fetch content from database with error handling
  let content: Record<string, string> = {};
  let structuredData = null;

  try {
    content = await getPageContent('artist');
  } catch (error) {
    console.error('Error fetching page content:', error);
  }

  try {
    const seo = await getSEOMetadata('artist');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
  }

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ArtistClient content={content} />
    </>
  );
}