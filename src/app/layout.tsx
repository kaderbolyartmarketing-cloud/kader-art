import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import JsonLd, { artistStructuredData, websiteStructuredData } from '../components/json-ld';
import { CartProvider } from '../lib/contexts/CartContext';
import CookieConsent from '../components/cookie-consent';
import TrackingProvider from '../components/tracking-provider';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kader Boly | Contemporary Artist & Painter",
  description: "Discover the vibrant contemporary artwork of Kader Boly, featuring his iconic paintings, sculptures, and artistic collections. Explore available works and exhibitions.",
  keywords: "Kader Boly, contemporary art, paintings, artist, artwork, sculptures, exhibitions, art collection",
  authors: [{ name: "Kader Boly" }],
  openGraph: {
    title: "Kader Boly | Contemporary Artist & Painter",
    description: "Discover the vibrant contemporary artwork of Kader Boly, featuring his iconic paintings, sculptures, and artistic collections.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kader Boly | Contemporary Artist & Painter",
    description: "Discover the vibrant contemporary artwork of Kader Boly, featuring his iconic paintings, sculptures, and artistic collections.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <JsonLd data={artistStructuredData} />
        <JsonLd data={websiteStructuredData} />
      </head>
      <body
        className={`${inter.variable} antialiased`}
      >
        <TrackingProvider />
        <CartProvider>
          {children}
          <CookieConsent />
        </CartProvider>
        <script src="/analytics.js" defer></script>
      </body>
    </html>
  );
}
