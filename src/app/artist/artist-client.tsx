'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import Header from '../../components/header';
import Footer from '../../components/footer';
import TypewriterText from '../../components/typewriter-text';
import { useHeroVersion, getHeroImage } from '../../lib/hero-utils';
import { storySections, exhibitions } from './artist-data';

interface ArtistClientProps {
  content: Record<string, string>;
}

export default function ArtistClient({ content }: ArtistClientProps) {
  const [heroVersion, setHeroVersion] = useState<'v1' | 'v2'>('v1');
  const currentHeroVersion = useHeroVersion();

  useEffect(() => {
    setHeroVersion(currentHeroVersion);
  }, [currentHeroVersion]);

  const heroImage = getHeroImage('artist', heroVersion);
  const isV2 = heroVersion === 'v2';

  // Get content with fallbacks
  const artistBioTitle = content.artist_bio_title || 'KADER BOLY';
  const artistBioSubtitle = content.artist_bio_subtitle || 'Creating unique expressions from ancient petroglyphs against modern landscapes';

  // Update story sections with content from database
  const updatedStorySections = storySections.map((section) => {
    const titleKey = `artist_${section.id}_title`;
    const subtitleKey = `artist_${section.id}_subtitle`;
    const contentKey = `artist_${section.id}_content`;

    return {
      ...section,
      title: content[titleKey] || section.title,
      subtitle: content[subtitleKey] || section.subtitle,
      content: content[contentKey] || section.content,
    };
  });

  return (
    <div className="artist-page">
      <Header />
      
      {/* Hero Section */}
      <section className={`artist-hero ${isV2 ? 'artist-hero-v2' : ''}`}>
        {/* Background Image */}
        <div className="artist-hero-image">
          <Image 
            src={heroImage} 
            alt="Kader Boly portrait" 
            width={1920}
            height={1080}
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Brushstroke Overlay - Only show for v1 */}
        {!isV2 && (
          <div className="artist-hero-brushstroke">
            <div className="artist-hero-content">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.2 }}
                className="artist-hero-text"
              >
                <TypewriterText 
                  text={artistBioTitle} 
                  speed={100}
                  delay={500}
                  className="artist-hero-title"
                  tag="h1"
                />
                <TypewriterText 
                  text={artistBioSubtitle}
                  speed={30}
                  delay={2000}
                  className="artist-hero-subtitle"
                  tag="p"
                />
              </motion.div>
            </div>
          </div>
        )}

        {/* V2 Content - Overlay on combined image */}
        {isV2 && (
          <div className="artist-hero-content-v2">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="artist-hero-text-v2"
            >
              <TypewriterText 
                text={artistBioTitle} 
                speed={100}
                delay={500}
                className="artist-hero-title-v2"
                tag="h1"
              />
              <TypewriterText 
                text={artistBioSubtitle}
                speed={30}
                delay={2000}
                className="artist-hero-subtitle-v2"
                tag="p"
              />
            </motion.div>
          </div>
        )}
      </section>

      {/* Story Sections */}
      <section className="artist-story">
        <div className="artist-story-container">
          {updatedStorySections.map((section, index) => (
            <motion.div
              key={section.id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              viewport={{ once: true }}
              className="artist-story-section"
            >
              <div className="artist-story-content">
                <div className="artist-story-text">
                  <h2 className="artist-story-title">{section.title}</h2>
                  <h3 className="artist-story-subtitle">{section.subtitle}</h3>
                  <p className="artist-story-paragraph">{section.content}</p>
                </div>
                <div className="artist-story-image">
                  <Image 
                    src={section.image} 
                    alt={section.imageAlt} 
                    width={600}
                    height={400}
                    className="w-full h-auto"
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Exhibition Highlights */}
      <section className="artist-exhibitions">
        <div className="artist-exhibitions-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="artist-exhibitions-title"
          >
            Exhibition Highlights
          </motion.h2>
          <div className="artist-exhibitions-grid">
            {exhibitions.map((exhibition, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="artist-exhibition-card"
              >
                <div className="artist-exhibition-year">{exhibition.year}</div>
                <h3 className="artist-exhibition-title">{exhibition.title}</h3>
                <p className="artist-exhibition-venue">{exhibition.venue}</p>
                <p className="artist-exhibition-description">{exhibition.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="artist-contact">
        <div className="artist-contact-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="artist-contact-content"
          >
            <h2 className="artist-contact-title">Connect with Kader</h2>
            <p className="artist-contact-description">
              For inquiries about commissions, collaborations, or studio visits, please reach out directly.
            </p>
            <div className="artist-contact-info">
              <a href="/contact" className="artist-contact-button">
                Contact Kader
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

