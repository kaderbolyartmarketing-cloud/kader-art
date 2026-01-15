import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import ArtistClient from './artist-client';

// Generate metadata for SEO
export async function generateMetadata() {
  const seo = await getSEOMetadata('artist');
  return genMeta(seo);
}

export default async function ArtistPage() {
  // Fetch content from database
  const content = await getPageContent('artist');
  const seo = await getSEOMetadata('artist');
  const structuredData = generateStructuredData(seo);

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ArtistClient content={content} />
    </>
  );
}