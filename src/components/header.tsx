'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Instagram, Facebook, ShoppingBag, Menu, X } from 'lucide-react';

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-content">
          {/* Logo */}
          <div className="header-logo-container">
            <a href="/" className="header-logo-text">
              KADER BOLY
            </a>
          </div>

          {/* Desktop Navigation */}
          <nav className="header-desktop-nav">
            <a href="/artwork" className="header-nav-item">Artwork</a>
            <a href="/artist" className="header-nav-item">Artist</a>
          </nav>

          {/* Desktop Social & Shop */}
          <div className="header-desktop-actions">
            <a href="#" className="header-social-link">
              <Instagram className="w-5 h-5" />
            </a>
            <a href="#" className="header-social-link">
              <Facebook className="w-5 h-5" />
            </a>
            <a href="#" className="header-shop-link">
              <ShoppingBag className="w-5 h-5" />
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="header-mobile-button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="header-mobile-nav"
            >
              <div className="header-mobile-nav-content">
                <a href="/artwork" className="header-mobile-nav-item">Artwork</a>
                <a href="/artist" className="header-mobile-nav-item">Artist</a>
              </div>
              <div className="header-mobile-social">
                <a href="#" className="header-mobile-social-link">
                  <Instagram className="w-5 h-5" />
                </a>
                <a href="#" className="header-mobile-social-link">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="#" className="header-mobile-shop">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Shop</span>
                </a>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
} 