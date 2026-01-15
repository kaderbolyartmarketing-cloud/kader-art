import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import ArtworkClient from './artwork-client';

// Generate metadata for SEO
export async function generateMetadata() {
  const seo = await getSEOMetadata('artwork');
  return genMeta(seo);
}

export default async function ArtworkPage() {
  // Fetch content from database
  const content = await getPageContent('artwork');
  const seo = await getSEOMetadata('artwork');
  const structuredData = generateStructuredData(seo);

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ArtworkClient content={content} />
    </>
  );
}