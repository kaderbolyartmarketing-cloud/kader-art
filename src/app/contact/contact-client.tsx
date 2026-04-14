'use client';

import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Header from '../../components/header';
import Footer from '../../components/footer';
import TypewriterText from '../../components/typewriter-text';
import { useHeroVersion, getHeroImage } from '../../lib/hero-utils';
import { contactInfo, inquiryTypes, faqItems } from './contact-data';
import { trackFormConversion } from '../../lib/analytics/client-conversions';

interface ContactClientProps {
  content: Record<string, string>;
}

export default function ContactClient({ content }: ContactClientProps) {
  const [heroVersion, setHeroVersion] = useState<'v1' | 'v2'>('v1');
  const currentHeroVersion = useHeroVersion();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    emailConfirm: '',
    inquiryType: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    setHeroVersion(currentHeroVersion);
  }, [currentHeroVersion]);

  const heroImage = getHeroImage('contact', heroVersion);
  const isV2 = heroVersion === 'v2';

  // Get content with fallbacks
  const contactTitle = content.contact_title || contactInfo.title;
  const contactSubtitle = content.contact_subtitle || contactInfo.subtitle;
  const contactDescription = content.contact_description || contactInfo.description;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.emailConfirm.trim()) {
      newErrors.emailConfirm = 'Please confirm your email address';
    } else if (formData.email !== formData.emailConfirm) {
      newErrors.emailConfirm = 'Email addresses do not match';
    }

    if (!formData.inquiryType) {
      newErrors.inquiryType = 'Please select an inquiry type';
    }

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.length < 10) {
      newErrors.message = 'Message must be at least 10 characters long';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    trackFormConversion('contact', { page_path: '/contact' });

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
        emailConfirm: '',
        inquiryType: '',
        subject: '',
        message: ''
      });
      setErrors({});
    }, 5000);
  };

  return (
    <div className="contact-page">
      <Header />
      
      {/* Hero Section */}
      <section className={`contact-hero ${isV2 ? 'contact-hero-v2' : ''}`}>
        {/* Background Image */}
        <div className="contact-hero-image">
          <Image 
            src={heroImage} 
            alt="Contact Kader" 
            width={1920}
            height={1080}
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Brushstroke Overlay - Only show for v1 */}
        {!isV2 && (
          <div className="contact-hero-brushstroke">
            <div className="contact-hero-content">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.2 }}
                className="contact-hero-text"
              >
                <TypewriterText 
                  text={contactTitle}
                  speed={100}
                  delay={500}
                  className="contact-hero-title"
                  tag="h1"
                />
                <TypewriterText 
                  text={contactSubtitle}
                  speed={50}
                  delay={1500}
                  className="contact-hero-subtitle"
                  tag="p"
                />
                <TypewriterText 
                  text={contactDescription}
                  speed={20}
                  delay={3000}
                  className="contact-hero-description"
                  tag="p"
                />
              </motion.div>
            </div>
          </div>
        )}

        {/* V2 Content - Overlay on combined image */}
        {isV2 && (
          <div className="contact-hero-content-v2">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="contact-hero-text-v2"
            >
              <TypewriterText 
                text={contactTitle}
                speed={100}
                delay={500}
                className="contact-hero-title-v2"
                tag="h1"
              />
              <TypewriterText 
                text={contactSubtitle}
                speed={50}
                delay={1500}
                className="contact-hero-subtitle-v2"
                tag="p"
              />
              <TypewriterText 
                text={contactDescription}
                speed={20}
                delay={3000}
                className="contact-hero-description-v2"
                tag="p"
              />
            </motion.div>
          </div>
        )}
      </section>

      {/* Contact Form Section */}
      <section className="contact-form-section">
        <div className="contact-form-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="contact-form-content"
          >
            <h2 className="contact-form-title">Send us a Message</h2>
            <p className="contact-form-description">
              Fill out the form below and we&apos;ll get back to you as soon as possible.
            </p>
            
            {!isSubmitted ? (
              <form onSubmit={handleSubmit} className="contact-form">
                <div className="contact-form-grid">
                  {/* Name */}
                  <div className="contact-form-group">
                    <label htmlFor="name" className="contact-form-label">Full Name *</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`contact-form-input ${errors.name ? 'contact-form-input-error' : ''}`}
                      placeholder="Your full name"
                    />
                    {errors.name && <span className="contact-form-error">{errors.name}</span>}
                  </div>

                  {/* Email */}
                  <div className="contact-form-group">
                    <label htmlFor="email" className="contact-form-label">Email Address *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`contact-form-input ${errors.email ? 'contact-form-input-error' : ''}`}
                      placeholder="your.email@example.com"
                    />
                    {errors.email && <span className="contact-form-error">{errors.email}</span>}
                  </div>

                  {/* Email Confirmation */}
                  <div className="contact-form-group">
                    <label htmlFor="emailConfirm" className="contact-form-label">Confirm Email *</label>
                    <input
                      type="email"
                      id="emailConfirm"
                      name="emailConfirm"
                      value={formData.emailConfirm}
                      onChange={handleInputChange}
                      className={`contact-form-input ${errors.emailConfirm ? 'contact-form-input-error' : ''}`}
                      placeholder="Confirm your email address"
                    />
                    {errors.emailConfirm && <span className="contact-form-error">{errors.emailConfirm}</span>}
                  </div>

                  {/* Inquiry Type */}
                  <div className="contact-form-group">
                    <label htmlFor="inquiryType" className="contact-form-label">Inquiry Type *</label>
                    <select
                      id="inquiryType"
                      name="inquiryType"
                      value={formData.inquiryType}
                      onChange={handleInputChange}
                      className={`contact-form-select ${errors.inquiryType ? 'contact-form-input-error' : ''}`}
                    >
                      <option value="">Select an inquiry type</option>
                      {inquiryTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    {errors.inquiryType && <span className="contact-form-error">{errors.inquiryType}</span>}
                  </div>

                  {/* Subject */}
                  <div className="contact-form-group">
                    <label htmlFor="subject" className="contact-form-label">Subject *</label>
                    <input
                      type="text"
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      className={`contact-form-input ${errors.subject ? 'contact-form-input-error' : ''}`}
                      placeholder="Brief subject of your inquiry"
                    />
                    {errors.subject && <span className="contact-form-error">{errors.subject}</span>}
                  </div>
                </div>

                {/* Message */}
                <div className="contact-form-group">
                  <label htmlFor="message" className="contact-form-label">Message *</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    className={`contact-form-textarea ${errors.message ? 'contact-form-input-error' : ''}`}
                    rows={6}
                    placeholder="Please provide details about your inquiry..."
                  />
                  {errors.message && <span className="contact-form-error">{errors.message}</span>}
                </div>

                {/* Submit Button */}
                <div className="contact-form-submit">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="contact-form-button"
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="contact-success"
              >
                <div className="contact-success-icon">✅</div>
                <h3 className="contact-success-title">Message Sent Successfully!</h3>
                <p className="contact-success-message">
                  Thank you for your message. We&apos;ll get back to you within 24-48 hours.
                </p>
                <p className="contact-success-note">
                  You will also receive a confirmation email shortly.
                </p>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="contact-faq">
        <div className="contact-faq-container">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="contact-faq-title"
          >
            Frequently Asked Questions
          </motion.h2>
          <div className="contact-faq-grid">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="contact-faq-item"
              >
                <h3 className="contact-faq-question">{item.question}</h3>
                <p className="contact-faq-answer">{item.answer}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

