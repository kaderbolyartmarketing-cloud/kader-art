import { getPageContent } from '../../lib/supabase/content';
import ArtistClient from './artist-client';

export default async function ArtistPage() {
  // Fetch content from database
  const content = await getPageContent('artist');

  return <ArtistClient content={content} />;
}