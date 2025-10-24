'use client';

import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Header from '../../components/header';
import Footer from '../../components/footer';
import TypewriterText from '../../components/typewriter-text';
import { useHeroVersion, getHeroImage } from '../../lib/hero-utils';

// Studio tour information
const studioInfo = {
  title: 'Studio Tour',
  subtitle: 'Experience the creative process firsthand',
  description: `Join Kader in his studio for an intimate exploration of his artistic practice. During your visit, you'll have the opportunity to see works in progress, learn about the creative process, and gain insight into the techniques and philosophies that inform each piece.

Our studio tours are designed to be personal and engaging, allowing you to connect with the artist and understand the journey from inspiration to finished artwork.`,
  duration: '60-90 minutes',
  groupSize: 'Maximum 4 guests per tour',
  availability: 'Tuesday - Saturday, 10:00 AM - 6:00 PM',
  location: 'Private studio in the heart of the city'
};

// Available time slots (mock data)
const availableSlots = [
  { id: 1, time: '10:00 AM', date: '2024-01-15', available: true },
  { id: 2, time: '2:00 PM', date: '2024-01-15', available: true },
  { id: 3, time: '4:00 PM', date: '2024-01-15', available: false },
  { id: 4, time: '10:00 AM', date: '2024-01-16', available: true },
  { id: 5, time: '2:00 PM', date: '2024-01-16', available: true },
  { id: 6, time: '4:00 PM', date: '2024-01-16', available: true },
  { id: 7, time: '10:00 AM', date: '2024-01-17', available: true },
  { id: 8, time: '2:00 PM', date: '2024-01-17', available: false },
  { id: 9, time: '4:00 PM', date: '2024-01-17', available: true },
];

// Studio tour highlights
const tourHighlights = [
  {
    title: 'Works in Progress',
    description: 'See current projects and understand the evolution of ideas from concept to completion.',
    icon: '🎨'
  },
  {
    title: 'Personal Q&A',
    description: 'Ask questions about the creative process, inspiration, and artistic philosophy.',
    icon: '💭'
  },
  {
    title: 'Exclusive Preview',
    description: 'See my full inventory of artwork including unseen originals on canvas, prints, textiles, sculptures, and more',
    icon: '👁️'
  },
  {
    title: 'Technique Demonstration',
    description: 'Watch Kader demonstrate specific techniques and learn about the materials and methods used. Only applicable if Kader is present during tour*',
    icon: '🖌️'
  }

  
];

