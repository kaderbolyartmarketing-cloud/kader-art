-- FAQ content for the public /faq page, managed from /admin/content/faq.
-- Categories group questions; items hold the question/answer pairs.
-- Seed content is generated from src/app/faq/faq-seed-data.ts
-- (npx tsx scripts/generate-faq-seed-sql.ts).

CREATE TABLE IF NOT EXISTS faq_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faq_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES faq_categories(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  -- Editorial priority carried over from the research sheet: High | Medium | Low
  priority TEXT,
  -- Internal provenance for the answer. Never rendered on the storefront.
  source_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT faq_items_category_question_key UNIQUE (category_id, question)
);

CREATE INDEX IF NOT EXISTS idx_faq_categories_sort_order ON faq_categories(sort_order);
CREATE INDEX IF NOT EXISTS idx_faq_items_category_id ON faq_items(category_id);
CREATE INDEX IF NOT EXISTS idx_faq_items_published ON faq_items(is_published);

-- Keep updated_at current on both tables
CREATE OR REPLACE FUNCTION update_faq_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS faq_categories_updated_at ON faq_categories;
CREATE TRIGGER faq_categories_updated_at
  BEFORE UPDATE ON faq_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_faq_updated_at();

DROP TRIGGER IF EXISTS faq_items_updated_at ON faq_items;
CREATE TRIGGER faq_items_updated_at
  BEFORE UPDATE ON faq_items
  FOR EACH ROW
  EXECUTE FUNCTION update_faq_updated_at();

-- Row Level Security: anyone can read, only admins can write
ALTER TABLE faq_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to faq_categories" ON faq_categories;
CREATE POLICY "Allow public read access to faq_categories"
  ON faq_categories
  FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS "Allow admins to manage faq_categories" ON faq_categories;
CREATE POLICY "Allow admins to manage faq_categories"
  ON faq_categories
  FOR ALL
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

DROP POLICY IF EXISTS "Allow public read access to faq_items" ON faq_items;
CREATE POLICY "Allow public read access to faq_items"
  ON faq_items
  FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS "Allow admins to manage faq_items" ON faq_items;
CREATE POLICY "Allow admins to manage faq_items"
  ON faq_items
  FOR ALL
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

-- Seed categories (8)
INSERT INTO faq_categories (slug, name, sort_order) VALUES
  ('artwork-purchasing', 'Artwork & Purchasing', 0),
  ('prints-hand-embellishment', 'Prints & Hand Embellishment', 1),
  ('originals-materials', 'Originals & Materials', 2),
  ('shipping-delivery', 'Shipping & Delivery', 3),
  ('returns-damage', 'Returns & Damage', 4),
  ('studio-design-trade', 'Studio, Design & Trade', 5),
  ('textiles-bronze', 'Textiles & Bronze', 6),
  ('artist-story', 'Artist & Story', 7)
ON CONFLICT (slug) DO NOTHING;

