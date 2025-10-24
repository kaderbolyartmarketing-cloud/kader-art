'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import Header from '../../components/header';
import Footer from '../../components/footer';
import TypewriterText from '../../components/typewriter-text';
import { useHeroVersion, getHeroImage } from '../../lib/hero-utils';

// Artist story sections
const storySections = [
  {
    id: 'journey',
    title: 'The Journey',
    subtitle: 'From Ancient Petroglyphs to Modern Expression',
    content: `Kader Boly's artistic journey began in the vast landscapes of West Africa, where ancient petroglyphs carved into stone told stories of human connection with nature that spanned millennia. These early encounters with primitive art forms planted the seeds of what would become a lifelong exploration of the intersection between ancient wisdom and contemporary expression.

Growing up surrounded by these powerful symbols of human creativity, Kader developed a deep appreciation for the universal language of art - one that transcends time, culture, and geography. The petroglyphs weren't just historical artifacts; they were living testaments to humanity's eternal quest to understand and express our relationship with the natural world.

This foundation would later inform every aspect of Kader's artistic practice, from the choice of materials to the philosophical underpinnings of each composition. The ancient artists who carved these symbols into stone were not just recording their world; they were creating a bridge between the physical and spiritual realms, between human consciousness and the natural forces that shape our existence.`,
    image: '/images/new-2.jpg',
    imageAlt: 'Ancient petroglyphs in stone'
  },
  {
    id: 'philosophy',
    title: 'Artistic Philosophy',
    subtitle: 'Where Ancient Wisdom Meets Modern Expression',
    content: `Kader's work represents a bridge between the ancient and the contemporary, between the spiritual and the material. Each piece is a meditation on the enduring human impulse to create meaning through visual expression, filtered through the lens of modern artistic practice.

The artist's approach is deeply rooted in the understanding that art is not merely decorative, but a fundamental human need - a way of processing our relationship with the world around us. This philosophy manifests in works that are both deeply personal and universally accessible, speaking to the shared human experience while honoring the individual journey of each viewer.

Kader's studio practice reflects this balance between tradition and innovation. Ancient techniques are reimagined through contemporary materials and methods, creating works that feel both timeless and urgently present. The artist's commitment to craftsmanship is matched only by their dedication to emotional authenticity, ensuring that each piece carries the weight of genuine human experience.`,
    image: '/images/new-1.jpg',
    imageAlt: 'Kader working in the studio'
  },
  {
    id: 'process',
    title: 'The Creative Process',
    subtitle: 'From Inspiration to Realization',
    content: `Kader's creative process begins with deep observation and contemplation. The artist spends countless hours studying natural forms, from the grand sweep of migrating herds to the intimate details of individual animal expressions. This research phase is crucial, as it allows Kader to understand not just the visual aspects of their subjects, but their essential nature and behavior patterns.

The studio becomes a laboratory for translating these observations into visual language. Kader's approach is both methodical and intuitive, combining careful planning with spontaneous expression. The artist often works on multiple pieces simultaneously, allowing ideas to develop and evolve across different compositions.

Materials are chosen with intention, each selection reflecting both practical considerations and symbolic meaning. The artist's palette is carefully curated to capture the subtle variations of natural light and color, while the choice of canvas or paper reflects the intended emotional impact of each work.

The final stage of creation involves a delicate balance between technical precision and emotional expression. Kader's hand is guided by years of practice and study, but also by the intuitive understanding that comes from deep engagement with the subject matter.`,
    image: '/images/creative.jpg',
    imageAlt: 'Artistic process and materials'
  }
];

// Exhibition highlights
const exhibitions = [
  {
    year: '2024',
    title: 'Contemporary Expressions',
    venue: 'Modern Art Gallery, New York',
    description: 'Solo exhibition featuring the latest series exploring animal migration patterns and their connection to human movement and displacement.'
  },
  {
    year: '2023',
    title: 'Ancient Echoes',
    venue: 'International Art Fair, London',
    description: 'Featured artist presentation highlighting the influence of ancient petroglyphs on contemporary artistic practice.'
  },
  {
    year: '2022',
    title: 'Natural Rhythms',
    venue: 'Contemporary Art Center, Paris',
    description: 'Group exhibition exploring the intersection of natural patterns and human creativity, featuring Kader\'s landscape series.'
  },
  {
    year: '2021',
    title: 'Emerging Voices',
    venue: 'Art Basel, Miami',
    description: 'Recognition as one of the most promising contemporary artists working at the intersection of traditional and modern techniques.'
  }
];

// Press highlights
// const pressHighlights = [
//   {
//     year: '2024',
//     publication: 'Art Forum',
//     title: 'The Bridge Between Ancient and Modern',
//     excerpt: 'Kader Boly\'s work represents a rare synthesis of ancient wisdom and contemporary expression...'
//   },
//   {
//     year: '2023',
//     publication: 'Contemporary Art Review',
//     title: 'Where Petroglyphs Meet Canvas',
//     excerpt: 'In an age of digital reproduction, Boly\'s hand-crafted approach feels both revolutionary and deeply traditional...'
//   },
//   {
//     year: '2022',
//     publication: 'Art Collector Magazine',
//     title: 'The Emotional Language of Migration',
//     excerpt: 'Boly\'s animal migration series speaks to universal themes of movement, change, and adaptation...'
//   }
// ];

export default function ArtistPage() {
  const [heroVersion, setHeroVersion] = useState<'v1' | 'v2'>('v1');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setHeroVersion(useHeroVersion());
  }, []);

  const heroImage = getHeroImage('artist', heroVersion);
  const isV2 = heroVersion === 'v2';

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
                  text="KADER BOLY" 
                  speed={100}
                  delay={500}
                  className="artist-hero-title"
                  tag="h1"
                />
                <TypewriterText 
                  text="Creating unique expressions from ancient petroglyphs against modern landscapes"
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
                text="KADER BOLY" 
                speed={100}
                delay={500}
                className="artist-hero-title-v2"
                tag="h1"
              />
              <TypewriterText 
                text="Creating unique expressions from ancient petroglyphs against modern landscapes"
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
          {storySections.map((section, index) => (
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

      {/* Studio Gallery */}
      {/* <section className="artist-studio">
        <div className="artist-studio-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="artist-studio-title"
          >
            The Studio
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            viewport={{ once: true }}
            className="artist-studio-description"
          >
            A sacred space where ancient inspiration meets contemporary creation
          </motion.p>
          <div className="artist-studio-gallery">
            {[1, 2, 3, 4].map((num) => (
              <motion.div
                key={num}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: num * 0.1 }}
                viewport={{ once: true }}
                className="artist-studio-image"
              >
                <Image 
                  src={`/images/studio-${num}.jpg`} 
                  alt={`Studio view ${num}`} 
                  width={300}
                  height={225}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section> */}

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

      {/* Press Highlights */}
      {/* <section className="artist-press">
        <div className="artist-press-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="artist-press-title"
          >
            Press & Recognition
          </motion.h2>
          <div className="artist-press-grid">
            {pressHighlights.map((press, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="artist-press-card"
              >
                <div className="artist-press-year">{press.year}</div>
                <h3 className="artist-press-publication">{press.publication}</h3>
                <h4 className="artist-press-title">{press.title}</h4>
                <p className="artist-press-excerpt">{press.excerpt}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section> */}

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