'use client';

import { motion } from 'framer-motion';
import { trackFormConversion } from '../lib/analytics/client-conversions';

interface NewsletterProps {
  title?: string;
  description?: string;
  firstNamePlaceholder?: string;
  lastNamePlaceholder?: string;
  emailPlaceholder?: string;
  buttonText?: string;
  onSubmit?: (data: { firstName: string; lastName: string; email: string }) => void;
  className?: string;
}

export default function Newsletter({
  title = "FOLLOW MY JOURNEY!",
  description = "Sign up and get the latest updates including tour announcements, print releases, original artwork sneak-peeks + more!",
  firstNamePlaceholder = "First Name",
  lastNamePlaceholder = "Last Name",
  emailPlaceholder = "Email Address",
  buttonText = "Subscribe",
  onSubmit,
  className = ""
}: NewsletterProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    
    trackFormConversion('newsletter_footer', { page_path: typeof window !== 'undefined' ? window.location.pathname : undefined });

    if (onSubmit) {
      onSubmit({ firstName, lastName, email });
    } else {
      // Default behavior - log to console
      console.log('Newsletter signup:', { firstName, lastName, email });
    }
  };

  return (
    <section className={`newsletter-section ${className}`}>
      <div className="newsletter-container">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="newsletter-card"
        >
          <div className="newsletter-card-content">
            <h3 className="newsletter-card-title">
              {title}
            </h3>
            <p className="newsletter-card-description">
              {description}
            </p>
          </div>
          
          <form onSubmit={handleSubmit} className="newsletter-form-container">
            <div className="newsletter-name-fields">
              <input
                type="text"
                name="firstName"
                placeholder={firstNamePlaceholder}
                required
                className="newsletter-input"
              />
              <input
                type="text"
                name="lastName"
                placeholder={lastNamePlaceholder}
                required
                className="newsletter-input"
              />
            </div>
            <div className="newsletter-email-field">
              <input
                type="email"
                name="email"
                placeholder={emailPlaceholder}
                required
                className="newsletter-input"
              />
            </div>
            <button type="submit" className="newsletter-submit-button">
              {buttonText}
            </button>
          </form>
        </motion.div>
      </div>
    </section>
  );
} 