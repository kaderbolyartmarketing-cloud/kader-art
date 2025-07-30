'use client';

import Carousel from '../components/carousel';
import Header from '../components/header';
import Footer from '../components/footer';
import Newsletter from '../components/newsletter';
import NewsletterPopup from '../components/newsletter-popup';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

// Sample artwork data - in a real application, this would come from a CMS or API
const artworkItems = [
  {
    id: 1,
    src: '/images/kader-bg-1.jpg',
    alt: 'Contemporary Abstract Painting',
    title: 'Vibrant Expressions',
    description: 'Exploring the intersection of color and emotion through contemporary abstract forms.',
  },
  {
    id: 2,
    src: '/images/kader-bg-2.jpg',
    alt: 'Modern Art Installation',
    title: 'Urban Reflections',
    description: 'A modern interpretation of city life and human connection.',
  },
  {
    id: 3,
    src: '/images/kader-bg-3.jpg',
    alt: 'Contemporary Sculpture',
    title: 'Forms in Motion',
    description: 'Three-dimensional explorations of movement and space.',
  },
  {
    id: 4,
    src: '/images/kader-bg-4.jpg',
    alt: 'Mixed Media Artwork',
    title: 'Textural Landscapes',
    description: 'Mixed media compositions that blur the lines between painting and sculpture.',
  },
  {
    id: 5,
    src: '/images/kader-bg-5.jpg',
    alt: 'Artist Studio Work',
    title: 'Studio Sessions',
    description: 'Behind the scenes glimpses into the creative process and artistic journey.',
  },
  {
    id: 6,
    src: '/images/kader-bg-6.jpg',
    alt: 'Artist Studio Work',
    title: 'Studio Sessions',
    description: 'Behind the scenes glimpses into the creative process and artistic journey.',
  },
];

export default function Home() {
  const [showNewsletterPopup, setShowNewsletterPopup] = useState(false);

  useEffect(() => {
    // Show newsletter popup after 10 seconds
    const timer = setTimeout(() => {
      setShowNewsletterPopup(true);
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  const handleNewsletterSubmit = (email: string) => {
    // Handle newsletter signup
    console.log('Newsletter signup:', email);
    // You can add API call here to save the email
  };

  const handlePopupSubmit = (email: string) => {
    // Handle popup newsletter signup
    console.log('Popup newsletter signup:', email);
    // You can add API call here to save the email
  };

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
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="welcome-overlay-title"
            >
              KADER BOLY ART
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8 }}
              className="welcome-overlay-subtitle"
            >
              I create unique expressions from ancient petroglyphs against modern landscapes.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1.1 }}
              className="mt-12"
            >
              <a
                href="#featured"
                className="welcome-overlay-button"
              >
                Explore Artwork
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Content Area with Newsletter */}
      <div className="relative bg-gray-900">
        {/* Newsletter Section */}
        <Newsletter 
          onSubmit={handleNewsletterSubmit}
        />

        {/* Footer */}
        <Footer />
      </div>
      
      {/* Newsletter Popup */}
      <NewsletterPopup 
        isOpen={showNewsletterPopup} 
        onClose={() => setShowNewsletterPopup(false)}
        onSubmit={handlePopupSubmit}
      />
    </div>
  );
}
