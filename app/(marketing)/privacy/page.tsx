import Link from "next/link";
import type { Metadata } from "next";
import { platformOrigin } from "@/lib/seo/platform";
import { LegalDocument } from "@/components/legal/legal-doc";
import { platformPrivacy } from "@/lib/legal/platform";

export const metadata: Metadata = {
  title: "מדיניות פרטיות | איקומרס.ישראל",
  alternates: { canonical: "/privacy" },
};

const ROOT = platformOrigin();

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
        <LegalDocument doc={platformPrivacy(ROOT)} />
      </main>
    </div>
  );
}
