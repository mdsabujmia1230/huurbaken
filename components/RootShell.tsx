import "@/app/globals.css";
import { Inter } from "next/font/google";
import type { Lang } from "@/lib/i18n";

/**
 * Shared <html> shell for the multiple root layouts:
 * app/(home)/layout.tsx (redirect page, lang=nl) and
 * app/[lang]/layout.tsx (lang from the route, so SSR html lang is correct).
 * One font family only: Inter, self-hosted by next/font.
 */
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

export default function RootShell({
  lang,
  children,
}: {
  lang: Lang;
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
