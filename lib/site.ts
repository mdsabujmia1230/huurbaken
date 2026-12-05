import type { Metadata } from "next";
import { dict, type Lang } from "@/lib/i18n";

/**
 * Single source for the public base URL. Override with
 * NEXT_PUBLIC_SITE_URL when a custom domain/subdomain is connected;
 * canonical, hreflang, Open Graph, sitemap and robots all follow it.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://huurbaken-one.vercel.app"
).replace(/\/$/, "");

export const LANGS: Lang[] = ["nl", "en"];

const META: Record<
  Lang,
  { title: string; description: string; locale: string }
> = {
  nl: {
    title: "Verhuurde woning verkopen? Direct bod zonder makelaar | Huurbaken",
    description:
      "Verkoop uw verhuurde woning direct aan Huurbaken. Huurder kan blijven, geen makelaarskosten en binnen één werkdag een vrijblijvende indicatie.",
    locale: "nl_NL",
  },
  en: {
    title: "Sell Your Rented Property Directly | Huurbaken",
    description:
      "Sell your rented home or building directly to Huurbaken. Tenants can stay, no agent fees, and receive a non-binding indication within one working day.",
    locale: "en_GB",
  },
};

const OG_IMAGE =
  "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1200&q=80";

export function pageMetadata(lang: Lang): Metadata {
  const m = META[lang];
  const url = `${SITE_URL}/${lang}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: m.title,
    description: m.description,
    keywords:
      lang === "nl"
        ? [
            "verhuurde woning verkopen",
            "verhuurd pand verkopen",
            "directe koper",
            "zonder makelaar",
            "Huurbaken",
          ]
        : [
            "sell rented property",
            "direct property buyer",
            "no estate agent",
            "tenants stay",
            "Huurbaken",
          ],
    alternates: {
      canonical: url,
      languages: {
        nl: `${SITE_URL}/nl`,
        en: `${SITE_URL}/en`,
        "x-default": `${SITE_URL}/nl`,
      },
    },
    icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
    openGraph: {
      title: m.title,
      description: m.description,
      url,
      siteName: "Huurbaken",
      type: "website",
      locale: m.locale,
      alternateLocale: [lang === "nl" ? "en_GB" : "nl_NL"],
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Huurbaken" }],
    },
    twitter: {
      card: "summary_large_image",
      title: m.title,
      description: m.description,
      images: [OG_IMAGE],
    },
    robots: { index: true, follow: true },
  };
}

/** Organization + Service + FAQPage JSON-LD. No ratings/reviews (fictional). */
export function jsonLd(lang: Lang) {
  const t = (k: string) => dict[lang][k] ?? k;
  const faqs = [1, 2, 3, 4, 5, 6].map((i) => ({
    "@type": "Question",
    name: t(`faq${i}q`),
    acceptedAnswer: { "@type": "Answer", text: t(`faq${i}a`) },
  }));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Huurbaken",
        url: `${SITE_URL}/${lang}`,
        logo: `${SITE_URL}/logo.svg`,
        email: "hello@huurbaken.example",
        telephone: "+31-10-123-4567",
        areaServed: ["NL", "DE"],
        knowsLanguage: ["nl", "en"],
      },
      {
        "@type": "Service",
        "@id": `${SITE_URL}/${lang}#service`,
        name:
          lang === "nl"
            ? "Directe aankoop van verhuurde woningen en gebouwen"
            : "Direct purchase of rented homes and buildings",
        serviceType:
          lang === "nl"
            ? "Aankoop van verhuurd vastgoed"
            : "Purchase of rented residential property",
        provider: { "@id": `${SITE_URL}/#organization` },
        areaServed: ["NL", "DE"],
        audience: {
          "@type": "Audience",
          audienceType:
            lang === "nl" ? "Eigenaren van verhuurd vastgoed" : "Owners of rented property",
        },
        url: `${SITE_URL}/${lang}`,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/${lang}#faq`,
        inLanguage: lang,
        mainEntity: faqs,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Huurbaken",
        url: SITE_URL,
        inLanguage: lang,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}
