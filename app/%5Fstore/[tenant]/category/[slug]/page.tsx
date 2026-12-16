import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/storefront/product-card";
import {
  getCategoryBySlug,
  getProductCards,
  getStorefrontStore,
} from "@/lib/storefront/data";
import { resolveStore } from "../../layout";

type P = { params: Promise<{ tenant: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant, slug } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  const cat = store && (await getCategoryBySlug(store.id, slug));
  if (!cat) return { robots: { index: false } };
  return {
    title: cat.name,
    alternates: { canonical: `/category/${slug}` },
    openGraph: { title: cat.name, url: `/category/${slug}` },
  };
}

async function Category({ params }: P) {
  const store = await resolveStore(params);
  const { slug } = await params;
  const cat = await getCategoryBySlug(store.id, slug);
  if (!cat) notFound();
  const cards = await getProductCards(
    store.id,
    { by: "category", categoryId: cat.id },
    48,
  );
  return (
    <section aria-labelledby="cat-h" className="flex flex-col gap-10 md:gap-14">
      <header className="flex flex-col items-center gap-3 border-b border-neutral-900/10 pt-4 pb-10 text-center md:pt-10 md:pb-14">
        <p className="eyebrow text-neutral-600">קטגוריה</p>
        <h1
          id="cat-h"
          className="store-heading text-5xl leading-none md:text-7xl"
        >
          {cat.name}
        </h1>
        {cards.length > 0 && (
          <p className="text-sm text-neutral-600">
            {cards.length === 1 ? "פריט אחד" : `${cards.length} פריטים`}
          </p>
        )}
      </header>
      {cards.length === 0 ? (
        <p className="text-center">אין עדיין מוצרים בקטגוריה זו.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-14 lg:grid-cols-4">
          {cards.map((c) => (
            <ProductCard key={c.id} p={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Page({ params }: P) {
  return (
    <Suspense fallback={<p>טוען...</p>}>
      <Category params={params} />
    </Suspense>
  );
}
