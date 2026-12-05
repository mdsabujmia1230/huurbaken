import type { Viewport } from "next";
import RootShell from "@/components/RootShell";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1B3A2F",
};

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RootShell lang="nl">{children}</RootShell>;
}
