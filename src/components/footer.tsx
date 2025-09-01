'use client';

import Image from 'next/image';
import { Instagram, Facebook, ShoppingBag } from 'lucide-react';

const socialLinks = [
  { name: 'Instagram', href: 'https://www.instagram.com/KaderBoly', icon: Instagram },
  { name: 'Facebook', href: 'https://www.facebook.com/kaderbolyartist', icon: Facebook },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-16">
          {/* Company Info */}
          <div className="footer-section">
            <div className="mb-8">
              <div className="footer-logo-container">
                <Image 
                  src="/images/KB-white-new.png" 
                  alt="KBA Logo" 
                  width={200}
                  height={100}
                  className="footer-logo-image"
                />
              </div>
              <p className="footer-subtitle">
                Contemporary Artist
              </p>
            </div>
            
            {/* <div className="mb-8">
              <p className="footer-contact">
                Contact for any inquiries about artwork, commissions, or exhibitions at:
              </p>
              <a 
                href="mailto:contact@kaderboly.com" 
                className="footer-email"
              >
                contact@kaderboly.com
              </a>
            </div> */}

            {/* Social Links */}
            <div className="footer-social-icons">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a 
                    key={social.name}
                    href={social.href} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="footer-social-icon"
                  >
                    <Icon className="w-6 h-6" />
                  </a>
                );
              })}
              <a 
                href="/shop" 
                className="footer-social-icon"
              >
                <ShoppingBag className="w-6 h-6" />
              </a>
            </div>
          </div>

          {/* Artwork Categories */}
          <div className="footer-section">
            <h5 className="footer-section-title">
              Artwork Categories
            </h5>
            <div className="footer-links">
              <a href="/artwork/paintings" className="footer-link">
                Original Paintings
              </a>
              <a href="/artwork/prints" className="footer-link">
                Prints
              </a>
              <a href="/artwork/textiles" className="footer-link">
                Textiles
              </a>
              <a href="/artwork/pottery" className="footer-link">
                Pottery
              </a>
            </div>
          </div>

          {/* Services & Information */}
          <div className="footer-section">
            <h5 className="footer-section-title">
              Services & Information
            </h5>
            <div className="footer-links">
              <a href="/exhibitions" className="footer-link">
                Exhibitions
              </a>
              <a href="/studio-tour" className="footer-link">
                Studio Tour
              </a>
              <a href="/artist" className="footer-link">
                Artist Biography
              </a>
              <a href="/contact" className="footer-link">
                Press & Media
              </a>
              <a href="/contact" className="footer-link">
                Shipping & Handling
              </a>
              <a href="/contact" className="footer-link">
                Artwork Care
              </a>
            </div>
          </div>

          {/* Resources & Support */}
          <div className="footer-section">
            <h5 className="footer-section-title">
              Resources & Support
            </h5>
            <div className="footer-links">
              <a href="/contact" className="footer-link">
                Contact & Inquiries
              </a>
              <a href="/faq" className="footer-link">
                Frequently Asked Questions
              </a>
              <a href="/privacy-policy" className="footer-link">
                Privacy Policy
              </a>
              <a href="/terms-of-service" className="footer-link">
                Terms of Service
              </a>
              <a href="/accessibility" className="footer-link">
                Accessibility
              </a>
              <a href="/sitemap" className="footer-link">
                Sitemap
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="footer-copyright">
          <p>
            © 2024 Kader Boly. All rights reserved. This website is managed by Kader Boly Studio.
          </p>
        </div>
      </div>
    </footer>
  );
} 