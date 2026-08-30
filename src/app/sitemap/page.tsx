'use client';

import { motion } from 'framer-motion';
import Header from '../../components/header';
import Footer from '../../components/footer';

export default function SitemapPage() {
  const sitemapData = [
    {
      title: 'Main Pages',
      links: [
        { name: 'Home', url: '/' },
        { name: 'Artwork', url: '/artwork' },
        { name: 'Artist Biography', url: '/artist' },
        { name: 'Studio Tour', url: '/studio-tour' },
        { name: 'Contact', url: '/contact' },
        { name: 'Frequently Asked Questions', url: '/faq' },
      ]
    },
    {
      title: 'Artwork Categories',
      links: [
        { name: 'Original Paintings', url: '/artwork/paintings' },
        { name: 'Prints', url: '/artwork/prints' },
        { name: 'Textiles / Mudcloths', url: '/artwork/textiles' },
        { name: 'Pottery', url: '/artwork/pottery' },
      ]
    },
    {
      title: 'Paintings by Category',
      links: [
        { name: 'Abstracts', url: '/artwork/paintings/abstracts' },
        { name: 'Animal Migrations', url: '/artwork/paintings/animal-migrations' },
        { name: 'Landscapes', url: '/artwork/paintings/landscapes' },
        { name: 'Portraits', url: '/artwork/paintings/portraits' },
      ]
    },
    {
      title: 'Prints by Category',
      links: [
        { name: 'Animal Migrations Prints', url: '/artwork/prints/animal-migrations' },
        { name: 'Portrait Prints', url: '/artwork/prints/portraits' },
      ]
    },
    {
      title: 'Legal & Policies',
      links: [
        { name: 'Privacy Policy', url: '/privacy-policy' },
        { name: 'Terms of Service', url: '/terms-of-service' },
      ]
    }
  ];

  return (
    <div className="sitemap-page">
      <Header />
      
      {/* Main Content */}
      <main className="sitemap-page-main">
        <div className="sitemap-page-container">
          {/* Page Title */}
          <div className="sitemap-page-title-section">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="sitemap-page-title"
            >
              SITEMAP
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="sitemap-page-subtitle"
            >
              Find all pages and content on our website
            </motion.p>
          </div>

          {/* Sitemap Content */}
          <div className="sitemap-content">
            {sitemapData.map((section, sectionIndex) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.6 + (sectionIndex * 0.2) }}
                className="sitemap-section"
              >
                <h2 className="sitemap-section-title">{section.title}</h2>
                <div className="sitemap-links">
                  {section.links.map((link, linkIndex) => (
                    <motion.a
                      key={link.name}
                      href={link.url}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.6, delay: 0.8 + (sectionIndex * 0.2) + (linkIndex * 0.1) }}
                      className="sitemap-link"
                    >
                      {link.name}
                    </motion.a>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Additional Info */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="sitemap-info"
          >
            <p>
              This sitemap provides an overview of all the pages available on our website. 
              If you&apos;re looking for something specific and can&apos;t find it here, please 
              <a href="/contact" className="sitemap-contact-link">contact us</a> and we&apos;ll be happy to help.
            </p>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
