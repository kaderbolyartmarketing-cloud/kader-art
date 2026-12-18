'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { trackFormConversion } from '../lib/analytics/client-conversions';
import { buildFacebookEventId } from '../lib/tracking/facebook-event-id';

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
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;

    // Shared by the browser pixel and the server-side CompleteRegistration so Meta counts one signup.
    const metaEventId = buildFacebookEventId('CompleteRegistration');
    const trackSignup = () =>
      trackFormConversion('newsletter_popup', {
        page_path: typeof window !== 'undefined' ? window.location.pathname : undefined,
        event_id: metaEventId,
      });

    if (onSubmit) {
      trackSignup();
      onSubmit({ firstName, lastName, email });
      onClose();
      return;
    }

    setStatus('loading');
    setMessage(null);

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, formName: 'newsletter_popup', metaEventId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Something went wrong. Please try again.');
        return;
      }
      // Count the signup only once the API accepted it, not on every submit attempt.
      trackSignup();
      setStatus('success');
      setMessage('Thanks for subscribing!');
      form.reset();
      setTimeout(() => {
        onClose();
        setStatus('idle');
        setMessage(null);
      }, 1200);
    } catch {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
    }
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
              type="button"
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
                    disabled={status === 'loading'}
                    className="newsletter-popup-input"
                  />
                  <input
                    type="text"
                    name="lastName"
                    placeholder={lastNamePlaceholder}
                    required
                    disabled={status === 'loading'}
                    className="newsletter-popup-input"
                  />
                </div>
                <input
                  type="email"
                  name="email"
                  placeholder={emailPlaceholder}
                  required
                  disabled={status === 'loading'}
                  className="newsletter-popup-input"
                />
                <button
                  type="submit"
                  className="newsletter-popup-button"
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? 'Subscribing…' : buttonText}
                </button>
                {message && (
                  <p
                    className={`text-sm mt-2 ${
                      status === 'error' ? 'text-red-600' : 'text-green-700'
                    }`}
                    role="status"
                  >
                    {message}
                  </p>
                )}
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
