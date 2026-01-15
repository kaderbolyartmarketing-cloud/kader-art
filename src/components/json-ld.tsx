interface JsonLdProps {
  data: object;
}

export default function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export const artistStructuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Kader Boly Art",
  "jobTitle": "Contemporary Artist",
  "description": "Contemporary artist and painter known for vibrant paintings, sculptures, and artistic collections.",
  "url": "https://huntslonem.com",
  "sameAs": [
    "https://www.instagram.com/KaderBoly",
    "https://www.facebook.com/kaderbolyartist"
  ],
  "knowsAbout": [
    "Contemporary Art",
    "Painting",
    "Sculpture",
    "Mixed Media",
    "Art Exhibitions"
  ],
  "worksFor": {
    "@type": "Organization",
    "name": "Kader Boly Art Studio"
  }
};

export const websiteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Kader Boly Art - Contemporary Artist",
  "url": "https://huntslonem.com",
  "description": "Official website of contemporary artist Kader Boly Art featuring paintings, sculptures, exhibitions, and available artwork.",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://huntslonem.com/search?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}; 