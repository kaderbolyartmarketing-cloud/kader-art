import { createClient } from './server';

export interface ContentBlock {
  id: string;
  key: string;
  title: string;
  content: string;
  page_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/**
 * Fetch a single content block by key
 */
export async function getContentBlock(key: string): Promise<string> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('content_blocks')
    .select('content')
    .eq('key', key)
    .single();

  if (error) {
    console.error(`Error fetching content block "${key}":`, error);
    return ''; // Return empty string as fallback
  }

  return data?.content || '';
}

/**
 * Fetch multiple content blocks by keys
 */
export async function getContentBlocks(keys: string[]): Promise<Record<string, string>> {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('content_blocks')
    .select('key, content')
    .in('key', keys);

  if (error) {
    console.error('Error fetching content blocks:', error);
    return {};
  }

  // Convert array to object with key-value pairs
  const contentMap: Record<string, string> = {};
  data?.forEach((block) => {
    contentMap[block.key] = block.content;
  });

  return contentMap;
}

/**
 * Fetch all content blocks for a specific page
 */
export async function getPageContent(pageId: string): Promise<Record<string, string>> {
  try {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('content_blocks')
      .select('key, content')
      .eq('page_id', pageId);

    if (error) {
      console.error(`Error fetching content for page "${pageId}":`, error);
      return {};
    }

    // Convert array to object with key-value pairs
    const contentMap: Record<string, string> = {};
    data?.forEach((block) => {
      contentMap[block.key] = block.content;
    });

    return contentMap;
  } catch (error) {
    console.error(`Error creating Supabase client for page "${pageId}":`, error);
    return {};
  }
}

