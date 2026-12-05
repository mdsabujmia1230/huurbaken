import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huurbaken — Verhuurde woning verkopen, direct en zonder gedoe",
  description:
    "Huurbaken koopt verhuurde woningen en gebouwen direct van eigenaren. Eerlijke indicatie binnen 48 uur, huurders blijven veilig wonen, geen makelaarskosten.",
  keywords: [
    "verhuurde woning verkopen",
    "sell rented property",
    "direct buyer",
    "Huurbaken",
  ],
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Huurbaken — Verhuurd verkopen, zonder gedoe",
    description:
      "Direct verkopen aan Huurbaken. Binnen 48 uur een eerlijke indicatie, huurders blijven wonen.",
    type: "website",
    locale: "nl_NL",
    alternateLocale: ["en_GB"],
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Huurbaken — Verhuurd verkopen, zonder gedoe",
    description:
      "Direct verkopen aan Huurbaken. Binnen 48 uur een eerlijke indicatie, huurders blijven wonen.",
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1B3A2F",
};

const schema = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: "Huurbaken",
  description:
    "Direct buyer of rented homes and buildings from owners. Tenants stay, fair indication within 48 hours.",
  areaServed: ["NL", "DE"],
  email: "hello@huurbaken.example",
  telephone: "+31-10-123-4567",
  slogan: "Verhuurd verkopen, zonder gedoe.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500;1,9..144,600&family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
