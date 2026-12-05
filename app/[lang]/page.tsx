import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomePage from "@/components/HomePage";
import { jsonLd, pageMetadata } from "@/lib/site";
import type { Lang } from "@/lib/i18n";

function asLang(value: string): Lang | null {
  return value === "nl" || value === "en" ? value : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const l = asLang(lang);
  return l ? pageMetadata(l) : {};
}

export default async function Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const l = asLang(lang);
  if (!l) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(l)) }}
      />
      <HomePage lang={l} />
    </>
  );
}
