'use client';

export function useHeroVersion() {
  if (typeof window === 'undefined') {
    return 'v1'; // Default for SSR
  }

  const urlParams = new URLSearchParams(window.location.search);
  const version = urlParams.get('v');
  
  return version === 'hero2' ? 'v2' : 'v1';
}

export function getHeroImage(page: 'artist' | 'studio-tour' | 'contact', version: 'v1' | 'v2' = 'v1') {
  if (version === 'v2') {
    return {
      artist: '/images/Artist_page.jpg',
      'studio-tour': '/images/studio-hero-desktop.webp',
      contact: '/images/Contact_Hero.jpg'
    }[page];
  }
  
  // Return original images for v1
  return {
    artist: '/images/profile.webp',
    'studio-tour': '/images/studio-hero-desktop.webp',
    contact: '/images/creative.jpg'
  }[page];
}
