import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import JsonLd from '../../components/json-ld';
import StudioTourClient from './studio-tour-client';

export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('studio-tour');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Studio Tour - Kader Boly Art',
      description: 'Book an intimate studio tour with Kader Boly and experience the creative process firsthand.',
    };
  }
}

export default async function StudioTourPage() {
  let content: Record<string, string> = {};
  let structuredData = null;

  try {
    content = await getPageContent('studio-tour');
  } catch (error) {
    console.error('Error fetching page content:', error);
  }

  try {
    const seo = await getSEOMetadata('studio-tour');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
  }

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <StudioTourClient content={content} />
    </>
  );
}
