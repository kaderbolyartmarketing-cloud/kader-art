/**
 * Canonical FAQ launch content.
 *
 * The `faq_categories` / `faq_items` tables are the source of truth once
 * migration 026 has been applied and the client starts editing in the admin.
 * This file is the seed those tables were created from, and it doubles as the
 * render fallback so /faq is never blank if the database is unreachable.
 *
 * The SQL seed in supabase/migrations/026_create_faq.sql is generated from this
 * file, so keep the two in sync if you edit launch copy here.
 */

export type FaqPriority = 'High' | 'Medium' | 'Low'

export type FaqSeedItem = {
  question: string
  answer: string
  priority: FaqPriority
  sourceUrl: string | null
}

export type FaqSeedCategory = {
  slug: string
  name: string
  items: FaqSeedItem[]
}

export const FAQ_SEED: FaqSeedCategory[] = [
  {
    slug: 'artwork-purchasing',
    name: 'Artwork & Purchasing',
    items: [
      {
        question:
          'What is the difference between an original Kader Boly artwork and a canvas art print?',
        answer:
          'An original is the one-of-a-kind physical work created by Kader Boly. The prints sold on the site are reproductions on canvas that receive hand-applied details, and they may be offered with a full frame, a canvas frame, or without a frame.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop/p/dreamer',
      },
      {
        question: 'Which Kader Boly artworks are currently available to purchase online?',
        answer:
          'The website shows current purchase options and marks some works as sold out. Every order remains subject to final acceptance and stock confirmation.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'Can I view Kader Boly original artwork that is not listed online?',
        answer:
          'Yes. The site invites collectors to schedule a studio visit in Atlanta to view more of Kader Boly\u2019s inventory.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/',
      },
      {
        question: 'Can paired Kader Boly artworks be purchased separately or as a set?',
        answer:
          'Some paired works can be purchased as a single piece or as a set. The available choice is shown on the product page.',
        priority: 'Medium',
        sourceUrl:
          'https://www.kaderboly.art/shop/p/you-and-i-wild-western-limited-series-m7dp8-dmmgm-p75ex',
      },
      {
        question: 'Are Kader Boly artwork prices listed in U.S. dollars?',
        answer:
          'Yes. Prices on the website are listed in U.S. dollars. Shipping, taxes, duties, and other fees may be added at checkout.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Will I receive an order confirmation after buying Kader Boly art online?',
        answer:
          'Yes. After an order is accepted and payment is verified, a confirmation email is sent with the order number, item summary, and pricing details.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Does purchasing original artwork include copyright or reproduction rights?',
        answer:
          'No. A purchase gives you ownership of the physical work. Kader Boly keeps the copyright and other intellectual property rights unless a separate written agreement says otherwise.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Can I buy Kader Boly artwork through Instagram or direct message?',
        answer:
          'Kader has shared works for sale through Instagram and invited people to send a direct message. Some works can be purchased directly through the website, while others may require an emailed invoice to secure payment.',
        priority: 'Low',
        sourceUrl: 'https://www.instagram.com/p/DAfBfmINgdX/',
      },
    ],
  },
  {
    slug: 'prints-hand-embellishment',
    name: 'Prints & Hand Embellishment',
    items: [
      {
        question: 'What is a hand-embellished canvas print?',
        answer:
          'A hand-embellished print begins as a reproduction on canvas. Kader then adds physical material and surface work by hand to selected areas, giving the print added texture and visible artist-applied detail.',
        priority: 'High',
        sourceUrl: 'https://www.instagram.com/reel/DakBnRuKW2y/',
      },
      {
        question: 'Does Kader Boly personally hand embellish each canvas print?',
        answer:
          'Yes. Kader Boly hand-embellishes each print by adding new, original details to the reproduction.',
        priority: 'High',
        sourceUrl: 'https://www.instagram.com/kaderboly/p/CRcaYjGMe20/',
      },
      {
        question: 'Are Kader Boly hand-embellished prints individually finished?',
        answer:
          'Yes. Kader Boly personally hand-embellishes and finishes each print before it ships.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop/p/dreamer',
      },
      {
        question: 'What materials are used on Kader Boly hand-embellished canvas prints?',
        answer:
          'Materials can differ by work. Each print is reproduced on canvas, and the hand-embellishing materials can consist of oil pastel, charcoal, clay, acrylics, and others. The materials depend on what Kader Boly feels is most appropriate to enhance that particular piece.',
        priority: 'High',
        sourceUrl: 'https://www.instagram.com/kaderboly/p/CRcaYjGMe20/',
      },
      {
        question: 'What material are Kader Boly art prints made from?',
        answer: 'They are reproductions on canvas. Many options include a wood frame.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop/p/dreamer',
      },
      {
        question: 'Do Kader Boly canvas prints arrive framed or unframed?',
        answer:
          'Frame choices differ by artwork and size. Product pages may offer full frame, scroll frame, or unframed options. Review the selected option before adding the work to your cart.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop/p/seeking',
      },
      {
        question: 'What is the difference between a full frame and a scroll frame for canvas art?',
        answer:
          'A full frame is a traditional frame that wraps around all four sides of the artwork. A scroll frame has framing only along the top and bottom edges.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop/p/seeking',
      },
      {
        question: 'What sizes are available for Kader Boly canvas prints?',
        answer:
          'Sizes vary by artwork. Use the frame option menu on the product page to see the choices currently offered for that print.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop/p/one-another',
      },
      {
        question: 'Are Kader Boly art prints signed, numbered, or limited edition?',
        answer:
          'Kader Boly print reproductions are open editions, which means they are not numbered or limited. Kader personally signs each print during the hand-embellishment process.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'Can I order a custom-size Kader Boly canvas print?',
        answer:
          'Yes. Contact the Kader Boly team through the website to ask about ordering a custom-size canvas print.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'How should I care for a hand-embellished canvas print?',
        answer:
          'Each hand-embellished canvas print arrives varnished and does not need to be placed under glass, though the owner may choose to do so. Kader recommends having the work varnished again after about 20 years. The same care guidance applies to hand-embellished paper prints.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop/p/dreamer',
      },
    ],
  },
  {
    slug: 'originals-materials',
    name: 'Originals & Materials',
    items: [
      {
        question: 'What materials does Kader Boly use in his original paintings?',
        answer:
          'Materials vary by artwork. Kader Boly uses materials such as acrylic paint, oil pastels, clay, canvas, and weathered canvas. The exact medium for each original painting is listed on its product page.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'What does weathered canvas mean in Kader Boly\u2019s original artwork?',
        answer:
          'Kader creates weathered canvas by cutting a large piece of canvas, varnishing it, and leaving it outdoors overnight in Africa. The exposure picks up pigments and gives the canvas its worn, weathered surface.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'Do Kader Boly original artworks include a certificate of authenticity?',
        answer:
          'Yes. A certificate of authenticity is available upon request for original Kader Boly artwork.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'Where can I find the medium, dimensions, and year of a Kader Boly original?',
        answer:
          'Each original artwork page lists the work\u2019s medium, dimensions, and year beneath the price or within the product details.',
        priority: 'Medium',
        sourceUrl:
          'https://www.kaderboly.art/shop/p/you-and-i-wild-western-limited-series-m7dp8-dmmgm-p75ex',
      },
      {
        question: 'Will artwork colors look the same online and in person?',
        answer:
          'Colors may appear slightly different in person due to screen settings, lighting, and photography. Buyers can review the product images and listed details, then contact the Kader Boly team with questions before purchasing.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Does Kader Boly accept commissions for custom original artwork?',
        answer:
          'Yes. Kader Boly accepts requests for custom original artwork. If you would like a commissioned piece, select the Commissions option in the Inquiry Type menu on the website contact form.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/contact',
      },
    ],
  },
  {
    slug: 'shipping-delivery',
    name: 'Shipping & Delivery',
    items: [
      {
        question: 'Where does Kader Boly ship original artwork and canvas prints?',
        answer:
          'Kader Boly ships original artwork and canvas prints throughout the continental United States, Hawaii, Alaska, and more than 100 countries and territories. Shipping may not be available to destinations affected by trade restrictions.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'How much does shipping cost for Kader Boly artwork?',
        answer:
          'Shipping costs are included in the final cost of the artwork. The total shown during checkout reflects the price of the piece and its shipping charge.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'How long does shipping and delivery take for Kader Boly artwork?',
        answer:
          'Shipping time depends on location and carrier schedules. Each shipment includes a tracking number that provides delivery status and an estimated delivery date.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Will I receive tracking information for my artwork delivery?',
        answer:
          'Yes. Each shipment includes a tracking number that provides delivery status and an estimated delivery date.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Are international duties and taxes included with artwork shipping?',
        answer: 'Yes. Taxes and customs duties are included in the purchase price.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Is shipping insurance included when buying Kader Boly artwork?',
        answer:
          'Yes. Kader Boly\u2019s insurance covers the artwork once the carrier takes possession of the shipment.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Can I change the delivery address for my artwork order?',
        answer:
          'Yes. The delivery address can be changed as long as the artwork has not yet shipped. Contact the Kader Boly team as soon as possible with the updated address.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/',
      },
      {
        question: 'Is local artwork pickup available from Kader Boly\u2019s Atlanta studio?',
        answer:
          'Yes. Local pickup may be available when the artwork is held at Kader Boly\u2019s Atlanta studio. Collectors can contact the team to confirm availability and arrange pickup. Private studio visits are offered as well.',
        priority: 'Medium',
        sourceUrl: null,
      },
      {
        question: 'How are large bronze sculptures and bronze furniture shipped?',
        answer:
          'Large bronze sculptures and furniture are secured in a crate and shipped by freight. Kader Boly or a member of his team personally handles the delivery.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop/p/bronze-sofa',
      },
    ],
  },
  {
    slug: 'returns-damage',
    name: 'Returns & Damage',
    items: [
      {
        question: 'Can I return or receive a refund for an original Kader Boly painting?',
        answer:
          'No. Original Kader Boly paintings and other one-of-a-kind artworks are not eligible for a refund. Buyers should review the artwork details before completing the purchase.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Can I return or receive a refund for a Kader Boly art print?',
        answer:
          'A refund for a Kader Boly art print is available only under the limited conditions listed in the return policy. The buyer must follow the return steps and provide proof that the frame arrived broken or damaged.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'What should I do if my artwork arrives damaged?',
        answer:
          'Inspect the artwork as soon as it arrives. Within two business days, email a written return request with the order number, purchase date, reason for the request, and clear photos of the damage. Use \u201CReturn Request\u201D as the email subject line.',
        priority: 'High',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Will I receive store credit for an approved artwork return?',
        answer:
          'An approved return may receive store credit toward another Kader Boly artwork. A 10 percent handling fee and the return shipping cost are deducted from the credit. Taxes, duties, processing fees, and the original shipping cost are not refunded.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
      {
        question: 'Can I cancel or change a Kader Boly artwork order after purchase?',
        answer:
          'No. Kader Boly artwork orders are final and cannot be canceled or changed after purchase.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/terms-conditions',
      },
    ],
  },
  {
    slug: 'studio-design-trade',
    name: 'Studio, Design & Trade',
    items: [
      {
        question: 'Can the Kader Boly team help me choose the right artwork size for my space?',
        answer:
          'Yes. Please contact us with any questions about choosing the right artwork or size for your space. Our team will be happy to help.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
      {
        question: 'Does Kader Boly provide artwork installation or hanging support?',
        answer: 'No. Kader Boly does not provide artwork installation or hanging support.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/contact',
      },
      {
        question: 'Are payment plans available for original artwork and large art pieces?',
        answer: 'No. Kader Boly Art does not provide payment plans for artwork purchases.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop',
      },
    ],
  },
  {
    slug: 'textiles-bronze',
    name: 'Textiles & Bronze',
    items: [
      {
        question: 'Can Kader Boly bronze furniture be used as functional seating?',
        answer:
          'Yes. Kader Boly\u2019s bronze furniture is made to be used as functional seating.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/shop/p/bronze-chair-4',
      },
      {
        question: 'Can I order multiple bronze necklaces?',
        answer:
          'Yes. Bronze necklaces can be reproduced, so multiple pieces may be ordered.',
        priority: 'Medium',
        sourceUrl: null,
      },
    ],
  },
  {
    slug: 'artist-story',
    name: 'Artist & Story',
    items: [
      {
        question: 'Where is contemporary artist Kader Boly based?',
        answer:
          'Kader Boly is a contemporary fine artist based in Burkina Faso and Atlanta, Georgia. He splits his time between his home in Burkina Faso and his studio in Atlanta.',
        priority: 'Medium',
        sourceUrl: 'https://www.kaderboly.art/',
      },
      {
        question: 'How can I hear about new Kader Boly artwork, tours, and print releases?',
        answer:
          'Join the Kader Boly newsletter to receive updates on new artwork, tour dates, print releases, and previews of original pieces. The signup form is available on the website.',
        priority: 'Low',
        sourceUrl: 'https://www.kaderboly.art/',
      },
    ],
  },
]
