'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ShoppingBag, Instagram, Facebook } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const navigationItems = [
  // { name: 'Home', href: '/' },
  { name: 'Artwork', href: '/artwork' },
  { name: 'Artist', href: '/artist' },
  { name: 'Studio Tour', href: '/studio-tour' },
  { name: 'Contact', href: '/contact' },
];

const socialLinks = [
  { name: 'Instagram', href: 'https://www.instagram.com/KaderBoly', icon: Instagram },
  { name: 'Facebook', href: 'https://www.facebook.com/kaderbolyartist', icon: Facebook },
//   { name: 'Twitter', href: 'https://twitter.com/huntslonem', icon: Twitter },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <header className="header">
      <nav className="header-container">
        <div className="header-content">
          {/* Logo - Left */}
          <Link href="/" className="header-logo-container">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="header-logo-container"
            >
              <Image 
                src="/images/KB-black-new.png" 
                alt="KBA Logo" 
                width={180}
                height={72}
                className="header-logo-image"
                priority
              />
            </motion.div>
          </Link>

          {/* Desktop Navigation - Center */}
          <div className="header-desktop-nav">
            {navigationItems.map((item, index) => (
              <Link
                key={item.name}
                href={item.href}
                className={`header-nav-item ${index > 0 ? 'ml-20' : ''}`}
              >
                {item.name}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gray-900 transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </div>

          {/* Desktop Social & Shop - Right */}
          <div className="header-desktop-actions">
            {/* Social Links */}
            {socialLinks.map((social) => {
              const Icon = social.icon;
              return (
                <Link
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="header-social-link"
                  aria-label={social.name}
                >
                  <Icon className="w-4 h-4" />
                </Link>
              );
            })}
            
            {/* Shop Icon */}
            <Link
              href="https://www.google.com/search?newwindow=1&sca_esv=7fc613d9cd9ef286&rlz=1C5XOFX_enUS1157US1158&sxsrf=AE3TifN6hxtDO2M8Xq2v5-yb6TI2eAs83g%3A1756828733808&q=Kader%20Boly%20Art&stick=H4sIAAAAAAAAAONgU1I1qLCwSDNJSzEwMTE3MzQ2SUyzMqgwSTVPM0xOTjIxSzWxNDMyXMTK552Yklqk4JSfU6ngWFQCAKYogmk6AAAA&mat=CZ5ndUA1H5pD&ved=2ahUKEwiykvCEubqPAxXCvokEHZoDPLIQrMcEegQIIBAC"
              className="header-shop-link"
              aria-label="Shop"
            >
              <ShoppingBag className="w-5 h-5" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={toggleMenu}
            className="header-mobile-button"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="header-mobile-nav"
            >
              <div className="header-mobile-nav-content">
                {navigationItems.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="header-mobile-nav-item"
                  >
                    {item.name}
                  </Link>
                ))}
                
                {/* Mobile Social Links */}
                <div className="header-mobile-social">
                  {socialLinks.map((social) => {
                    const Icon = social.icon;
                    return (
                      <Link
                        key={social.name}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsMenuOpen(false)}
                        className="header-mobile-social-link"
                        aria-label={social.name}
                      >
                        <Icon className="w-5 h-5" />
                      </Link>
                    );
                  })}
                  <Link
                    href="https://www.google.com/search?newwindow=1&sca_esv=7fc613d9cd9ef286&rlz=1C5XOFX_enUS1157US1158&sxsrf=AE3TifN6hxtDO2M8Xq2v5-yb6TI2eAs83g%3A1756828733808&q=Kader%20Boly%20Art&stick=H4sIAAAAAAAAAONgU1I1qLCwSDNJSzEwMTE3MzQ2SUyzMqgwSTVPM0xOTjIxSzWxNDMyXMTK552Yklqk4JSfU6ngWFQCAKYogmk6AAAA&mat=CZ5ndUA1H5pD&ved=2ahUKEwiykvCEubqPAxXCvokEHZoDPLIQrMcEegQIIBAC"
                    onClick={() => setIsMenuOpen(false)}
                    className="header-mobile-shop"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Shop</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
} 