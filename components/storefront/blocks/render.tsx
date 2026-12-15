import { MarkdownView } from "@/components/storefront/markdown-view";
import { Countdown } from "@/components/storefront/countdown";
import { ProductCard } from "@/components/storefront/product-card";
import { HeroCarousel } from "@/components/storefront/hero-carousel";
import { ProductTabs } from "@/components/storefront/product-tabs";
import { FeatureIcon } from "@/components/storefront/feature-icon";
import { formatPrice } from "@/lib/catalog/money";
import type { Block } from "@/lib/blocks/schemas";
import { getProductCards } from "@/lib/storefront/data";
import { responsiveImg } from "@/lib/storage/variants";

const btn =
  "inline-block rounded-[var(--radius)] bg-[var(--brand)] px-5 py-3 font-semibold text-[var(--on-brand)] no-underline";

/**
 * Plain <img> with a responsive srcset for our processed uploads (lib/storage/process).
 * `sizes` describes the rendered width so phones download the small variant. alt is enforced by the schemas.
 */
function Img({
  alt,
  src,
  sizes = "(min-width: 1200px) 1152px, 100vw",
  ...rest
}: Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  alt: string;
  src: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} decoding="async" {...responsiveImg(src, sizes)} {...rest} />
  );
}

async function ProductGrid({
  storeId,
  block,
}: {
  storeId: string;
  block: Extract<Block, { type: "product_grid" }>;
}) {
  const cards = await getProductCards(storeId, block.source, block.limit);
  if (!cards.length) return null;
  return (
    <section
      className="flex flex-col gap-4"
      aria-label={block.heading || "מוצרים"}
    >
      {block.heading && <h2 className="text-2xl font-bold">{block.heading}</h2>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <ProductCard key={c.id} p={c} />
        ))}
      </ul>
    </section>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="store-heading text-center text-3xl md:text-4xl">
      {children}
    </h2>
  );
}

async function ProductTabsView({
  storeId,
  block,
}: {
  storeId: string;
  block: Extract<Block, { type: "product_tabs" }>;
}) {
  const lists = await Promise.all(
    block.tabs.map((t) =>
      getProductCards(
        storeId,
        t.categoryId
          ? { by: "category", categoryId: t.categoryId }
          : { by: "all" },
        block.limit,
      ),
    ),
  );
  // Tabs with no products are dropped rather than shown empty.
  const tabs = block.tabs
    .map((t, j) => ({ label: t.label, cards: lists[j] }))
    .filter((t) => t.cards.length);
  if (!tabs.length) return null;
  return (
    <section
      aria-label={block.heading || "מוצרים"}
      className="flex flex-col gap-6"
    >
      {block.heading && <SectionHeading>{block.heading}</SectionHeading>}
      <ProductTabs
        heading={block.heading}
        labels={tabs.map((t) => t.label)}
        panels={tabs.map((t, j) => (
          <ul
            key={j}
            className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4"
          >
            {t.cards.map((c) => (
              <ProductCard key={c.id} p={c} />
            ))}
          </ul>
        ))}
      />
    </section>
  );
}

async function Featured({
  storeId,
  block,
}: {
  storeId: string;
  block: Extract<Block, { type: "featured_product" }>;
}) {
  const [c] = await getProductCards(
    storeId,
    { by: "products", productIds: [block.productId] },
    1,
  );
  if (!c) return null;
  return (
    <section
      className="flex flex-col items-center gap-4 rounded-[var(--radius)] bg-[var(--surface)] p-6 text-[var(--on-surface)] md:flex-row"
      aria-label="מוצר מומלץ"
    >
      {c.image && (
        <Img
          src={c.image.url}
          alt={c.image.alt}
          loading="lazy"
          sizes="320px"
          className="aspect-square w-full max-w-xs rounded-[var(--radius)] object-cover"
        />
      )}
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">{c.title}</h2>
        <p className="text-xl font-bold">{formatPrice(c.priceAgorot)}</p>
        <a href={`/products/${c.slug}`} className={btn}>
          לפרטי המוצר
        </a>
      </div>
    </section>
  );
}

