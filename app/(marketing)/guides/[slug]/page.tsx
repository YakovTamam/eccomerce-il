import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView, GuidesFrame } from "@/components/guides/article-view";
import { JsonLd } from "@/components/seo/json-ld";
import { findPublished, publishedArticles } from "@/lib/articles";
import { articleJsonLd, platformOrigin } from "@/lib/seo/platform";
import { breadcrumbsJsonLd } from "@/lib/seo/store";

type P = { params: Promise<{ slug: string }> };

// Cache Components needs at least one entry; "-" is not a guide and renders the 404.
export function generateStaticParams() {
  const slugs = publishedArticles().map((a) => ({ slug: a.slug }));
  return slugs.length ? slugs : [{ slug: "-" }];
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = findPublished((await params).slug);
  if (!a) return { robots: { index: false } };
  const url = `/guides/${a.slug}`;
  return {
    title: `${a.metaTitle} | איקומרס.ישראל`,
    description: a.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "he_IL",
      title: a.title,
      description: a.description,
      url,
      modifiedTime: a.updated,
    },
  };
}

export default async function GuidePage({ params }: P) {
  const a = findPublished((await params).slug);
  if (!a) notFound();
  const related = a.related ? findPublished(a.related) : null;
  return (
    <GuidesFrame home="">
      <JsonLd
        data={[
          articleJsonLd(a),
          breadcrumbsJsonLd(platformOrigin(), [
            { name: "איקומרס.ישראל", path: "/" },
            { name: "מדריכים", path: "/guides" },
            { name: a.title, path: `/guides/${a.slug}` },
          ]),
        ]}
      />
      <ArticleView
        article={a}
        related={related}
        relatedHref={related ? `/guides/${related.slug}` : undefined}
      />
    </GuidesFrame>
  );
}
