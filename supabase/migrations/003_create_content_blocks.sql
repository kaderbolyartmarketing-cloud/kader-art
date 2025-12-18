-- Drop existing table if it exists to start fresh
DROP TABLE IF EXISTS content_blocks CASCADE;

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS update_content_blocks_updated_at CASCADE;

-- Create content_blocks table for managing page content
CREATE TABLE content_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  page_id TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups by key
CREATE INDEX idx_content_blocks_key ON content_blocks(key);
CREATE INDEX idx_content_blocks_page_id ON content_blocks(page_id);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_blocks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_blocks_updated_at
  BEFORE UPDATE ON content_blocks
  FOR EACH ROW
  EXECUTE FUNCTION update_content_blocks_updated_at();

-- Seed initial content blocks based on current pages
INSERT INTO content_blocks (key, title, content, page_id) VALUES
  -- Home Page
  ('hero_title', 'Hero Title', 'KADER BOLY ART', 'home'),
  ('hero_subtitle', 'Hero Subtitle', 'I create unique expressions from ancient petroglyphs against modern landscapes.', 'home'),
  
  -- Artist Page
  ('artist_bio_title', 'Artist Bio Title', 'KADER BOLY', 'artist'),
  ('artist_bio_subtitle', 'Artist Bio Subtitle', 'Creating unique expressions from ancient petroglyphs against modern landscapes', 'artist'),
  ('artist_journey_title', 'Journey Title', 'The Journey', 'artist'),
  ('artist_journey_subtitle', 'Journey Subtitle', 'From Ancient Petroglyphs to Modern Expression', 'artist'),
  ('artist_journey_content', 'Journey Content', 'Kader Boly''s artistic journey began in the vast landscapes of West Africa, where ancient petroglyphs carved into stone told stories of human connection with nature that spanned millennia. These early encounters with primitive art forms planted the seeds of what would become a lifelong exploration of the intersection between ancient wisdom and contemporary expression.

Growing up surrounded by these powerful symbols of human creativity, Kader developed a deep appreciation for the universal language of art - one that transcends time, culture, and geography. The petroglyphs weren''t just historical artifacts; they were living testaments to humanity''s eternal quest to understand and express our relationship with the natural world.

This foundation would later inform every aspect of Kader''s artistic practice, from the choice of materials to the philosophical underpinnings of each composition. The ancient artists who carved these symbols into stone were not just recording their world; they were creating a bridge between the physical and spiritual realms, between human consciousness and the natural forces that shape our existence.', 'artist'),
  ('artist_philosophy_title', 'Philosophy Title', 'Artistic Philosophy', 'artist'),
  ('artist_philosophy_subtitle', 'Philosophy Subtitle', 'Where Ancient Wisdom Meets Modern Expression', 'artist'),
  ('artist_philosophy_content', 'Philosophy Content', 'Kader''s work represents a bridge between the ancient and the contemporary, between the spiritual and the material. Each piece is a meditation on the enduring human impulse to create meaning through visual expression, filtered through the lens of modern artistic practice.

The artist''s approach is deeply rooted in the understanding that art is not merely decorative, but a fundamental human need - a way of processing our relationship with the world around us. This philosophy manifests in works that are both deeply personal and universally accessible, speaking to the shared human experience while honoring the individual journey of each viewer.

Kader''s studio practice reflects this balance between tradition and innovation. Ancient techniques are reimagined through contemporary materials and methods, creating works that feel both timeless and urgently present. The artist''s commitment to craftsmanship is matched only by their dedication to emotional authenticity, ensuring that each piece carries the weight of genuine human experience.', 'artist'),
  ('artist_process_title', 'Process Title', 'The Creative Process', 'artist'),
  ('artist_process_subtitle', 'Process Subtitle', 'From Inspiration to Realization', 'artist'),
  ('artist_process_content', 'Process Content', 'Kader''s creative process begins with deep observation and contemplation. The artist spends countless hours studying natural forms, from the grand sweep of migrating herds to the intimate details of individual animal expressions. This research phase is crucial, as it allows Kader to understand not just the visual aspects of their subjects, but their essential nature and behavior patterns.

The studio becomes a laboratory for translating these observations into visual language. Kader''s approach is both methodical and intuitive, combining careful planning with spontaneous expression. The artist often works on multiple pieces simultaneously, allowing ideas to develop and evolve across different compositions.

Materials are chosen with intention, each selection reflecting both practical considerations and symbolic meaning. The artist''s palette is carefully curated to capture the subtle variations of natural light and color, while the choice of canvas or paper reflects the intended emotional impact of each work.

The final stage of creation involves a delicate balance between technical precision and emotional expression. Kader''s hand is guided by years of practice and study, but also by the intuitive understanding that comes from deep engagement with the subject matter.', 'artist'),
  
  -- Artwork Page
  ('artwork_page_title', 'Artwork Page Title', 'ARTWORK', 'artwork'),
  ('artwork_page_description', 'Artwork Page Description', 'Explore our collection of contemporary artworks and unique pieces', 'artwork'),
  ('paintings_description', 'Paintings Description', 'Unique hand-painted artworks', 'artwork'),
  ('prints_description', 'Prints Description', 'Canvas Prints', 'artwork'),
  ('textiles_description', 'Textiles Description', 'Handcrafted textile artworks', 'artwork'),
  
  -- Contact Page
  ('contact_title', 'Contact Title', 'Contact', 'contact'),
  ('contact_subtitle', 'Contact Subtitle', 'Get in touch with Kader', 'contact'),
  ('contact_description', 'Contact Description', 'We''d love to hear from you. Whether you''re interested in purchasing artwork, licensing opportunities, press inquiries, or just want to connect, please reach out using the form below.', 'contact'),
  ('contact_email', 'Contact Email', 'kader@kaderbolyart.com', 'contact'),
  ('contact_response_time', 'Response Time', 'We typically respond within 24-48 hours', 'contact');

-- Enable Row Level Security
ALTER TABLE content_blocks ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow public read access to content_blocks"
  ON content_blocks
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage content_blocks"
  ON content_blocks
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
