import { formatPrice } from "@/lib/catalog/money";
import { unitPer } from "@/lib/catalog/units";
import { responsiveImg } from "@/lib/storage/variants";
import type { ProductCardData } from "@/lib/storefront/data";

export function ProductCard({ p }: { p: ProductCardData }) {
  // A "was" price only makes sense for a single price (min compare-at of another variant would mislead).
  const onSale =
    !p.hasMultiplePrices &&
    p.compareAtAgorot !== null &&
    p.compareAtAgorot > p.priceAgorot;
  return (
    <li className="flex flex-col">
      <a
        href={`/products/${p.slug}`}
        className="group flex flex-col gap-3 no-underline"
      >
        <div className="relative overflow-hidden rounded-[var(--radius)] bg-[var(--surface)]">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              {...responsiveImg(p.image.url, "(min-width: 768px) 25vw, 50vw")}
              alt={p.image.alt}
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="aspect-[4/5] w-full" aria-hidden="true" />
          )}
          {(onSale || !p.inStock) && (
            <span className="absolute start-2 top-2 bg-white px-2 py-0.5 text-xs font-medium text-neutral-900">
              {!p.inStock ? "אזל מהמלאי" : "מבצע"}
            </span>
          )}
        </div>
        <span className="flex flex-col gap-1">
          <span className="leading-snug underline-offset-4 group-hover:underline">
            {p.title}
          </span>
          <span className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-semibold">
              {p.hasMultiplePrices && "החל מ־"}
              {formatPrice(p.priceAgorot)}
            </span>
            {onSale && (
              <s className="text-neutral-600">
                <span className="sr-only">במקום </span>
                {formatPrice(p.compareAtAgorot!)}
              </s>
            )}{" "}
            {unitPer(p.unit) && (
              <span className="text-neutral-600"> {unitPer(p.unit)}</span>
            )}
          </span>
        </span>
      </a>
    </li>
  );
}
