import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import ContactClient from './contact-client';

// Generate metadata for SEO
export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('contact');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Contact - Kader Boly Art',
      description: 'Get in touch with Kader Boly Art',
    };
  }
}

export default async function ContactPage() {
  // Fetch content from database with error handling
  let content: Record<string, string> = {};
  let structuredData = null;

  try {
    content = await getPageContent('contact');
  } catch (error) {
    console.error('Error fetching page content:', error);
  }

  try {
    const seo = await getSEOMetadata('contact');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
  }

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ContactClient content={content} />
    </>
  );
}