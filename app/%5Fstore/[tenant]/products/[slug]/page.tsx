import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/storefront/add-to-cart";
import { BlockRenderer } from "@/components/storefront/blocks/render";
import { responsiveImg } from "@/lib/storage/variants";
import { MarkdownView } from "@/components/storefront/markdown-view";
import { TrackOnMount } from "@/components/storefront/marketing";
import { ProductCard } from "@/components/storefront/product-card";
import { JsonLd } from "@/components/seo/json-ld";
import {
  breadcrumbsJsonLd,
  productDescription,
  productJsonLd,
} from "@/lib/seo/store";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { formatPrice } from "@/lib/catalog/money";
import {
  getLegalFacts,
  getProductBySlug,
  getProductCards,
  getStorefrontStore,
} from "@/lib/storefront/data";
import { resolveStore } from "../../layout";

type P = { params: Promise<{ tenant: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant, slug } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  const p = store && (await getProductBySlug(store.id, slug));
  if (!p) return { robots: { index: false } };
  const description = productDescription(
    { ...p, category: p.category?.name ?? null },
    store.name,
  );
  return {
    title: p.title,
    description,
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      title: p.title,
      description,
      url: `/products/${slug}`,
      images: p.images[0]
        ? [{ url: p.images[0].url, alt: p.images[0].alt }]
        : undefined,
    },
  };
}

