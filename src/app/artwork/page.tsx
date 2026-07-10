import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import { loadArtworkIndexCategories } from '@/lib/storefront/load-artwork-index-categories';
import JsonLd from '../../components/json-ld';
import ArtworkClient from './artwork-client';

// Generate metadata for SEO
export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('artwork');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Artwork - Kader Boly Art',
      description: 'Explore contemporary artwork by Kader Boly',
    };
  }
}

export default async function ArtworkPage() {
  // Fetch content from database with error handling
  let content: Record<string, string> = {};
  let structuredData = null;

  try {
    content = await getPageContent('artwork');
  } catch (error) {
    console.error('Error fetching page content:', error);
  }

  const categories = await loadArtworkIndexCategories(content);

  try {
    const seo = await getSEOMetadata('artwork');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
  }

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ArtworkClient content={content} categories={categories} />
    </>
  );
}