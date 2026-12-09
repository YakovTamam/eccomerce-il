import type { Metadata } from "next";
import { platformOrigin, SITE_NAME } from "@/lib/seo/platform";

export const metadata: Metadata = {
  metadataBase: new URL(platformOrigin()),
  applicationName: SITE_NAME,
  twitter: { card: "summary_large_image" },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
