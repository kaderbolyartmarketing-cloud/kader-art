'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { trackFormConversion } from '../lib/analytics/client-conversions';

interface NewsletterPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  firstNamePlaceholder?: string;
  lastNamePlaceholder?: string;
  emailPlaceholder?: string;
  buttonText?: string;
  disclaimer?: string;
  onSubmit?: (data: { firstName: string; lastName: string; email: string }) => void;
}

export default function NewsletterPopup({
  isOpen,
  onClose,
  title = "Join Our Community",
  description = "Be the first to know about new artwork releases, upcoming exhibitions, and exclusive artist insights.",
  firstNamePlaceholder = "First Name",
  lastNamePlaceholder = "Last Name",
  emailPlaceholder = "Email Address",
  buttonText = "Subscribe Now",
  disclaimer = "No spam, unsubscribe at any time.",
  onSubmit
}: NewsletterPopupProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    
    trackFormConversion('newsletter_popup', { page_path: typeof window !== 'undefined' ? window.location.pathname : undefined });

    if (onSubmit) {
      onSubmit({ firstName, lastName, email });
    } else {
      // Default behavior - log to console
      console.log('Popup newsletter signup:', { firstName, lastName, email });
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="newsletter-popup-overlay">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="newsletter-popup-container"
          >
            <button
              onClick={onClose}
              className="newsletter-popup-close"
            >
              ×
            </button>
            
            <div className="newsletter-popup-content">
              <h3 className="newsletter-popup-title">
                {title}
              </h3>
              <p className="newsletter-popup-description">
                {description}
              </p>
              
              <form onSubmit={handleSubmit} className="newsletter-popup-form">
                <div className="newsletter-popup-name-fields">
                  <input
                    type="text"
                    name="firstName"
                    placeholder={firstNamePlaceholder}
                    required
                    className="newsletter-popup-input"
                  />
                  <input
                    type="text"
                    name="lastName"
                    placeholder={lastNamePlaceholder}
                    required
                    className="newsletter-popup-input"
                  />
                </div>
                <input
                  type="email"
                  name="email"
                  placeholder={emailPlaceholder}
                  required
                  className="newsletter-popup-input"
                />
                <button type="submit" className="newsletter-popup-button">
                  {buttonText}
                </button>
              </form>
              
              <p className="newsletter-popup-disclaimer">
                {disclaimer}
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
} 