export default function StudioTourPage() {
  const [heroVersion, setHeroVersion] = useState<'v1' | 'v2'>('v1');
  const [mounted, setMounted] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    guests: '1',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setHeroVersion(useHeroVersion());
  }, []);

  const heroImage = getHeroImage('studio-tour', heroVersion);
  const isV2 = heroVersion === 'v2';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsSubmitting(false);
    setIsSubmitted(true);
    
    // Reset form after successful submission
    setTimeout(() => {
      setIsSubmitted(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        guests: '1',
        message: ''
      });
      setSelectedDate('');
      setSelectedTime('');
    }, 5000);
  };

  const getAvailableSlotsForDate = (date: string) => {
    return availableSlots.filter(slot => slot.date === date && slot.available);
  };

  return (
    <div className="studio-tour-page">
      <Header />
      
      {/* Hero Section */}
      <section className={`studio-tour-hero ${isV2 ? 'studio-tour-hero-v2' : ''}`}>
        {/* Background Image */}
        <div className="studio-tour-hero-image">
          <Image 
            src={heroImage} 
            alt="Studio tour preview" 
            width={1920}
            height={1080}
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Brushstroke Overlay - Only show for v1 */}
        {!isV2 && (
          <div className="studio-tour-hero-brushstroke">
            <div className="studio-tour-hero-content">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.2 }}
                className="studio-tour-hero-text"
              >
                <TypewriterText 
                  text={studioInfo.title}
                  speed={100}
                  delay={500}
                  className="studio-tour-hero-title"
                  tag="h1"
                />
                <TypewriterText 
                  text={studioInfo.subtitle}
                  speed={50}
                  delay={1500}
                  className="studio-tour-hero-subtitle"
                  tag="p"
                />
                <TypewriterText 
                  text={studioInfo.description}
                  speed={20}
                  delay={3000}
                  className="studio-tour-hero-description"
                  tag="p"
                />
              </motion.div>
            </div>
          </div>
        )}

        {/* V2 Content - Overlay on combined image */}
        {isV2 && (
          <div className="studio-tour-hero-content-v2">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="studio-tour-hero-text-v2"
            >
              <TypewriterText 
                text={studioInfo.title}
                speed={100}
                delay={500}
                className="studio-tour-hero-title-v2"
                tag="h1"
              />
              <TypewriterText 
                text={studioInfo.subtitle}
                speed={50}
                delay={1500}
                className="studio-tour-hero-subtitle-v2"
                tag="p"
              />
              <TypewriterText 
                text={studioInfo.description}
                speed={20}
                delay={3000}
                className="studio-tour-hero-description-v2"
                tag="p"
              />
            </motion.div>
          </div>
        )}
      </section>

      {/* Tour Highlights */}
      <section className="studio-tour-highlights">
        <div className="studio-tour-highlights-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="studio-tour-highlights-title"
          >
            What to Expect
          </motion.h2>
          <div className="studio-tour-highlights-grid">
            {tourHighlights.map((highlight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="studio-tour-highlight-card"
              >
                <div className="studio-tour-highlight-icon">{highlight.icon}</div>
                <h3 className="studio-tour-highlight-title">{highlight.title}</h3>
                <p className="studio-tour-highlight-description">{highlight.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Section */}
      <section className="studio-tour-booking">
        <div className="studio-tour-booking-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="studio-tour-booking-content"
          >
            <h2 className="studio-tour-booking-title">Schedule Your Visit</h2>
            <p className="studio-tour-booking-description">
              Select your preferred date and time to schedule a private studio tour with Kader.
            </p>
            
            {/* Tour Information */}
            {/* <div className="studio-tour-info">
              <div className="studio-tour-info-item">
                <span className="studio-tour-info-label">Duration:</span>
                <span className="studio-tour-info-value">{studioInfo.duration}</span>
              </div>
              <div className="studio-tour-info-item">
                <span className="studio-tour-info-label">Group Size:</span>
                <span className="studio-tour-info-value">{studioInfo.groupSize}</span>
              </div>
              <div className="studio-tour-info-item">
                <span className="studio-tour-info-label">Availability:</span>
                <span className="studio-tour-info-value">{studioInfo.availability}</span>
              </div>
              <div className="studio-tour-info-item">
                <span className="studio-tour-info-label">Location:</span>
                <span className="studio-tour-info-value">{studioInfo.location}</span>
              </div>
            </div> */}

            {/* Booking Form */}
            {!isSubmitted ? (
              <form onSubmit={handleSubmit} className="studio-tour-form">
                <div className="studio-tour-form-grid">
                  {/* Date Selection */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="date" className="studio-tour-form-label">Select Date</label>
                    <select
                      id="date"
                      name="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="studio-tour-form-select"
                      required
                    >
                      <option value="">Choose a date</option>
                      <option value="2024-01-15">Monday, January 15, 2024</option>
                      <option value="2024-01-16">Tuesday, January 16, 2024</option>
                      <option value="2024-01-17">Wednesday, January 17, 2024</option>
                    </select>
                  </div>

                  {/* Time Selection */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="time" className="studio-tour-form-label">Select Time</label>
                    <select
                      id="time"
                      name="time"
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="studio-tour-form-select"
                      required
                      disabled={!selectedDate}
                    >
                      <option value="">Choose a time</option>
                      {selectedDate && getAvailableSlotsForDate(selectedDate).map(slot => (
                        <option key={slot.id} value={slot.time}>
                          {slot.time}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Name */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="name" className="studio-tour-form-label">Full Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="studio-tour-form-input"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="email" className="studio-tour-form-label">Email Address</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="studio-tour-form-input"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="phone" className="studio-tour-form-label">Phone Number</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="studio-tour-form-input"
                    />
                  </div>

                  {/* Number of Guests */}
                  <div className="studio-tour-form-group">
                    <label htmlFor="guests" className="studio-tour-form-label">Number of Guests</label>
                    <select
                      id="guests"
                      name="guests"
                      value={formData.guests}
                      onChange={handleInputChange}
                      className="studio-tour-form-select"
                      required
                    >
                      <option value="1">1 guest</option>
                      <option value="2">2 guests</option>
                      <option value="3">3 guests</option>
                      <option value="4">4 guests</option>
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div className="studio-tour-form-group">
                  <label htmlFor="message" className="studio-tour-form-label">Special Requests or Questions</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    className="studio-tour-form-textarea"
                    rows={4}
                    placeholder="Any special requests or questions about the studio tour..."
                  />
                </div>

                {/* Submit Button */}
                <div className="studio-tour-form-submit">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="studio-tour-form-button"
                  >
                    {isSubmitting ? 'Scheduling...' : 'Schedule Studio Tour'}
                  </button>
                </div>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="studio-tour-success"
              >
                <div className="studio-tour-success-icon">✅</div>
                <h3 className="studio-tour-success-title">Tour Scheduled Successfully!</h3>
                <p className="studio-tour-success-message">
                  Thank you for scheduling your studio tour. You will receive a confirmation email with all the details shortly.
                </p>
                <p className="studio-tour-success-note">
                  Please check your email for the confirmation and any additional information about your visit.
                </p>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Studio Gallery Preview */}
      <section className="studio-tour-gallery">
        <div className="studio-tour-gallery-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="studio-tour-gallery-title"
          >
            Studio Preview
          </motion.h2>
          <div className="studio-tour-gallery-grid">
            {[1, 2, 3].map((num) => (
              <motion.div
                key={num}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: num * 0.1 }}
                viewport={{ once: true }}
                className="studio-tour-gallery-image"
              >
                <Image 
                  src={`/images/studio-${num}.jpg`} 
                  alt={`Studio preview ${num}`} 
                  width={400}
                  height={225}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
} 