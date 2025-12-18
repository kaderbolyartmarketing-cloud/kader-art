import { getPageContent } from '../../lib/supabase/content';
import ArtworkClient from './artwork-client';

export default async function ArtworkPage() {
  // Fetch content from database
  const content = await getPageContent('artwork');

  return <ArtworkClient content={content} />;
}