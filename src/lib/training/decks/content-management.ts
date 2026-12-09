import type { Deck } from '../types'

export const contentManagementDeck: Deck = {
  id: 'content-management',
  title: 'Content management',
  summary: 'Edit the words on site pages, tune search settings, manage the FAQ, and organise categories.',
  audience: 'team',
  minutes: 5,
  slides: [
    {
      id: 'intro',
      layout: 'title',
      title: 'Content management',
      subtitle: 'Change the words on the site without touching any code.',
    },
    {
      id: 'what-you-can-edit',
      layout: 'steps',
      title: 'What lives where',
      steps: [
        { title: 'Content', body: 'Headlines and text blocks on pages such as the home page and the artist page.' },
        { title: 'SEO', body: 'How each page appears in Google and when a link is shared.' },
        { title: 'FAQ', body: 'The questions and answers shown on the FAQ page.' },
        { title: 'Categories', body: 'The shop structure that products are placed in.' },
        { title: 'Products', body: 'Artwork titles, descriptions, and images. See the product decks.' },
      ],
    },
    {
      id: 'content-editor',
      layout: 'shot',
      title: 'Editing page content',
      caption: 'Pick a page, edit its blocks, and save. Each block says where its text appears.',
      image: {
        src: '/training/content-management/content-editor.png',
        alt: 'The Content page listing site pages and their editable text blocks',
        pending: true,
      },
      highlights: [
        { x: 4, y: 14, w: 28, h: 70, label: 'Choose a page' },
        { x: 36, y: 14, w: 60, h: 70, label: 'Edit the blocks' },
      ],
    },
    {
      id: 'content-tips',
      layout: 'callout',
      title: 'Before you rewrite a page',
      tone: 'warning',
      body: 'Saved text goes live for shoppers shortly after you save, on their next page load.',
      points: [
        'Copy the existing text somewhere safe before a big rewrite.',
        'Open the public page in another tab to check how your words look.',
        'Check the page on a phone as well as a computer.',
      ],
    },
    {
      id: 'seo',
      layout: 'steps',
      title: 'Search settings (SEO)',
      intro: 'Pages that support it have an SEO screen.',
      steps: [
        { title: 'Title and description', body: 'What people read in Google results. Keep titles short and descriptions to a sentence or two.' },
        { title: 'Social sharing', body: 'The image and text shown when someone shares a link on Facebook or X.' },
        { title: 'Be careful with advanced fields', body: 'Canonical address and indexing options can remove a page from Google. Change them only if you know why.' },
      ],
    },
    {
      id: 'faq',
      layout: 'callout',
      title: 'The FAQ',
      tone: 'tip',
      body: 'Open Content, then FAQ, to add, edit, and reorder questions.',
      points: [
        'Write answers the way you would say them to a collector.',
        'Cover shipping, framing, returns, and care. These are the questions that cost the most emails.',
      ],
    },
    {
      id: 'categories',
      layout: 'shot',
      title: 'Categories',
      caption: 'Add a category to create a new destination in the shop. Products appear under the categories you tick on them.',
      image: {
        src: '/training/content-management/categories.png',
        alt: 'The Categories page with the Add category button',
        pending: true,
      },
      highlights: [{ x: 74, y: 8, w: 22, h: 8, label: 'Add category' }],
    },
    {
      id: 'category-rules',
      layout: 'callout',
      title: 'Categories affect addresses',
      tone: 'info',
      body: 'A product\'s category decides the path in its web address, for example Prints, then Animal Migrations.',
      points: [
        'Create a category before you import or add products that need it.',
        'Renaming or moving a category can change the addresses of the products inside it.',
      ],
    },
    {
      id: 'recap',
      layout: 'recap',
      title: 'Recap',
      points: [
        'Content edits page text. SEO controls how the page appears in search and social.',
        'The FAQ lives under Content.',
        'Categories shape the shop and the product addresses.',
        'Check the public page after every change.',
      ],
    },
  ],
}
