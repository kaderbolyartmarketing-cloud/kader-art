'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Instagram, Facebook } from 'lucide-react';
import Newsletter from './newsletter';

const socialLinks = [
  { name: 'Instagram', href: 'https://www.instagram.com/KaderBoly', icon: Instagram },
  { name: 'Facebook', href: 'https://www.facebook.com/kaderbolyartist', icon: Facebook },
];

export default function Footer() {
  return (
    <footer className="footer-white">
      {/* Newsletter Section */}
      <div className="footer-newsletter-section">
        <Newsletter />
      </div>

      {/* Footer Content */}
      <div className="footer-content-white">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-16">
          {/* Company Info */}
          <div className="footer-section-white">
            <div className="mb-8">
              <div className="footer-logo-container">
                <Image 
                  src="/images/KB-black-new.png" 
                  alt="KBA Logo" 
                  width={200}
                  height={100}
                  className="footer-logo-image"
                />
              </div>
              <p className="footer-subtitle-white">
                Contemporary Artist
              </p>
            </div>
            
            <div className="mb-8">
              <p className="footer-contact-white">
                Contact for any inquiries about artwork, commissions, or exhibitions
              </p>
              {/* <a 
                href="mailto:contact@kaderboly.com" 
                className="footer-email-white"
              >
                contact@kaderboly.com
              </a> */}
            </div>

            {/* Social Links */}
            <div className="footer-social-icons-white">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a 
                    key={social.name}
                    href={social.href} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="footer-social-icon-white"
                  >
                    <Icon className="w-6 h-6" />
                  </a>
                );
              })}
              <a 
                href="https://www.google.com/search?newwindow=1&sca_esv=7fc613d9cd9ef286&rlz=1C5XOFX_enUS1157US1158&sxsrf=AE3TifN6hxtDO2M8Xq2v5-yb6TI2eAs83g%3A1756828733808&q=Kader%20Boly%20Art&stick=H4sIAAAAAAAAAONgU1I1qLCwSDNJSzEwMTE3MzQ2SUyzMqgwSTVPM0xOTjIxSzWxNDMyXMTK552Yklqk4JSfU6ngWFQCAKYogmk6AAAA&mat=CZ5ndUA1H5pD&ved=2ahUKEwiykvCEubqPAxXCvokEHZoDPLIQrMcEegQIIBAC" 
                className="footer-social-icon-white"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Artwork Categories */}
          <div className="footer-section-white">
            <h5 className="footer-section-title-white">
              Artwork Categories
            </h5>
            <div className="footer-links-white">
              <Link href="/artwork/paintings" className="footer-link-white">
                Original Paintings
              </Link>
              <Link href="/artwork/prints" className="footer-link-white">
                Prints
              </Link>
              <Link href="/artwork/textiles" className="footer-link-white">
                Textiles / Mudcloths
              </Link>
              <Link href="/artwork/furniture" className="footer-link-white">
                Furniture
              </Link>
              <Link href="/artwork/pottery" className="footer-link-white">
                Pottery
              </Link>
            </div>
          </div>

          {/* Services & Information */}
          <div className="footer-section-white">
            <h5 className="footer-section-title-white">
              Services & Information
            </h5>
            <div className="footer-links-white">
              {/* <a href="/exhibitions" className="footer-link-white">
                Current Exhibitions
              </a> */}
              <Link href="/studio-tour" className="footer-link-white">
                Studio Tour
              </Link>
              <Link href="/artist" className="footer-link-white">
                Artist Biography
              </Link>
              {/* <a href="/press" className="footer-link-white">
                Press & Media
              </a> */}
              {/* <a href="/shipping" className="footer-link-white">
                Shipping & Handling
              </a>
              <a href="/care-instructions" className="footer-link-white">
                Artwork Care
              </a> */}
            </div>
          </div>

          {/* Resources & Support */}
          <div className="footer-section-white">
            <h5 className="footer-section-title-white">
              Resources & Support
            </h5>
            <div className="footer-links-white">
              <Link href="/contact" className="footer-link-white">
                Contact & Inquiries
              </Link>
              {/* <a href="/faq" className="footer-link-white">
                Frequently Asked Questions
              </a> */}
              <Link href="/privacy-policy" className="footer-link-white">
                Privacy Policy
              </Link>
              <Link href="/terms-of-service" className="footer-link-white">
                Terms of Service
              </Link>
              {/* <a href="/accessibility" className="footer-link-white">
                Accessibility
              </a> */}
              <Link href="/sitemap" className="footer-link-white">
                Sitemap
              </Link>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="footer-copyright-white">
          <p>
            © 2024 Kader Boly. All rights reserved. This website is managed by Kader Boly Studio.
          </p>
        </div>
      </div>
    </footer>
  );
} 