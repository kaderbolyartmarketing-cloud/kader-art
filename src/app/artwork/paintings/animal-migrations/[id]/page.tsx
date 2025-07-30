'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Header from '../../../../../components/header';
import { Instagram, Facebook, ShoppingBag, Heart, Share2 } from 'lucide-react';

// Sample product data - in a real app, this would come from an API
const product = {
  id: 1,
  name: 'Migration Patterns I',
  price: '$2,400',
  mainImage: '/images/paintings/animal-migrations-1.jpg',
  images: [
    '/images/paintings/animal-migrations-1.jpg',
    '/images/paintings/animal-migrations-1-detail-1.jpg',
    '/images/paintings/animal-migrations-1-detail-2.jpg',
    '/images/paintings/animal-migrations-1-detail-3.jpg',
  ],
  dimensions: '36" x 48"',
  medium: 'Oil on Canvas',
  year: '2024',
  description: 'A dynamic composition capturing the movement of wildlife across changing landscapes. This piece explores the natural rhythms of animal migration, with bold brushstrokes and vibrant color transitions that evoke the energy and flow of wildlife movement.',
  longDescription: 'Migration Patterns I is a contemporary exploration of wildlife movement and natural rhythms. The composition features dynamic brushwork that captures the essence of animal migration, with flowing forms and color transitions that suggest movement across changing landscapes. The piece employs a sophisticated color palette that shifts from warm earth tones to cool blues, creating a sense of journey and transformation.',
  attributes: {
    frameType: 'Floating Frame',
    frameSize: '2" depth',
    frameColor: 'Natural Wood',
    canvasType: 'Gallery Wrapped',
    hangingHardware: 'Included',
    certificateOfAuthenticity: 'Included',
    condition: 'Excellent',
    provenance: 'Direct from Artist Studio'
  },
  availability: 'Available',
  shipping: 'Free shipping within continental US',
  returnPolicy: '30-day return policy'
};

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Main Content */}
      <main className="pt-20 pb-16">
        <div className="container mx-auto px-4">
          {/* Breadcrumb */}
          <div className="mb-8">
            <nav className="text-sm text-gray-600">
              <a href="/artwork" className="hover:text-gray-900 transition-colors">Artwork</a>
              <span className="mx-2">/</span>
              <a href="/artwork/paintings" className="hover:text-gray-900 transition-colors">Original Paintings</a>
              <span className="mx-2">/</span>
              <a href="/artwork/paintings/animal-migrations" className="hover:text-gray-900 transition-colors">Animal Migrations</a>
              <span className="mx-2">/</span>
              <span className="text-gray-900">{product.name}</span>
            </nav>
          </div>

          {/* Product Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-7xl mx-auto">
            {/* Image Gallery */}
            <div className="space-y-6">
              {/* Main Image */}
              <div className="aspect-[4/5] overflow-hidden bg-gray-100">
                <motion.img
                  key={selectedImage}
                  src={product.images[selectedImage]}
                  alt={`${product.name} - View ${selectedImage + 1}`}
                  className="w-full h-full object-cover"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              {/* Thumbnail Images */}
              <div className="grid grid-cols-4 gap-4">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`aspect-square overflow-hidden bg-gray-100 border-2 transition-all duration-200 ${
                      selectedImage === index 
                        ? 'border-gray-900' 
                        : 'border-transparent hover:border-gray-300'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Product Info */}
            <div className="space-y-8">
              {/* Title and Price */}
              <div>
                <h1 className="text-3xl md:text-4xl font-light text-gray-900 mb-4 tracking-wide">
                  {product.name}
                </h1>
                <p className="text-2xl font-semibold text-gray-900 mb-4">
                  {product.price}
                </p>
                <p className="text-gray-600 text-lg">
                  {product.dimensions} • {product.medium} • {product.year}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <button className="flex-1 bg-gray-900 text-white py-4 px-8 hover:bg-gray-800 transition-colors duration-300 tracking-wider text-sm uppercase">
                  Inquire About Purchase
                </button>
                <button 
                  onClick={() => setIsWishlisted(!isWishlisted)}
                  className={`px-6 py-4 border-2 transition-colors duration-300 ${
                    isWishlisted 
                      ? 'border-red-500 text-red-500' 
                      : 'border-gray-300 text-gray-600 hover:border-gray-900 hover:text-gray-900'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
                <button className="px-6 py-4 border-2 border-gray-300 text-gray-600 hover:border-gray-900 hover:text-gray-900 transition-colors duration-300">
                  <Share2 className="w-5 h-5" />
                </button>
              </div>

              {/* Availability and Shipping */}
              <div className="space-y-3">
                <p className="text-green-600 font-medium">{product.availability}</p>
                <p className="text-gray-600">{product.shipping}</p>
                <p className="text-gray-600">{product.returnPolicy}</p>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Description</h3>
                <p className="text-gray-600 leading-relaxed mb-4">
                  {product.description}
                </p>
                <p className="text-gray-600 leading-relaxed">
                  {product.longDescription}
                </p>
              </div>

              {/* Product Attributes */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Frame Type</p>
                    <p className="text-gray-900">{product.attributes.frameType}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Frame Size</p>
                    <p className="text-gray-900">{product.attributes.frameSize}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Frame Color</p>
                    <p className="text-gray-900">{product.attributes.frameColor}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Canvas Type</p>
                    <p className="text-gray-900">{product.attributes.canvasType}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Hanging Hardware</p>
                    <p className="text-gray-900">{product.attributes.hangingHardware}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Condition</p>
                    <p className="text-gray-900">{product.attributes.condition}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Certificate of Authenticity</p>
                    <p className="text-gray-900">{product.attributes.certificateOfAuthenticity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Provenance</p>
                    <p className="text-gray-900">{product.attributes.provenance}</p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Questions?</h3>
                <p className="text-gray-600 mb-4">
                  For inquiries about this piece, custom commissions, or shipping information, please contact us.
                </p>
                <a 
                  href="mailto:contact@kaderboly.com" 
                  className="inline-block bg-gray-900 text-white py-3 px-6 hover:bg-gray-800 transition-colors duration-300"
                >
                  Contact Studio
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900">
        {/* Main Footer Content */}
        <section className="py-20 px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-16">
              {/* Company Info */}
              <div className="lg:col-span-1 text-center">
                <div className="mb-8">
                  <h4 className="text-3xl font-light text-white mb-3 tracking-wide">
                    KADER BOLY
                  </h4>
                  <p className="text-gray-300 text-base font-medium">
                    Contemporary Artist
                  </p>
                </div>
                
                <div className="mb-8">
                  <p className="text-gray-300 text-sm mb-3 leading-relaxed">
                    Contact for any inquiries about artwork, commissions, or exhibitions at:
                  </p>
                  <a 
                    href="mailto:contact@kaderboly.com" 
                    className="text-white hover:text-gray-200 transition-colors duration-300 text-sm font-medium border-b border-white/30 hover:border-white/60"
                  >
                    contact@kaderboly.com
                  </a>
                </div>

                {/* Social Links */}
                <div className="flex justify-center space-x-4">
                  <a 
                    href="https://www.instagram.com/KaderBoly" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 hover:scale-110 transition-all duration-300 border border-white/20"
                  >
                    <Instagram className="w-6 h-6" />
                  </a>
                  <a 
                    href="https://www.facebook.com/kaderbolyartist" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 hover:scale-110 transition-all duration-300 border border-white/20"
                  >
                    <Facebook className="w-6 h-6" />
                  </a>
                  <a 
                    href="/shop" 
                    className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 hover:scale-110 transition-all duration-300 border border-white/20"
                  >
                    <ShoppingBag className="w-6 h-6" />
                  </a>
                </div>
              </div>

              {/* Artwork Categories */}
              <div className="lg:col-span-1 text-center">
                <h5 className="text-white font-semibold mb-8 uppercase tracking-wider text-sm border-b border-white/20 pb-3">
                  Artwork Categories
                </h5>
                <div className="space-y-4">
                  <a href="/artwork/paintings" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Original Paintings
                  </a>
                  <a href="/artwork/prints" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Prints
                  </a>
                  <a href="/artwork/textiles" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Textiles
                  </a>
                  <a href="/artwork/pottery" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Pottery
                  </a>
                </div>
              </div>

              {/* Services & Information */}
              <div className="lg:col-span-1 text-center">
                <h5 className="text-white font-semibold mb-8 uppercase tracking-wider text-sm border-b border-white/20 pb-3">
                  Services & Information
                </h5>
                <div className="space-y-4">
                  <a href="/exhibitions" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Current Exhibitions
                  </a>
                  <a href="/studio-tour" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Studio Tour
                  </a>
                  <a href="/artist-biography" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Artist Biography
                  </a>
                  <a href="/press" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Press & Media
                  </a>
                  <a href="/shipping" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Shipping & Handling
                  </a>
                  <a href="/care-instructions" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Artwork Care
                  </a>
                </div>
              </div>

              {/* Resources & Support */}
              <div className="lg:col-span-1 text-center">
                <h5 className="text-white font-semibold mb-8 uppercase tracking-wider text-sm border-b border-white/20 pb-3">
                  Resources & Support
                </h5>
                <div className="space-y-4">
                  <a href="/contact" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Contact & Inquiries
                  </a>
                  <a href="/faq" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Frequently Asked Questions
                  </a>
                  <a href="/privacy-policy" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Privacy Policy
                  </a>
                  <a href="/terms-of-service" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Terms of Service
                  </a>
                  <a href="/accessibility" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Accessibility
                  </a>
                  <a href="/sitemap" className="block text-gray-300 hover:text-white transition-colors duration-300 text-sm py-1 border-b border-transparent hover:border-white/20">
                    Sitemap
                  </a>
                </div>
              </div>
            </div>

            {/* Copyright */}
            <div className="border-t border-gray-700 mt-16 pt-8 text-center">
              <p className="text-gray-400 text-sm tracking-wider">
                © 2024 Kader Boly. All rights reserved. This website is managed by Kader Boly Studio.
              </p>
            </div>
          </div>
        </section>
      </footer>
    </div>
  );
} 