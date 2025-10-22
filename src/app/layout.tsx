import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import JsonLd, { artistStructuredData, websiteStructuredData } from '../components/json-ld';
import { CartProvider } from '../lib/contexts/CartContext';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
