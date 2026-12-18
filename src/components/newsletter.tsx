'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { trackFormConversion } from '../lib/analytics/client-conversions';
import { buildFacebookEventId } from '../lib/tracking/facebook-event-id';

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
      trackFormConversion('newsletter_footer', {
        page_path: typeof window !== 'undefined' ? window.location.pathname : undefined,
        event_id: metaEventId,
      });

    if (onSubmit) {
      trackSignup();
      onSubmit({ firstName, lastName, email });
      return;
    }

    setStatus('loading');
    setMessage(null);

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, formName: 'newsletter_footer', metaEventId }),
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
    } catch {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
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
                disabled={status === 'loading'}
                className="newsletter-input"
              />
              <input
                type="text"
                name="lastName"
                placeholder={lastNamePlaceholder}
                required
                disabled={status === 'loading'}
                className="newsletter-input"
              />
            </div>
            <div className="newsletter-email-field">
              <input
                type="email"
                name="email"
                placeholder={emailPlaceholder}
                required
                disabled={status === 'loading'}
                className="newsletter-input"
              />
            </div>
            <button
              type="submit"
              className="newsletter-submit-button"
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
        </motion.div>
      </div>
    </section>
  );
}
