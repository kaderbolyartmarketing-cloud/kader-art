import { getPageContent } from '../../lib/supabase/content';
import ContactClient from './contact-client';

export default async function ContactPage() {
  // Fetch content from database
  const content = await getPageContent('contact');

  return <ContactClient content={content} />;
}