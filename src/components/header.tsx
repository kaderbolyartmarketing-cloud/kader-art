'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, ShoppingBag, Instagram, Facebook } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../lib/contexts/CartContext';
import ShoppingCart from './shopping-cart';
import HeaderSearch from './header-search';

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
  const { cart, isOpen: isCartOpen, setIsOpen: setIsCartOpen } = useCart();

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const toggleCart = () => setIsCartOpen(!isCartOpen);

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

          {/* Right actions: search + desktop social/cart + mobile menu */}
          <div className="header-actions-right">
            <HeaderSearch onNavigate={() => setIsMenuOpen(false)} />

            <div className="header-desktop-actions">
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

              <button
                onClick={toggleCart}
                className="header-shop-link"
                aria-label="Shopping Cart"
              >
                <div className="relative">
                  <ShoppingBag className="w-5 h-5" />
                  {cart.itemCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="cart-badge"
                    >
                      {cart.itemCount}
                    </motion.span>
                  )}
                </div>
              </button>
            </div>

            <button
              onClick={toggleMenu}
              className="header-mobile-button"
              aria-label="Toggle menu"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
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
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      toggleCart();
                    }}
                    className="header-mobile-shop"
                  >
                    <div className="relative">
                      <ShoppingBag className="w-4 h-4" />
                      {cart.itemCount > 0 && (
                        <span className="cart-badge-mobile">
                          {cart.itemCount}
                        </span>
                      )}
                    </div>
                    <span>Cart</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      
      {/* Shopping Cart */}
      <ShoppingCart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </header>
  );
} 