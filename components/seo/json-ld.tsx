import { serializeJsonLd } from "@/lib/seo/platform";

/** Structured data for search engines; escaped so content cannot close the tag. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
