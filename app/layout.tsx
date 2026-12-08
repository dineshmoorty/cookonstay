import type { Metadata } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "South Indian Food & Catering in Madurai | CookOnStay",
    template: "%s | CookOnStay",
  },

  description:
    "Discover South Indian food in Madurai with CookOnStay. Explore everyday idly, pongal and rice varieties, catering packages, bulk idly orders and mini tiffin for functions.",

  applicationName: "CookOnStay",

  keywords: [
    "CookOnStay",
    "South Indian food in Madurai",
    "catering services in Madurai",
    "bulk idly order Madurai",
    "mini tiffin catering Madurai",
    "small function catering Madurai",
    "bulk food orders Madurai",
  ],

  authors: [{ name: "CookOnStay" }],
  creator: "CookOnStay",
  publisher: "CookOnStay",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "CookOnStay",
    title: "South Indian Food & Catering in Madurai | CookOnStay",
    description:
      "South Indian everyday food, bulk idly orders and mini tiffin catering for functions in Madurai.",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 630,
        alt: "CookOnStay - Food & Catering",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "South Indian Food & Catering in Madurai | CookOnStay",
    description:
      "South Indian everyday food, bulk idly orders and mini tiffin catering for functions in Madurai.",
    images: ["/images/og-image.webp"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: "/icons/icon.png",
    apple: "/icons/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        {process.env.VERCEL === "1" ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
