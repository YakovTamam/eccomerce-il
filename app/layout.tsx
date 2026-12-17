import type { Metadata } from "next";
import {
  Assistant,
  Bellefair,
  Frank_Ruhl_Libre,
  Heebo,
  Karantina,
} from "next/font/google";
import "./globals.css";

const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });
const assistant = Assistant({
  variable: "--font-assistant",
  subsets: ["hebrew", "latin"],
});

const frank = Frank_Ruhl_Libre({
  variable: "--font-frank",
  subsets: ["hebrew", "latin"],
  weight: ["400", "500"],
  preload: false, // only stores that choose it render it
});

const karantina = Karantina({
  variable: "--font-karantina",
  subsets: ["hebrew", "latin"],
  weight: ["400", "700"],
  preload: false, // only stores that choose it render it
});

const bellefair = Bellefair({
  variable: "--font-bellefair",
  subsets: ["hebrew", "latin"],
  weight: "400",
  preload: false, // only stores that choose it render it
});

export const metadata: Metadata = {
  title: "איקומרס.ישראל",
  description: "פלטפורמת מסחר אומני-צ'אנל לעסקים ישראליים",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="he"
      dir="rtl"
      suppressHydrationWarning
      className={`${heebo.variable} ${assistant.variable} ${frank.variable} ${karantina.variable} ${bellefair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
