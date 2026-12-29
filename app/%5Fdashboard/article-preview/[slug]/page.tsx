import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView, GuidesFrame } from "@/components/guides/article-view";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { findArticle } from "@/lib/articles";
import { platformOrigin } from "@/lib/seo/platform";

type P = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "תצוגה מקדימה של כתבה",
  robots: { index: false, follow: false },
};

/** A guide before approval, outside the admin frame so it looks exactly as it will on the site. */
async function Preview({ params }: P) {
  await requirePlatformAdmin();
  const a = findArticle((await params).slug);
  if (!a) notFound();
  const related = a.related ? findArticle(a.related) : null;
  return (
    <>
      <div className="gd-draft" role="status">
        <span>
          {a.status === "draft"
            ? "טיוטה. רק מנהל הפלטפורמה רואה את העמוד הזה."
            : "הכתבה כבר פורסמה באתר."}
        </span>
        <a href="/admin/articles">חזרה לכל הכתבות</a>
      </div>
      <GuidesFrame home={platformOrigin()}>
        <ArticleView
          // links between guides stay inside the preview until they are on the site
          article={{
            ...a,
            body: a.body.replaceAll("(/guides/", "(/article-preview/"),
          }}
          related={related}
          relatedHref={related ? `/article-preview/${related.slug}` : undefined}
        />
      </GuidesFrame>
    </>
  );
}

export default function Page({ params }: P) {
  return (
    <Suspense fallback={<p className="p-8">טוען...</p>}>
      <Preview params={params} />
    </Suspense>
  );
}
