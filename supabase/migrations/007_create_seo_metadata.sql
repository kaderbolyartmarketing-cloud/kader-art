-- Create seo_metadata table for managing SEO attributes per page
CREATE TABLE IF NOT EXISTS seo_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id TEXT UNIQUE NOT NULL,
  
  -- Basic SEO
  meta_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  meta_keywords TEXT[], -- Array of keywords
  
  -- OpenGraph / Social Media
  og_title TEXT,
  og_description TEXT,
  og_image TEXT, -- URL to OG image
  og_type TEXT DEFAULT 'website',
  
  -- Twitter Card
  twitter_card TEXT DEFAULT 'summary_large_image',
  twitter_title TEXT,
  twitter_description TEXT,
  twitter_image TEXT,
  
  -- Technical SEO
  canonical_url TEXT,
  robots TEXT DEFAULT 'index, follow', -- e.g., 'index, follow' or 'noindex, nofollow'
  
  -- Schema.org / JSON-LD Structured Data
  schema_type TEXT, -- e.g., 'WebPage', 'Article', 'Person', 'Organization'
  schema_data JSONB DEFAULT '{}'::jsonb, -- Flexible JSON for any schema.org markup
  
  -- Additional SEO
  h1_tag TEXT, -- Main H1 heading
  focus_keyword TEXT, -- Primary SEO focus keyword
  
  -- Image SEO
  featured_image_url TEXT,
  featured_image_alt TEXT,
  featured_image_width INTEGER,
  featured_image_height INTEGER,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups by page_id
CREATE INDEX IF NOT EXISTS idx_seo_metadata_page_id ON seo_metadata(page_id);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_seo_metadata_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER seo_metadata_updated_at
  BEFORE UPDATE ON seo_metadata
  FOR EACH ROW
  EXECUTE FUNCTION update_seo_metadata_updated_at();

-- Seed initial SEO metadata for all pages
INSERT INTO seo_metadata (
  page_id,
  meta_title,
  meta_description,
  meta_keywords,
  og_title,
  og_description,
  og_image,
  canonical_url,
  schema_type,
  h1_tag,
  focus_keyword
) VALUES
  -- Home Page
  (
    'home',
    'Kader Boly Art - Contemporary African-Inspired Artwork',
    'Discover unique contemporary artwork by Kader Boly. Original paintings, prints, textiles, and sculptures inspired by ancient African petroglyphs and modern expression.',
    ARRAY['contemporary art', 'african art', 'Kader Boly', 'original paintings', 'art for sale'],
    'Kader Boly Art - Contemporary African-Inspired Artwork',
    'Explore unique contemporary artworks by fine artist Kader Boly, blending ancient African petroglyphs with modern artistic expression.',
    '/images/slider1.jpg',
    'https://kaderboly.art/',
    'WebSite',
    'KADER BOLY ART',
    'contemporary african art'
  ),
  -- Artist Page
  (
    'artist',
    'About Kader Boly - Contemporary Artist | Kader Boly Art',
    'Learn about Kader Boly, a contemporary artist whose work bridges ancient African petroglyphs with modern artistic expression. Discover his artistic journey, philosophy, and creative process.',
    ARRAY['Kader Boly', 'contemporary artist', 'african artist', 'artist biography', 'artistic philosophy'],
    'About Kader Boly - Contemporary Artist',
    'Discover the artistic journey of Kader Boly, whose work explores the intersection of ancient wisdom and contemporary expression.',
    '/images/new-1.jpg',
    'https://kaderboly.art/artist',
    'Person',
    'KADER BOLY',
    'contemporary artist biography'
  ),
  -- Artwork Page
  (
    'artwork',
    'Artwork Collection - Original Paintings, Prints & More | Kader Boly Art',
    'Browse the complete collection of Kader Boly''s contemporary artwork including original paintings, canvas prints, handcrafted textiles, unique furniture, and pottery pieces.',
    ARRAY['artwork collection', 'original paintings', 'art prints', 'textiles', 'buy art online'],
    'Artwork Collection by Kader Boly',
    'Explore our curated collection of contemporary artworks including paintings, prints, textiles, furniture, and pottery.',
    '/images/original-artwork.jpg',
    'https://kaderboly.art/artwork',
    'CollectionPage',
    'ARTWORK',
    'contemporary art collection'
  ),
  -- Contact Page
  (
    'contact',
    'Contact Kader Boly Art - Inquiries & Commissions',
    'Get in touch with Kader Boly for art sales, commission inquiries, press requests, exhibition opportunities, and studio tours. We typically respond within 24-48 hours.',
    ARRAY['contact artist', 'art commissions', 'buy original art', 'art inquiry', 'artist contact'],
    'Contact Kader Boly Art',
    'Connect with Kader Boly for art sales, commissions, press inquiries, and studio tours.',
    '/images/kader-bg-2.jpg',
    'https://kaderboly.art/contact',
    'ContactPage',
    'Contact',
    'contact artist'
  ),
  -- Studio Tour Page
  (
    'studio-tour',
    'Studio Tour - Visit Kader Boly''s Art Studio | Kader Boly Art',
    'Book a private studio tour with Kader Boly. Experience the creative process firsthand, see works in progress, and gain exclusive access to unseen artworks. Tours available Tuesday-Saturday.',
    ARRAY['studio tour', 'artist studio visit', 'art studio', 'studio visit booking'],
    'Studio Tour - Visit Kader Boly''s Art Studio',
    'Book a private studio tour and experience Kader Boly''s creative process firsthand. See works in progress and exclusive previews.',
    '/images/studio-1.jpg',
    'https://kaderboly.art/studio-tour',
    'Event',
    'Studio Tour',
    'artist studio tour'
  ),
  -- Privacy Policy Page
  (
    'privacy-policy',
    'Privacy Policy | Kader Boly Art',
    'Read our privacy policy to understand how Kader Boly Art collects, uses, and protects your personal data when visiting our website or making purchases.',
    ARRAY['privacy policy', 'data protection', 'user privacy'],
    'Privacy Policy - Kader Boly Art',
    'Learn how we collect, use, and protect your personal information.',
    '/images/kader-bg-1.jpg',
    'https://kaderboly.art/privacy-policy',
    'WebPage',
    'PRIVACY POLICY',
    'privacy policy'
  ),
  -- Terms of Service Page
  (
    'terms-of-service',
    'Terms and Conditions | Kader Boly Art',
    'Review the terms and conditions governing the use of Kader Boly Art website, including terms of sale, intellectual property rights, and purchase policies.',
    ARRAY['terms of service', 'terms and conditions', 'purchase terms'],
    'Terms and Conditions - Kader Boly Art',
    'Read our terms and conditions for using our website and purchasing artwork.',
    '/images/kader-bg-1.jpg',
    'https://kaderboly.art/terms-of-service',
    'WebPage',
    'TERMS AND CONDITIONS',
    'terms and conditions'
  )
ON CONFLICT (page_id) DO NOTHING;

-- Enable Row Level Security
ALTER TABLE seo_metadata ENABLE ROW LEVEL SECURITY;

-- Create the is_user_admin function if it doesn't exist
-- This ensures the function is available for RLS policies
CREATE OR REPLACE FUNCTION is_user_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE au.email = auth.jwt()->>'email'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create policies
CREATE POLICY "Allow public read access to seo_metadata"
  ON seo_metadata
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage seo_metadata"
  ON seo_metadata
  FOR ALL
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

