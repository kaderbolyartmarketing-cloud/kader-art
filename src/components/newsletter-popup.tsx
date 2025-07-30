'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface NewsletterPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  placeholder?: string;
  buttonText?: string;
  disclaimer?: string;
  onSubmit?: (email: string) => void;
}

export default function NewsletterPopup({
  isOpen,
  onClose,
  title = "Join Our Community",
  description = "Be the first to know about new artwork releases, upcoming exhibitions, and exclusive artist insights.",
  placeholder = "Enter your email address",
  buttonText = "Subscribe Now",
  disclaimer = "No spam, unsubscribe at any time.",
  onSubmit
}: NewsletterPopupProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    
    if (onSubmit) {
      onSubmit(email);
    } else {
      // Default behavior - log to console
      console.log('Popup newsletter signup:', email);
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
                <input
                  type="email"
                  name="email"
                  placeholder={placeholder}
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