-- Seed questions (46)
INSERT INTO faq_items (category_id, question, answer, priority, source_url, sort_order)
SELECT c.id, v.question, v.answer, v.priority, v.source_url, v.sort_order
FROM (VALUES
  ('artwork-purchasing', 'What is the difference between an original Kader Boly artwork and a canvas art print?', 'An original is the one-of-a-kind physical work created by Kader Boly. The prints sold on the site are reproductions on canvas that receive hand-applied details, and they may be offered with a full frame, a canvas frame, or without a frame.', 'High', 'https://www.kaderboly.art/shop/p/dreamer', 0),
  ('artwork-purchasing', 'Which Kader Boly artworks are currently available to purchase online?', 'The website shows current purchase options and marks some works as sold out. Every order remains subject to final acceptance and stock confirmation.', 'High', 'https://www.kaderboly.art/shop', 1),
  ('artwork-purchasing', 'Can I view Kader Boly original artwork that is not listed online?', 'Yes. The site invites collectors to schedule a studio visit in Atlanta to view more of Kader Boly’s inventory.', 'Medium', 'https://www.kaderboly.art/', 2),
  ('artwork-purchasing', 'Can paired Kader Boly artworks be purchased separately or as a set?', 'Some paired works can be purchased as a single piece or as a set. The available choice is shown on the product page.', 'Medium', 'https://www.kaderboly.art/shop/p/you-and-i-wild-western-limited-series-m7dp8-dmmgm-p75ex', 3),
  ('artwork-purchasing', 'Are Kader Boly artwork prices listed in U.S. dollars?', 'Yes. Prices on the website are listed in U.S. dollars. Shipping, taxes, duties, and other fees may be added at checkout.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 4),
  ('artwork-purchasing', 'Will I receive an order confirmation after buying Kader Boly art online?', 'Yes. After an order is accepted and payment is verified, a confirmation email is sent with the order number, item summary, and pricing details.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 5),
  ('artwork-purchasing', 'Does purchasing original artwork include copyright or reproduction rights?', 'No. A purchase gives you ownership of the physical work. Kader Boly keeps the copyright and other intellectual property rights unless a separate written agreement says otherwise.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 6),
  ('artwork-purchasing', 'Can I buy Kader Boly artwork through Instagram or direct message?', 'Kader has shared works for sale through Instagram and invited people to send a direct message. Some works can be purchased directly through the website, while others may require an emailed invoice to secure payment.', 'Low', 'https://www.instagram.com/p/DAfBfmINgdX/', 7),
  ('prints-hand-embellishment', 'What is a hand-embellished canvas print?', 'A hand-embellished print begins as a reproduction on canvas. Kader then adds physical material and surface work by hand to selected areas, giving the print added texture and visible artist-applied detail.', 'High', 'https://www.instagram.com/reel/DakBnRuKW2y/', 0),
  ('prints-hand-embellishment', 'Does Kader Boly personally hand embellish each canvas print?', 'Yes. Kader Boly hand-embellishes each print by adding new, original details to the reproduction.', 'High', 'https://www.instagram.com/kaderboly/p/CRcaYjGMe20/', 1),
  ('prints-hand-embellishment', 'Are Kader Boly hand-embellished prints individually finished?', 'Yes. Kader Boly personally hand-embellishes and finishes each print before it ships.', 'High', 'https://www.kaderboly.art/shop/p/dreamer', 2),
  ('prints-hand-embellishment', 'What materials are used on Kader Boly hand-embellished canvas prints?', 'Materials can differ by work. Each print is reproduced on canvas, and the hand-embellishing materials can consist of oil pastel, charcoal, clay, acrylics, and others. The materials depend on what Kader Boly feels is most appropriate to enhance that particular piece.', 'High', 'https://www.instagram.com/kaderboly/p/CRcaYjGMe20/', 3),
  ('prints-hand-embellishment', 'What material are Kader Boly art prints made from?', 'They are reproductions on canvas. Many options include a wood frame.', 'High', 'https://www.kaderboly.art/shop/p/dreamer', 4),
  ('prints-hand-embellishment', 'Do Kader Boly canvas prints arrive framed or unframed?', 'Frame choices differ by artwork and size. Product pages may offer full frame, scroll frame, or unframed options. Review the selected option before adding the work to your cart.', 'High', 'https://www.kaderboly.art/shop/p/seeking', 5),
  ('prints-hand-embellishment', 'What is the difference between a full frame and a scroll frame for canvas art?', 'A full frame is a traditional frame that wraps around all four sides of the artwork. A scroll frame has framing only along the top and bottom edges.', 'High', 'https://www.kaderboly.art/shop/p/seeking', 6),
  ('prints-hand-embellishment', 'What sizes are available for Kader Boly canvas prints?', 'Sizes vary by artwork. Use the frame option menu on the product page to see the choices currently offered for that print.', 'Medium', 'https://www.kaderboly.art/shop/p/one-another', 7),
  ('prints-hand-embellishment', 'Are Kader Boly art prints signed, numbered, or limited edition?', 'Kader Boly print reproductions are open editions, which means they are not numbered or limited. Kader personally signs each print during the hand-embellishment process.', 'High', 'https://www.kaderboly.art/shop', 8),
  ('prints-hand-embellishment', 'Can I order a custom-size Kader Boly canvas print?', 'Yes. Contact the Kader Boly team through the website to ask about ordering a custom-size canvas print.', 'Medium', 'https://www.kaderboly.art/shop', 9),
  ('prints-hand-embellishment', 'How should I care for a hand-embellished canvas print?', 'Each hand-embellished canvas print arrives varnished and does not need to be placed under glass, though the owner may choose to do so. Kader recommends having the work varnished again after about 20 years. The same care guidance applies to hand-embellished paper prints.', 'Medium', 'https://www.kaderboly.art/shop/p/dreamer', 10),
  ('originals-materials', 'What materials does Kader Boly use in his original paintings?', 'Materials vary by artwork. Kader Boly uses materials such as acrylic paint, oil pastels, clay, canvas, and weathered canvas. The exact medium for each original painting is listed on its product page.', 'High', 'https://www.kaderboly.art/shop', 0),
  ('originals-materials', 'What does weathered canvas mean in Kader Boly’s original artwork?', 'Kader creates weathered canvas by cutting a large piece of canvas, varnishing it, and leaving it outdoors overnight in Africa. The exposure picks up pigments and gives the canvas its worn, weathered surface.', 'Medium', 'https://www.kaderboly.art/shop', 1),
  ('originals-materials', 'Do Kader Boly original artworks include a certificate of authenticity?', 'Yes. A certificate of authenticity is available upon request for original Kader Boly artwork.', 'High', 'https://www.kaderboly.art/shop', 2),
  ('originals-materials', 'Where can I find the medium, dimensions, and year of a Kader Boly original?', 'Each original artwork page lists the work’s medium, dimensions, and year beneath the price or within the product details.', 'Medium', 'https://www.kaderboly.art/shop/p/you-and-i-wild-western-limited-series-m7dp8-dmmgm-p75ex', 3),
  ('originals-materials', 'Will artwork colors look the same online and in person?', 'Colors may appear slightly different in person due to screen settings, lighting, and photography. Buyers can review the product images and listed details, then contact the Kader Boly team with questions before purchasing.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 4),
  ('originals-materials', 'Does Kader Boly accept commissions for custom original artwork?', 'Yes. Kader Boly accepts requests for custom original artwork. If you would like a commissioned piece, select the Commissions option in the Inquiry Type menu on the website contact form.', 'Medium', 'https://www.kaderboly.art/contact', 5),
  ('shipping-delivery', 'Where does Kader Boly ship original artwork and canvas prints?', 'Kader Boly ships original artwork and canvas prints throughout the continental United States, Hawaii, Alaska, and more than 100 countries and territories. Shipping may not be available to destinations affected by trade restrictions.', 'High', 'https://www.kaderboly.art/terms-conditions', 0),
  ('shipping-delivery', 'How much does shipping cost for Kader Boly artwork?', 'Shipping costs are included in the final cost of the artwork. The total shown during checkout reflects the price of the piece and its shipping charge.', 'High', 'https://www.kaderboly.art/terms-conditions', 1),
  ('shipping-delivery', 'How long does shipping and delivery take for Kader Boly artwork?', 'Shipping time depends on location and carrier schedules. Each shipment includes a tracking number that provides delivery status and an estimated delivery date.', 'High', 'https://www.kaderboly.art/terms-conditions', 2),
  ('shipping-delivery', 'Will I receive tracking information for my artwork delivery?', 'Yes. Each shipment includes a tracking number that provides delivery status and an estimated delivery date.', 'High', 'https://www.kaderboly.art/terms-conditions', 3),
  ('shipping-delivery', 'Are international duties and taxes included with artwork shipping?', 'Yes. Taxes and customs duties are included in the purchase price.', 'High', 'https://www.kaderboly.art/terms-conditions', 4),
  ('shipping-delivery', 'Is shipping insurance included when buying Kader Boly artwork?', 'Yes. Kader Boly’s insurance covers the artwork once the carrier takes possession of the shipment.', 'High', 'https://www.kaderboly.art/terms-conditions', 5),
  ('shipping-delivery', 'Can I change the delivery address for my artwork order?', 'Yes. The delivery address can be changed as long as the artwork has not yet shipped. Contact the Kader Boly team as soon as possible with the updated address.', 'Medium', 'https://www.kaderboly.art/', 6),
  ('shipping-delivery', 'Is local artwork pickup available from Kader Boly’s Atlanta studio?', 'Yes. Local pickup may be available when the artwork is held at Kader Boly’s Atlanta studio. Collectors can contact the team to confirm availability and arrange pickup. Private studio visits are offered as well.', 'Medium', NULL, 7),
  ('shipping-delivery', 'How are large bronze sculptures and bronze furniture shipped?', 'Large bronze sculptures and furniture are secured in a crate and shipped by freight. Kader Boly or a member of his team personally handles the delivery.', 'Medium', 'https://www.kaderboly.art/shop/p/bronze-sofa', 8),
  ('returns-damage', 'Can I return or receive a refund for an original Kader Boly painting?', 'No. Original Kader Boly paintings and other one-of-a-kind artworks are not eligible for a refund. Buyers should review the artwork details before completing the purchase.', 'High', 'https://www.kaderboly.art/terms-conditions', 0),
  ('returns-damage', 'Can I return or receive a refund for a Kader Boly art print?', 'A refund for a Kader Boly art print is available only under the limited conditions listed in the return policy. The buyer must follow the return steps and provide proof that the frame arrived broken or damaged.', 'High', 'https://www.kaderboly.art/terms-conditions', 1),
  ('returns-damage', 'What should I do if my artwork arrives damaged?', 'Inspect the artwork as soon as it arrives. Within two business days, email a written return request with the order number, purchase date, reason for the request, and clear photos of the damage. Use “Return Request” as the email subject line.', 'High', 'https://www.kaderboly.art/terms-conditions', 2),
  ('returns-damage', 'Will I receive store credit for an approved artwork return?', 'An approved return may receive store credit toward another Kader Boly artwork. A 10 percent handling fee and the return shipping cost are deducted from the credit. Taxes, duties, processing fees, and the original shipping cost are not refunded.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 3),
  ('returns-damage', 'Can I cancel or change a Kader Boly artwork order after purchase?', 'No. Kader Boly artwork orders are final and cannot be canceled or changed after purchase.', 'Medium', 'https://www.kaderboly.art/terms-conditions', 4),
  ('studio-design-trade', 'Can the Kader Boly team help me choose the right artwork size for my space?', 'Yes. Please contact us with any questions about choosing the right artwork or size for your space. Our team will be happy to help.', 'Medium', 'https://www.kaderboly.art/shop', 0),
  ('studio-design-trade', 'Does Kader Boly provide artwork installation or hanging support?', 'No. Kader Boly does not provide artwork installation or hanging support.', 'Medium', 'https://www.kaderboly.art/contact', 1),
  ('studio-design-trade', 'Are payment plans available for original artwork and large art pieces?', 'No. Kader Boly Art does not provide payment plans for artwork purchases.', 'Medium', 'https://www.kaderboly.art/shop', 2),
  ('textiles-bronze', 'Can Kader Boly bronze furniture be used as functional seating?', 'Yes. Kader Boly’s bronze furniture is made to be used as functional seating.', 'Medium', 'https://www.kaderboly.art/shop/p/bronze-chair-4', 0),
  ('textiles-bronze', 'Can I order multiple bronze necklaces?', 'Yes. Bronze necklaces can be reproduced, so multiple pieces may be ordered.', 'Medium', NULL, 1),
  ('artist-story', 'Where is contemporary artist Kader Boly based?', 'Kader Boly is a contemporary fine artist based in Burkina Faso and Atlanta, Georgia. He splits his time between his home in Burkina Faso and his studio in Atlanta.', 'Medium', 'https://www.kaderboly.art/', 0),
  ('artist-story', 'How can I hear about new Kader Boly artwork, tours, and print releases?', 'Join the Kader Boly newsletter to receive updates on new artwork, tour dates, print releases, and previews of original pieces. The signup form is available on the website.', 'Low', 'https://www.kaderboly.art/', 1)
) AS v(category_slug, question, answer, priority, source_url, sort_order)
JOIN faq_categories c ON c.slug = v.category_slug
ON CONFLICT (category_id, question) DO NOTHING;

-- Editable hero copy for the FAQ page (see /admin/content)
INSERT INTO content_blocks (key, title, content, page_id) VALUES
  ('faq_title', 'FAQ Title', 'FREQUENTLY ASKED QUESTIONS', 'faq'),
  ('faq_subtitle', 'FAQ Subtitle', 'Answers about original artwork, hand-embellished prints, shipping, and returns', 'faq'),
  ('faq_contact_prompt', 'FAQ Contact Prompt', 'Still have a question? Our team is happy to help.', 'faq')
ON CONFLICT (key) DO NOTHING;

-- SEO record so /admin/content/faq/seo has something to edit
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
) VALUES (
  'faq',
  'Frequently Asked Questions | Kader Boly Art',
  'Answers to common questions about Kader Boly original artwork, hand-embellished canvas prints, framing options, shipping, returns, and commissions.',
  ARRAY['kader boly faq', 'hand embellished prints', 'art shipping', 'art returns', 'buy original art'],
  'Frequently Asked Questions - Kader Boly Art',
  'Common questions about originals, hand-embellished canvas prints, framing, shipping, and returns.',
  '/images/kader-bg-1.jpg',
  'https://kaderboly.art/faq',
  'WebPage',
  'FREQUENTLY ASKED QUESTIONS',
  'kader boly faq'
)
ON CONFLICT (page_id) DO NOTHING;

COMMENT ON TABLE faq_categories IS 'Groupings for the public FAQ page, ordered by sort_order';
COMMENT ON TABLE faq_items IS 'Question and answer pairs rendered on /faq; unpublished rows stay hidden from the storefront';
