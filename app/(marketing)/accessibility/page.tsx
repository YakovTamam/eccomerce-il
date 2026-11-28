import Link from "next/link";
import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-doc";
import { platformAccessibility } from "@/lib/legal/platform";

export const metadata: Metadata = {
  title: "הצהרת נגישות | איקומרס.ישראל",
  alternates: { canonical: "/accessibility" },
};

const ROOT = `https://${process.env.ROOT_DOMAIN ?? "xn--4dbklvp7aj.xn--4dbrk0ce"}`;

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <main
        id="main"
        className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:py-12"
      >
        <Link href="/" className="underline">
          חזרה לדף הבית
        </Link>
        <LegalDocument doc={platformAccessibility(ROOT)} />
      </main>
    </div>
  );
}
