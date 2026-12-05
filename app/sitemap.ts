import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = {
    nl: `${SITE_URL}/nl`,
    en: `${SITE_URL}/en`,
    "x-default": `${SITE_URL}/nl`,
  };
  return (["nl", "en"] as const).map((lang) => ({
    url: `${SITE_URL}/${lang}`,
    changeFrequency: "monthly" as const,
    priority: lang === "nl" ? 1 : 0.9,
    alternates: { languages },
  }));
}
