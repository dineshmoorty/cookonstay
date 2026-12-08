import { BUSINESS } from "@/constants/business";
import { SITE_URL } from "@/lib/site";

export default function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/#restaurant`,
    name: BUSINESS.name,
    legalName: BUSINESS.legalName,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon.png`,
    image: `${SITE_URL}/images/og-image.webp`,
    description:
      "CookOnStay serves South Indian food and provides catering, mini tiffin and bulk idly orders in Madurai, Tamil Nadu.",
    servesCuisine: ["South Indian", "Indian", "Vegetarian"],
    telephone: BUSINESS.phone,
    email: BUSINESS.email,
    hasMap: BUSINESS.mapUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: "106A, Panthadi 9th Street, Thavittusandhai",
      addressLocality: "Madurai",
      addressRegion: "Tamil Nadu",
      postalCode: "625001",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 9.9117536,
      longitude: 78.1224211,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "https://schema.org/Monday",
          "https://schema.org/Tuesday",
          "https://schema.org/Wednesday",
          "https://schema.org/Thursday",
          "https://schema.org/Friday",
          "https://schema.org/Saturday",
        ],
        opens: "19:00",
        closes: "22:00",
      },
    ],
    sameAs: [BUSINESS.instagram, BUSINESS.facebook, BUSINESS.linkedin],
    hasMenu: `${SITE_URL}/menu`,
    areaServed: {
      "@type": "City",
      name: "Madurai",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
