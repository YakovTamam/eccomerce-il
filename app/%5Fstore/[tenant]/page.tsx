import { Suspense } from "react";
import type { Metadata } from "next";
import { BlockRenderer } from "@/components/storefront/blocks/render";
import {
  getNav,
  getPublishedPageCached,
  getStorefrontStore,
} from "@/lib/storefront/data";
import { JsonLd } from "@/components/seo/json-ld";
import {
  homeDescription,
  homeTitle,
  storeWebsiteJsonLd,
} from "@/lib/seo/store";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { resolveStore } from "./layout";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  if (!store) return {};
  const page = await getPublishedPageCached(store.id, "home");
  const description =
    page?.seo.description ||
    homeDescription(
      store.name,
      (await getNav(store.id)).map((c) => c.name),
    );
  const title = homeTitle(store.name, page?.seo.title);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/" },
  };
}

async function Home({ params }: P) {
  const store = await resolveStore(params);
  const page = await getPublishedPageCached(store.id, "home");
  return (
    <>
      <JsonLd
        data={storeWebsiteJsonLd({
          name: store.name,
          base: storeBaseUrl(store),
        })}
      />
      <h1 className="sr-only">{store.name}</h1>
      {page ? (
        <BlockRenderer storeId={store.id} blocks={page.blocks} />
      ) : (
        <BlockRenderer
          storeId={store.id}
          blocks={[
            {
              id: "default",
              type: "product_grid",
              heading: "המוצרים שלנו",
              source: { by: "all" },
              limit: 12,
            },
          ]}
        />
      )}
    </>
  );
}

export default function StoreHomePage({ params }: P) {
  return (
    <Suspense fallback={<p>טוען...</p>}>
      <Home params={params} />
    </Suspense>
  );
}
