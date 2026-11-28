import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/legal-doc";
import { getLegalFacts, getStorefrontStore } from "@/lib/storefront/data";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { LEGAL_BUILDERS, LEGAL_PAGES, type LegalPage } from "./templates";

type P = { params: Promise<{ tenant: string }> };

/** Shared implementation of /accessibility, /privacy and /returns on every store. */
export function legalPage(page: LegalPage) {
  async function Doc({ params }: P) {
    const { tenant } = await params;
    const store = await getStorefrontStore(decodeURIComponent(tenant));
    if (!store) notFound();
    const facts = await getLegalFacts(store.id);
    const doc = LEGAL_BUILDERS[page]({
      storeName: store.name,
      storeUrl: storeBaseUrl(store),
      legal: facts.legal,
      hasPixels: !!(store.marketing.metaPixelId || store.marketing.googleTagId),
      chatChannels: facts.chatChannels,
      deliveryEnabled: facts.deliveryEnabled,
    });
    return <LegalDocument doc={doc} />;
  }
  return {
    metadata: {
      title: LEGAL_PAGES[page],
      alternates: { canonical: `/${page}` },
    } satisfies Metadata,
    Page: function LegalRoute({ params }: P) {
      return (
        <Suspense fallback={<p>טוען...</p>}>
          <Doc params={params} />
        </Suspense>
      );
    },
  };
}
