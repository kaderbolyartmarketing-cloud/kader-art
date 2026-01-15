import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import ContactClient from './contact-client';

// Generate metadata for SEO
export async function generateMetadata() {
  const seo = await getSEOMetadata('contact');
  return genMeta(seo);
}

export default async function ContactPage() {
  // Fetch content from database
  const content = await getPageContent('contact');
  const seo = await getSEOMetadata('contact');
  const structuredData = generateStructuredData(seo);

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ContactClient content={content} />
    </>
  );
}