export function BlockView({
  storeId,
  block,
  first,
}: {
  storeId: string;
  block: Block;
  first: boolean;
}) {
  switch (block.type) {
    case "hero_carousel":
      return (
        <div className={`full-bleed ${first ? "-mt-4 md:-mt-8" : ""}`}>
          <HeroCarousel
            label={block.slides[0].heading || "תמונות ראשיות"}
            interval={block.interval}
            slides={block.slides.map((s, j) => ({
              heading: s.heading,
              subheading: s.subheading,
              cta: s.cta,
              image: (
                <Img
                  src={s.image.url}
                  alt={s.image.alt}
                  sizes="100vw"
                  loading={first && j === 0 ? "eager" : "lazy"}
                  fetchPriority={first && j === 0 ? "high" : undefined}
                />
              ),
            }))}
          />
        </div>
      );
    case "product_tabs":
      return <ProductTabsView storeId={storeId} block={block} />;
    case "category_tiles":
      return (
        <section
          aria-label={block.heading || "קטגוריות"}
          className="flex flex-col gap-6"
        >
          {block.heading && <SectionHeading>{block.heading}</SectionHeading>}
          <ul
            className={`grid grid-cols-2 gap-3 md:gap-4 ${block.items.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}
          >
            {block.items.map((it, j) => (
              <li key={j}>
                <a
                  href={it.href}
                  className="group relative block overflow-hidden rounded-[var(--radius)] no-underline"
                >
                  <Img
                    src={it.image.url}
                    alt=""
                    loading="lazy"
                    sizes="(min-width: 768px) 25vw, 50vw"
                    className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
                  />
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-white">
                    <span className="store-heading text-xl md:text-2xl">
                      {it.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:-translate-x-1"
                    >
                      ←
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      );
    case "image_text":
      return (
        <section
          aria-label={block.heading}
          className="grid items-center gap-8 md:grid-cols-2 md:gap-14"
        >
          <Img
            src={block.image.url}
            alt={block.image.alt}
            loading="lazy"
            sizes="(min-width: 768px) 50vw, 100vw"
            className={`aspect-[4/3] w-full rounded-[var(--radius)] object-cover ${block.imageSide === "end" ? "md:order-2" : ""}`}
          />
          <div className="flex flex-col items-start gap-4">
            {block.eyebrow && (
              <p className="text-sm font-medium text-neutral-600">
                {block.eyebrow}
              </p>
            )}
            <h2 className="store-heading text-3xl md:text-4xl">
              {block.heading}
            </h2>
            {block.body
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((para, j) => (
                <p
                  key={j}
                  className="max-w-prose leading-relaxed text-neutral-700"
                >
                  {para}
                </p>
              ))}
            {block.cta && (
              <a
                href={block.cta.href}
                className="mt-2 border-b border-current pb-0.5 text-sm font-medium no-underline"
              >
                {block.cta.label}
              </a>
            )}
          </div>
        </section>
      );
    case "features":
      return (
        <section
          aria-label="למה לקנות אצלנו"
          className="full-bleed bg-[var(--surface)] text-[var(--on-surface)]"
        >
          <ul
            className={`mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 md:py-12 ${block.items.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}
          >
            {block.items.map((it, j) => (
              <li
                key={j}
                className="flex flex-col items-center gap-2 text-center"
              >
                <FeatureIcon name={it.icon} />
                <p className="font-semibold">{it.title}</p>
                {it.text && <p className="text-sm opacity-80">{it.text}</p>}
              </li>
            ))}
          </ul>
        </section>
      );
    case "hero":
      return (
        <section className="relative overflow-hidden rounded-[var(--radius)] bg-[var(--surface)] text-[var(--on-surface)]">
          {block.image && (
            <Img
              src={block.image.url}
              alt={block.image.alt}
              loading={first ? "eager" : "lazy"}
              fetchPriority={first ? "high" : undefined}
              className="aspect-[16/9] w-full object-cover"
            />
          )}
          <div className="flex flex-col items-start gap-3 p-6 md:p-10">
            <h2 className="text-3xl font-bold md:text-5xl">{block.heading}</h2>
            {block.subheading && <p className="text-lg">{block.subheading}</p>}
            {block.cta && (
              <a href={block.cta.href} className={btn}>
                {block.cta.label}
              </a>
            )}
          </div>
        </section>
      );
    case "rich_text":
      return (
        <section>
          <MarkdownView source={block.markdown} />
        </section>
      );
    case "image":
      return (
        <figure className="flex flex-col gap-2">
          <Img
            src={block.url}
            alt={block.alt}
            loading="lazy"
            className="w-full rounded-[var(--radius)]"
          />
          {block.caption && (
            <figcaption className="text-neutral-700">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    case "gallery":
      return (
        <section aria-label="גלריה">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {block.images.map((im, i) => (
              <li key={i}>
                <Img
                  src={im.url}
                  alt={im.alt}
                  loading="lazy"
                  sizes="(min-width: 768px) 33vw, 50vw"
                  className="aspect-square w-full rounded-[var(--radius)] object-cover"
                />
              </li>
            ))}
          </ul>
        </section>
      );
    case "product_grid":
      return <ProductGrid storeId={storeId} block={block} />;
    case "featured_product":
      return <Featured storeId={storeId} block={block} />;
    case "banner":
      return (
        <section
          aria-label="מבצע"
          className="flex flex-wrap items-center justify-center gap-4 rounded-[var(--radius)] bg-[var(--brand)] p-4 text-center text-[var(--on-brand)]"
        >
          <p className="text-lg font-bold">{block.text}</p>
          {block.endsAt && <Countdown endsAt={block.endsAt} />}
          {block.cta && (
            <a
              href={block.cta.href}
              className="rounded-[var(--radius)] bg-[var(--on-brand)] px-4 py-2 font-semibold text-[var(--brand)]"
            >
              {block.cta.label}
            </a>
          )}
        </section>
      );
    case "testimonials":
      return (
        <section aria-label="המלצות" className="flex flex-col gap-4">
          <SectionHeading>מה אומרים עלינו</SectionHeading>
          <ul className="grid gap-4 md:grid-cols-3">
            {block.items.map((t, i) => (
              <li key={i}>
                <figure className="flex h-full flex-col gap-2 rounded-[var(--radius)] bg-[var(--surface)] p-4 text-[var(--on-surface)]">
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption className="font-semibold">
                    — {t.author}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      );
    case "faq":
      return (
        <section
          aria-label="שאלות נפוצות"
          className="mx-auto flex w-full max-w-3xl flex-col gap-6"
        >
          <SectionHeading>שאלות נפוצות</SectionHeading>
          <div className="border-t border-neutral-300">
            {block.items.map((q, i) => (
              <details key={i} className="group border-b border-neutral-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {q.question}
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-neutral-700">
                  {q.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      );
    case "cta_whatsapp": {
      const href = `https://wa.me/${block.phone.replace(/\D/g, "")}${block.message ? `?text=${encodeURIComponent(block.message)}` : ""}`;
      return (
        <section className="flex justify-center">
          <a href={href} className={btn} rel="noopener noreferrer">
            {block.label}
          </a>
        </section>
      );
    }
    case "contact":
      return (
        <section aria-label="יצירת קשר" className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold">{block.heading}</h2>
          <address className="flex flex-col gap-1 not-italic">
            {block.phone && (
              <a
                href={`tel:${block.phone.replace(/[^\d+]/g, "")}`}
                className="underline"
                dir="ltr"
              >
                {block.phone}
              </a>
            )}
            {block.email && (
              <a href={`mailto:${block.email}`} className="underline" dir="ltr">
                {block.email}
              </a>
            )}
            {block.address && <span>{block.address}</span>}
            {block.hours && <span>{block.hours}</span>}
          </address>
        </section>
      );
    case "spacer":
      return (
        <div
          aria-hidden="true"
          className={
            block.size === "sm" ? "h-4" : block.size === "lg" ? "h-24" : "h-10"
          }
        />
      );
  }
}

export function BlockRenderer({
  storeId,
  blocks,
}: {
  storeId: string;
  blocks: Block[];
}) {
  return (
    <div className="flex flex-col gap-14 md:gap-20">
      {blocks.map((b, i) => (
        <BlockView key={b.id} storeId={storeId} block={b} first={i === 0} />
      ))}
    </div>
  );
}