async function Product({ params }: P) {
  const store = await resolveStore(params);
  const { slug } = await params;
  const p = await getProductBySlug(store.id, slug);
  if (!p) notFound();
  const prices = p.variants.map((v) => v.priceAgorot);
  const min = Math.min(...prices);
  const [facts, siblings] = await Promise.all([
    getLegalFacts(store.id),
    getProductCards(
      store.id,
      p.category
        ? { by: "category", categoryId: p.category.id }
        : { by: "all" },
      5,
    ),
  ]);
  const base = storeBaseUrl(store);
  const jsonLd = [
    productJsonLd(
      p,
      { name: store.name, base },
      productDescription(
        { ...p, category: p.category?.name ?? null },
        store.name,
      ),
      facts.shipping,
    ),
    breadcrumbsJsonLd(base, [
      { name: store.name, path: "/" },
      ...(p.category
        ? [{ name: p.category.name, path: `/category/${p.category.slug}` }]
        : []),
      { name: p.title, path: `/products/${p.slug}` },
    ]),
  ];
  const related = siblings.filter((c) => c.id !== p.id).slice(0, 4);
  const sh = facts.shipping;
  const shippingLines = [
    sh.deliveryEnabled &&
      `משלוח עד הבית: ${sh.flatRateAgorot ? formatPrice(sh.flatRateAgorot) : "חינם"}${sh.freeOverAgorot ? `, חינם בהזמנה מעל ${formatPrice(sh.freeOverAgorot)}` : ""}.`,
    sh.pickupEnabled &&
      `איסוף עצמי ללא עלות${sh.pickupAddress ? `: ${sh.pickupAddress}` : ""}.`,
  ].filter(Boolean) as string[];
  const detail = "border-b border-neutral-900/10 group";
  const summary =
    "flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium tracking-wide [&::-webkit-details-marker]:hidden";
  const plus = (
    <span
      aria-hidden="true"
      className="text-lg leading-none transition-transform group-open:rotate-45"
    >
      +
    </span>
  );
  return (
    <>
      <TrackOnMount
        event={{
          name: "ViewContent",
          id: p.id,
          value: min / 100,
          title: p.title,
        }}
      />
      <article className="grid gap-8 md:grid-cols-12 md:gap-12 lg:gap-16">
        <JsonLd data={jsonLd} />
        <div className="-mx-4 md:col-span-7 md:mx-0">
          {p.images.length === 0 ? (
            <div
              className="aspect-[4/5] bg-[var(--surface)] md:rounded-[var(--radius)]"
              aria-hidden="true"
            />
          ) : (
            <ul
              // Phones: swipe sideways (scroll-snap, no JS). Desktop: photos stacked beside sticky details.
              aria-label={`תמונות של ${p.title}`}
              tabIndex={p.images.length > 1 ? 0 : undefined}
              className="flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:flex-col md:gap-4 md:overflow-visible md:px-0"
            >
              {p.images.map((im, i) => (
                <li
                  key={im.url}
                  className={`shrink-0 snap-center ${p.images.length > 1 ? "w-[86%]" : "w-full"} md:w-full`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    {...responsiveImg(im.url, "(min-width: 768px) 58vw, 86vw")}
                    alt={im.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : undefined}
                    decoding="async"
                    className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-6 md:sticky md:top-24 md:col-span-5 md:self-start md:pt-6">
          {p.category && (
            <nav aria-label="פירורי לחם" className="eyebrow text-neutral-600">
              <ol className="flex gap-2">
                <li>
                  <Link href="/" className="link-draw">
                    בית
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <a
                    href={`/category/${p.category.slug}`}
                    className="link-draw"
                  >
                    {p.category.name}
                  </a>
                </li>
              </ol>
            </nav>
          )}
          <h1 className="store-heading text-4xl leading-[1.05] text-balance md:text-5xl">
            {p.title}
          </h1>
          <AddToCart
            unit={p.unit}
            variants={p.variants.map((v) => ({
              id: v.id,
              title: v.title,
              priceAgorot: v.priceAgorot,
              compareAtAgorot: v.compareAtAgorot,
              inStock: v.inStock,
            }))}
          />
          {sh.deliveryEnabled && sh.freeOverAgorot ? (
            <p className="-mt-2 flex items-center gap-2 text-sm text-neutral-700">
              <svg
                viewBox="0 0 24 24"
                className="size-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
              </svg>
              משלוח חינם בהזמנה מעל {formatPrice(sh.freeOverAgorot)}
            </p>
          ) : null}
          <div className="border-t border-neutral-900/10">
            {p.descriptionMd && (
              <details className={detail} open>
                <summary className={summary}>
                  פרטי המוצר
                  {plus}
                </summary>
                <div className="pb-5 leading-relaxed text-neutral-700">
                  <MarkdownView source={p.descriptionMd} />
                </div>
              </details>
            )}
            {shippingLines.length > 0 && (
              <details className={detail}>
                <summary className={summary}>
                  משלוח ואיסוף
                  {plus}
                </summary>
                <div className="flex flex-col gap-2 pb-5 leading-relaxed text-neutral-700">
                  {shippingLines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
              </details>
            )}
            <details className={detail}>
              <summary className={summary}>
                החזרות והחלפות
                {plus}
              </summary>
              <p className="pb-5 leading-relaxed text-neutral-700">
                אפשר לבטל עסקה ולהחזיר לפי חוק הגנת הצרכן.{" "}
                <a href="/returns" className="underline underline-offset-4">
                  כל הפרטים במדיניות ההחזרות
                </a>
              </p>
            </details>
          </div>
          <p className="text-sm text-neutral-600">המחירים כוללים מע״מ.</p>
        </div>
      </article>
      {p.pageBlocks.length > 0 && (
        <div className="mt-16">
          <BlockRenderer storeId={store.id} blocks={p.pageBlocks} />
        </div>
      )}
      {related.length > 0 && (
        <section
          aria-labelledby="related-h"
          data-reveal=""
          className="mt-20 flex flex-col gap-8 md:mt-28"
        >
          <h2
            id="related-h"
            className="store-heading text-center text-3xl md:text-4xl"
          >
            {p.category ? `עוד ${p.category.name}` : "עוד מהחנות"}
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {related.map((c) => (
              <ProductCard key={c.id} p={c} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function Page({ params }: P) {
  return (
    <Suspense fallback={<p>טוען...</p>}>
      <Product params={params} />
    </Suspense>
  );
}
