import type { Viewport } from "next";
import RootShell from "@/components/RootShell";
import type { Lang } from "@/lib/i18n";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1B3A2F",
};

export function generateStaticParams() {
  return [{ lang: "nl" }, { lang: "en" }];
}

export const dynamicParams = false;

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  return <RootShell lang={(lang === "en" ? "en" : "nl") as Lang}>{children}</RootShell>;
}
