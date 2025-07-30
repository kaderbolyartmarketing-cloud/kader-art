'use client';

import { motion } from 'framer-motion';

interface NewsletterProps {
  title?: string;
  description?: string;
  placeholder?: string;
  buttonText?: string;
  onSubmit?: (email: string) => void;
  className?: string;
}

export default function Newsletter({
  title = "SUBSCRIBE TO OUR NEWSLETTER!",
  description = "Get notified about new artwork, exhibitions, & more",
  placeholder = "Your email address",
  buttonText = "Subscribe",
  onSubmit,
  className = ""
}: NewsletterProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    
    if (onSubmit) {
      onSubmit(email);
    } else {
      // Default behavior - log to console
      console.log('Newsletter signup:', email);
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
            <div className="newsletter-input-group">
              <input
                type="email"
                name="email"
                placeholder={placeholder}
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