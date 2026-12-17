import { MarkdownView } from "@/components/storefront/markdown-view";
import { Countdown } from "@/components/storefront/countdown";
import { OrderDeadline } from "@/components/storefront/order-deadline";
import { DropCountdown } from "@/components/storefront/drop-countdown";
import { Marquee } from "@/components/storefront/marquee";
import { StoreHours } from "@/components/storefront/store-hours";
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

const paragraphs = (body: string) => body.split(/\n{2,}/).filter(Boolean);

function EditorialHero({
  block,
  first,
}: {
  block: Extract<Block, { type: "editorial_hero" }>;
  first: boolean;
}) {
  const light = block.textTone === "light";
  return (
    <section
      aria-label={block.heading}
      className={`full-bleed ${first ? "-mt-4 md:-mt-8" : ""}`}
    >
      <div className="relative overflow-hidden md:h-[min(88vh,880px)] md:min-h-[560px]">
        <Img
          src={block.image.url}
          alt={block.image.alt}
          sizes="100vw"
          loading={first ? "eager" : "lazy"}
          fetchPriority={first ? "high" : undefined}
          style={{ objectPosition: `${block.focalX}% 50%` }}
          className="hero-settle aspect-[4/5] w-full object-cover md:absolute md:inset-0 md:aspect-auto md:h-full"
        />
        {light && (
          <span
            aria-hidden="true"
            className="absolute inset-0 hidden from-black/60 via-black/25 to-transparent md:block ltr:bg-gradient-to-r rtl:bg-gradient-to-l"
          />
        )}
        <div className="relative flex md:absolute md:inset-0 md:items-center">
          <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-2 md:py-0">
            <div
              className={`hero-rise flex max-w-xl flex-col items-start gap-5 ${light ? "md:text-white" : ""}`}
            >
              {block.eyebrow && (
                <p className="eyebrow opacity-80">{block.eyebrow}</p>
              )}
              <h2 className="store-heading text-5xl leading-[0.98] text-balance md:text-7xl lg:text-[5.5rem]">
                {block.heading}
              </h2>
              {block.subheading && (
                <p className="max-w-md text-lg leading-relaxed opacity-85 md:text-xl">
                  {block.subheading}
                </p>
              )}
              {(block.cta || block.secondaryCta) && (
                <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-4">
                  {block.cta && (
                    <a
                      href={block.cta.href}
                      className={`inline-block rounded-[var(--radius)] bg-[var(--brand)] px-7 py-3.5 text-sm font-medium tracking-wide text-[var(--on-brand)] no-underline transition-opacity hover:opacity-90 ${light ? "md:bg-white md:text-neutral-900" : ""}`}
                    >
                      {block.cta.label}
                    </a>
                  )}
                  {block.secondaryCta && (
                    <a
                      href={block.secondaryCta.href}
                      className="link-draw pb-1 text-sm font-medium tracking-wide"
                    >
                      {block.secondaryCta.label}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Statement({
  block,
}: {
  block: Extract<Block, { type: "statement" }>;
}) {
  return (
    <section
      aria-label={block.eyebrow || "על החנות"}
      className="mx-auto flex max-w-4xl flex-col items-center gap-6 py-4 text-center md:py-10"
    >
      {block.eyebrow && (
        <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
      )}
      <p className="store-heading text-3xl leading-[1.25] text-balance md:text-5xl md:leading-[1.2]">
        {block.text}
      </p>
      {block.cta && (
        <a
          href={block.cta.href}
          className="link-draw pb-1 text-sm font-medium tracking-wide"
        >
          {block.cta.label}
        </a>
      )}
    </section>
  );
}

async function Lookbook({
  storeId,
  block,
}: {
  storeId: string;
  block: Extract<Block, { type: "lookbook" }>;
}) {
  const cards = await getProductCards(
    storeId,
    { by: "products", productIds: block.hotspots.map((h) => h.productId) },
    block.hotspots.length,
  );
  const byId = new Map(cards.map((c) => [c.id, c]));
  // Products that were removed or unpublished simply lose their point.
  const spots = block.hotspots.flatMap((h) => {
    const c = byId.get(h.productId);
    return c ? [{ ...h, c }] : [];
  });
  const label = block.heading || "לוקבוק";
  return (
    <section
      aria-label={label}
      className="grid items-center gap-8 md:grid-cols-12 md:gap-12"
    >
      <div className="relative md:col-span-8">
        <Img
          src={block.image.url}
          alt={block.image.alt}
          loading="lazy"
          sizes="(min-width: 768px) 66vw, 100vw"
          className="w-full rounded-[var(--radius)] object-cover"
        />
        {spots.map((s, j) => (
          <a
            key={j}
            href={`/products/${s.c.slug}`}
            aria-label={`${j + 1}. ${s.c.title}`}
            className="group/spot absolute z-10 -translate-x-1/2 -translate-y-1/2 no-underline"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <span className="relative grid size-8 place-items-center rounded-full bg-white/90 text-xs font-medium text-neutral-900 shadow-[0_2px_12px_rgba(0,0,0,.18)] backdrop-blur transition-transform duration-300 group-hover/spot:scale-110 md:size-9">
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-white/50 [animation-duration:2.4s]"
              />
              <span aria-hidden="true" className="relative">
                {j + 1}
              </span>
            </span>
            <span
              aria-hidden="true"
              // centred under the point (physical left: positions are in photo space)
              style={{ left: "50%", transform: "translateX(-50%)" }}
              className="pointer-events-none absolute top-full mt-2 hidden bg-white px-3 py-2 text-xs whitespace-nowrap text-neutral-900 opacity-0 shadow-sm transition-opacity group-hover/spot:opacity-100 group-focus-visible/spot:opacity-100 md:block"
            >
              {s.c.title} · {formatPrice(s.c.priceAgorot)}
            </span>
          </a>
        ))}
      </div>
      <div className="flex flex-col gap-6 md:col-span-4">
        {block.eyebrow && (
          <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
        )}
        {block.heading && (
          <h2 className="store-heading text-3xl leading-tight md:text-4xl">
            {block.heading}
          </h2>
        )}
        <ol className="flex flex-col divide-y divide-neutral-900/10 border-y border-neutral-900/10">
          {spots.map((s, j) => (
            <li key={j}>
              <a
                href={`/products/${s.c.slug}`}
                className="group flex items-center gap-4 py-3 no-underline"
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full border border-neutral-900/30 text-xs"
                >
                  {j + 1}
                </span>
                {s.c.image && (
                  <Img
                    src={s.c.image.url}
                    alt=""
                    loading="lazy"
                    sizes="64px"
                    className="aspect-[4/5] w-14 shrink-0 object-cover"
                  />
                )}
                <span className="flex flex-1 flex-col">
                  <span className="underline-offset-4 group-hover:underline">
                    {s.c.title}
                  </span>
                  <span className="text-sm text-neutral-700">
                    {formatPrice(s.c.priceAgorot)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:-translate-x-1"
                >
                  ←
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Mosaic({ block }: { block: Extract<Block, { type: "mosaic" }> }) {
  const [big, ...small] = block.images;
  return (
    <section
      aria-label={block.heading}
      className="grid gap-8 md:grid-cols-12 md:gap-x-12 md:gap-y-14"
    >
      <Img
        src={big.url}
        alt={big.alt}
        loading="lazy"
        sizes="(min-width: 768px) 42vw, 100vw"
        className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover md:col-span-5 md:row-span-2"
      />
      <div className="flex flex-col items-start gap-5 md:col-span-6 md:col-start-7 md:self-end">
        {block.eyebrow && (
          <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
        )}
        <h2 className="store-heading text-4xl leading-[1.05] text-balance md:text-5xl">
          {block.heading}
        </h2>
        {paragraphs(block.body).map((para, j) => (
          <p key={j} className="max-w-prose leading-relaxed text-neutral-700">
            {para}
          </p>
        ))}
        {block.cta && (
          <a
            href={block.cta.href}
            className="link-draw mt-1 pb-1 text-sm font-medium tracking-wide"
          >
            {block.cta.label}
          </a>
        )}
      </div>
      {small.length > 0 && (
        <div
          className={`grid gap-4 md:col-span-6 md:col-start-7 md:gap-6 ${small.length > 1 ? "grid-cols-2" : "grid-cols-1 md:w-2/3"}`}
        >
          {small.map((im, j) => (
            <Img
              key={j}
              src={im.url}
              alt={im.alt}
              loading="lazy"
              sizes="(min-width: 768px) 25vw, 50vw"
              className={`aspect-square w-full rounded-[var(--radius)] object-cover ${j === 1 ? "md:mt-16" : ""}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ProcessTimeline({
  block,
}: {
  block: Extract<Block, { type: "process_timeline" }>;
}) {
  const n = block.steps.length;
  return (
    <section aria-label={block.heading} className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-3">
        {block.eyebrow && (
          <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
        )}
        <h2 className="store-heading text-3xl md:text-4xl">{block.heading}</h2>
        {block.intro && (
          <p className="leading-relaxed text-neutral-700">{block.intro}</p>
        )}
      </div>
      {/* Phones: one row that scrolls sideways (focusable for keyboard users); desktop: a grid. */}
      <div
        role="region"
        aria-label={`${block.heading}: ${n} שלבים`}
        tabIndex={0}
        className="-mx-4 [scrollbar-width:thin] overflow-x-auto px-4 pb-2 md:mx-0 md:overflow-visible md:px-0"
      >
        <ol
          className={`flex snap-x snap-mandatory gap-5 md:grid md:gap-x-0 md:gap-y-12 ${n % 3 === 0 && n <= 6 ? "md:grid-cols-3" : "md:grid-cols-4"}`}
        >
          {block.steps.map((st, j) => (
            <li
              key={j}
              className="flex w-[78%] shrink-0 snap-start flex-col gap-4 sm:w-[45%] md:w-auto md:pe-6"
            >
              {st.image && (
                <Img
                  src={st.image.url}
                  alt={st.image.alt}
                  loading="lazy"
                  sizes="(min-width: 768px) 25vw, 78vw"
                  className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover"
                />
              )}
              <div className="relative border-t border-current/25 pt-5">
                <span
                  aria-hidden="true"
                  className="absolute start-0 -top-[5px] size-[9px] rounded-full bg-[var(--brand)]"
                />
                {st.time && (
                  <p className="store-heading text-3xl tabular-nums md:text-4xl">
                    {st.time}
                  </p>
                )}
                <h3 className="mt-2 text-lg font-semibold">{st.title}</h3>
                {st.text && (
                  <p className="mt-1 leading-relaxed text-neutral-700">
                    {st.text}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Big typographic list of collections; on desktop the photo floats in on hover/focus. */
function DropArchive({
  block,
}: {
  block: Extract<Block, { type: "drop_archive" }>;
}) {
  return (
    <section
      aria-label={block.heading || block.eyebrow || "ארכיון"}
      className="flex flex-col gap-6"
    >
      {(block.eyebrow || block.heading) && (
        <div className="flex flex-col gap-2">
          {block.eyebrow && (
            <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
          )}
          {block.heading && (
            <h2 className="store-heading text-3xl md:text-5xl">
              {block.heading}
            </h2>
          )}
        </div>
      )}
      <ol className="border-t border-current">
        {block.items.map((it, j) => {
          const row = (
            <>
              {it.image && (
                <>
                  {/* phones: a small thumbnail in the row */}
                  <Img
                    src={it.image.url}
                    alt={it.image.alt}
                    loading="lazy"
                    sizes="56px"
                    className="aspect-[4/5] w-14 shrink-0 rounded-[var(--radius)] object-cover md:hidden"
                  />
                  {/* desktop: the same photo floats in on hover / keyboard focus */}
                  <Img
                    src={it.image.url}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    sizes="224px"
                    className="pointer-events-none absolute end-[22%] top-1/2 z-10 hidden aspect-[4/5] w-56 -translate-y-1/2 rotate-2 object-cover opacity-0 shadow-2xl transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
                  />
                </>
              )}
              {it.number && (
                <span className="store-heading w-12 shrink-0 text-xl tabular-nums md:w-24 md:text-3xl">
                  {it.number}
                </span>
              )}
              <span className="store-heading min-w-0 flex-1 text-3xl leading-none md:text-6xl">
                {it.title}
              </span>
              {it.date && (
                <span className="hidden shrink-0 text-sm tabular-nums sm:block">
                  {it.date}
                </span>
              )}
              {it.note && (
                <span className="shrink-0 border border-current px-2 py-0.5 text-xs font-semibold tracking-wide">
                  {it.note}
                </span>
              )}
            </>
          );
          const cls =
            "group relative flex items-center gap-4 border-b border-current py-5 md:gap-8 md:py-7";
          return (
            <li key={j}>
              {it.href ? (
                <a
                  href={it.href}
                  className={`${cls} no-underline transition-colors hover:bg-[var(--brand)] hover:text-[var(--on-brand)] focus-visible:bg-[var(--brand)] focus-visible:text-[var(--on-brand)] md:px-3`}
                >
                  {row}
                </a>
              ) : (
                <div className={`${cls} md:px-3`}>{row}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Real people with their height and the size they wear. */
function FitGuide({ block }: { block: Extract<Block, { type: "fit_guide" }> }) {
  const n = block.items.length;
  return (
    <section aria-label={block.heading} className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-3">
        {block.eyebrow && (
          <p className="eyebrow text-neutral-600">{block.eyebrow}</p>
        )}
        <h2 className="store-heading text-3xl md:text-5xl">{block.heading}</h2>
        {block.intro && (
          <p className="leading-relaxed text-neutral-700">{block.intro}</p>
        )}
      </div>
      <ul
        className={`grid grid-cols-2 gap-x-4 gap-y-8 ${n === 4 || n > 5 ? "md:grid-cols-4" : "md:grid-cols-3"}`}
      >
        {block.items.map((it, j) => {
          const facts = [it.height && `גובה ${it.height}`, `לובש/ת ${it.size}`]
            .filter(Boolean)
            .join(" · ");
          const photo = (
            <div className="relative">
              <Img
                src={it.image.url}
                alt={it.image.alt}
                loading="lazy"
                sizes="(min-width: 768px) 25vw, 50vw"
                className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover"
              />
              <span
                aria-hidden="true"
                className="store-heading absolute start-3 bottom-3 min-w-12 bg-[var(--surface)] px-3 py-1 text-center text-3xl leading-none text-[var(--on-surface)] md:text-4xl"
              >
                {it.size}
              </span>
            </div>
          );
          return (
            <li key={j} className="flex flex-col gap-3">
              {it.href ? (
                <a href={it.href} className="block">
                  {photo}
                  <span className="sr-only">{`${it.name}, ${facts}`}</span>
                </a>
              ) : (
                photo
              )}
              <div className="flex flex-col gap-1">
                <p className="store-heading text-2xl leading-none">{it.name}</p>
                <p className="text-sm font-semibold tabular-nums">{facts}</p>
                {it.note && (
                  <p className="text-sm leading-relaxed text-neutral-700">
                    {it.note}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Visit the shop: a photo, the address with a navigation link, opening hours and a booking button. */
function StoreVisit({
  block,
}: {
  block: Extract<Block, { type: "store_visit" }>;
}) {
  const map =
    block.mapUrl ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(block.address)}`;
  const wa = block.whatsapp;
  return (
    <section
      aria-label={block.heading}
      className="full-bleed bg-[var(--surface)] text-[var(--on-surface)]"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-12 md:items-center md:py-20">
        <Img
          src={block.image.url}
          alt={block.image.alt}
          loading="lazy"
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-[4/3] w-full rounded-[var(--radius)] object-cover md:col-span-6 md:aspect-[4/5]"
        />
        <div className="flex flex-col gap-6 md:col-span-5 md:col-start-8">
          <div className="flex flex-col gap-3">
            {block.eyebrow && <p className="eyebrow">{block.eyebrow}</p>}
            <h2 className="store-heading text-4xl md:text-5xl">
              {block.heading}
            </h2>
            {block.body && (
              <p className="max-w-prose leading-relaxed">{block.body}</p>
            )}
          </div>
          <address className="flex flex-col gap-1 not-italic">
            <span className="text-lg">{block.address}</span>
            <a
              href={map}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start text-sm font-semibold underline underline-offset-4"
            >
              ניווט לחנות
              <span className="sr-only"> (נפתח בחלון חדש)</span>
            </a>
          </address>
          <StoreHours hours={block.hours} />
          {block.note && <p className="text-sm">{block.note}</p>}
          {wa && (
            <a
              href={`https://wa.me/${wa.phone.replace(/\D/g, "")}${wa.message ? `?text=${encodeURIComponent(wa.message)}` : ""}`}
              rel="noopener noreferrer"
              className="self-start rounded-[var(--radius)] bg-[var(--brand)] px-6 py-3 font-semibold text-[var(--on-brand)] no-underline"
            >
              {wa.label}
            </a>
          )}
        </div>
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
    case "order_deadline":
      return <OrderDeadline {...block} />;
    case "process_timeline":
      return <ProcessTimeline block={block} />;
    case "drop_countdown":
      return <DropCountdown {...block} />;
    case "marquee":
      return <Marquee items={block.items} tone={block.tone} />;
    case "drop_archive":
      return <DropArchive block={block} />;
    case "fit_guide":
      return <FitGuide block={block} />;
    case "store_visit":
      return <StoreVisit block={block} />;
    case "editorial_hero":
      return <EditorialHero block={block} first={first} />;
    case "statement":
      return <Statement block={block} />;
    case "lookbook":
      return <Lookbook storeId={storeId} block={block} />;
    case "mosaic":
      return <Mosaic block={block} />;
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
            {paragraphs(block.body).map((para, j) => (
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

/** Blocks drawn as edge-to-edge bands (a marquee next to one of them touches it). */
const BANDS = new Set<Block["type"]>([
  "editorial_hero",
  "hero_carousel",
  "features",
  "order_deadline",
  "drop_countdown",
  "marquee",
  "store_visit",
]);

export function BlockRenderer({
  storeId,
  blocks,
}: {
  storeId: string;
  blocks: Block[];
}) {
  return (
    <div className="flex flex-col gap-14 md:gap-20">
      {blocks.map((b, i) => {
        // A marquee is a strip of tape: it sits flush against full-width bands next to it.
        const tape = b.type === "marquee";
        const flushTop = tape && i > 0 && BANDS.has(blocks[i - 1].type);
        const flushBottom =
          tape && i < blocks.length - 1 && BANDS.has(blocks[i + 1].type);
        return (
          // data-reveal: fades in on scroll when the theme's motion is on (see motion.tsx)
          <div
            key={b.id}
            data-reveal={i > 0 && !tape ? "" : undefined}
            className={`${flushTop ? "-mt-14 md:-mt-20" : ""} ${flushBottom ? "-mb-14 md:-mb-20" : ""}`}
          >
            <BlockView storeId={storeId} block={b} first={i === 0} />
          </div>
        );
      })}
    </div>
  );
}
