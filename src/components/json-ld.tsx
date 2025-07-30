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
  "name": "Hunt Slonem",
  "jobTitle": "Contemporary Artist",
  "description": "Contemporary artist and painter known for vibrant paintings, sculptures, and artistic collections.",
  "url": "https://huntslonem.com",
  "sameAs": [
    "https://www.instagram.com/huntslonem",
    "https://www.facebook.com/huntslonem",
    "https://en.wikipedia.org/wiki/Hunt_Slonem"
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
    "name": "Hunt Slonem Studio"
  }
};

export const websiteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Hunt Slonem - Contemporary Artist",
  "url": "https://huntslonem.com",
  "description": "Official website of contemporary artist Hunt Slonem featuring paintings, sculptures, exhibitions, and available artwork.",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://huntslonem.com/search?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}; 