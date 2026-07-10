'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import Carousel from '../components/carousel';
import Header from '../components/header';
import Footer from '../components/footer';
import NewsletterPopup from '../components/newsletter-popup';
import TypewriterText from '../components/typewriter-text';

interface ArtworkItem {
  id: number;
  src: string;
  alt: string;
}

interface HomeClientProps {
  content: Record<string, string>;
  artworkItems: ArtworkItem[];
}

export default function HomeClient({ content, artworkItems }: HomeClientProps) {
  const [showNewsletterPopup, setShowNewsletterPopup] = useState(false);

  useEffect(() => {
    // Check if user has previously closed the popup
    const hasClosedPopup = localStorage.getItem('newsletter-popup-closed');
    if (hasClosedPopup === 'true') {
      return; // Don't show popup if user has closed it before
    }

    // Exit intent detection for newsletter popup
    const handleMouseLeave = (e: MouseEvent) => {
      // Check if mouse is leaving the viewport from the top
      if (e.clientY <= 0) {
        setShowNewsletterPopup(true);
      }
    };

    // Add event listener for mouse leave
    document.addEventListener('mouseleave', handleMouseLeave);

    // Cleanup
    return () => {
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  const handlePopupSubmit = (data: { firstName: string; lastName: string; email: string }) => {
    // Handle popup newsletter signup
    console.log('Popup newsletter signup:', data);
    // You can add API call here to save the data
  };

  const handlePopupClose = () => {
    setShowNewsletterPopup(false);
    // Remember that user has closed the popup
    localStorage.setItem('newsletter-popup-closed', 'true');
  };

  // Get content with fallbacks
  const heroTitle = content.hero_title || 'KADER BOLY ART';
  const heroSubtitle = content.hero_subtitle || 'I create unique expressions from ancient petroglyphs against modern landscapes.';

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      
      {/* Hero Section with Full-Screen Carousel */}
      <section className="relative h-screen group">
        <Carousel 
          items={artworkItems}
          autoRotate={true}
          interval={6000}
          className="h-full"
        />
        
        {/* Welcome overlay */}
        <div className="welcome-overlay">
          <div className="welcome-overlay-content">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.5 }}
            >
              <TypewriterText 
                text={heroTitle}
                speed={100}
                delay={1000}
                className="welcome-overlay-title"
                tag="h1"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8 }}
            >
              <TypewriterText 
                text={heroSubtitle}
                speed={30}
                delay={3000}
                className="welcome-overlay-subtitle"
                tag="p"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1.1 }}
              className="mt-12"
            >
              <Link
                href="/artwork"
                className="welcome-overlay-button"
              >
                Explore Artwork
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
      
      {/* Newsletter Popup */}
      <NewsletterPopup 
        isOpen={showNewsletterPopup} 
        onClose={handlePopupClose}
        onSubmit={handlePopupSubmit}
      />
    </div>
  );
}

