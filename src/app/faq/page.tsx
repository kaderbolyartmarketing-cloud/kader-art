import { getPageContent } from '../../lib/supabase/content';
import { getSEOMetadata, generateMetadata as genMeta, generateStructuredData } from '../../lib/supabase/seo';
import { getFaqTree, type FaqCategory } from '../../lib/supabase/faq';
import JsonLd from '../../components/json-ld';
import FaqClient from './faq-client';

export async function generateMetadata() {
  try {
    const seo = await getSEOMetadata('faq');
    return genMeta(seo);
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Frequently Asked Questions - Kader Boly Art',
      description:
        'Answers about Kader Boly original artwork, hand-embellished canvas prints, shipping, and returns.',
    };
  }
}

/** Built from the live questions so rich results always match the page. */
function buildFaqStructuredData(categories: FaqCategory[]) {
  const questions = categories.flatMap((category) => category.items);
  if (questions.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export default async function FaqPage() {
  const categories = await getFaqTree();

  let content: Record<string, string> = {};
  let structuredData = null;

  try {
    content = await getPageContent('faq');
  } catch (error) {
    console.error('Error fetching page content:', error);
  }

  try {
    const seo = await getSEOMetadata('faq');
    structuredData = generateStructuredData(seo);
  } catch (error) {
    console.error('Error fetching SEO metadata:', error);
  }

  const faqStructuredData = buildFaqStructuredData(categories);

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      {faqStructuredData && <JsonLd data={faqStructuredData} />}
      <FaqClient categories={categories} content={content} />
    </>
  );
}
