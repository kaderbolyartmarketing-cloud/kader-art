import Carousel from '../components/carousel';
import Header from '../components/header';
import Footer from '../components/footer';
import { getPageContent } from '../lib/supabase/content';
import HomeClient from './home-client';

// Sample artwork data - in a real application, this would come from a CMS or API
const artworkItems = [
  {
    id: 1,
    src: '/images/slider1.jpg',
    alt: 'Contemporary Abstract Painting',
  },
  {
    id: 2,
    src: '/images/slider2.jpeg',
    alt: 'Modern Art Installation',
  },
  {
    id: 3,
    src: '/images/slider3.jpg',
    alt: 'Contemporary Sculpture',
  },
  {
    id: 4,
    src: '/images/slider4.jpg',
    alt: 'Mixed Media Artwork',
  },
  {
    id: 5,
    src: '/images/slider5.jpeg',
    alt: 'Artist Studio Work',
  },
];

export default async function Home() {
  // Fetch content from database
  const content = await getPageContent('home');

  return (
    <HomeClient 
      content={content}
      artworkItems={artworkItems}
    />
  );
}
