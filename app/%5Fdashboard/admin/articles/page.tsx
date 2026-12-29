import { ExternalLink, Eye, Globe, PencilRuler } from "lucide-react";
import { Badge, Card, PageHead } from "@/components/admin/ui";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { articleDate, ARTICLES, readingMinutes } from "@/lib/articles";
import { platformOrigin } from "@/lib/seo/platform";

export const metadata = { title: "כתבות" };

export default async function ArticlesPage() {
  await requirePlatformAdmin(); // here too: a layout guard alone does not cover requests for just this segment
  return (
    <>
      <PageHead
        title="כתבות"
        description="הכתבות לאתר, לפני שהן עולות. טיוטה נראית רק כאן, ועולה לאתר רק אחרי אישור שלך."
      />
      {ARTICLES.map((a) => (
        <Card key={a.slug} title={a.title}>
          <div className="a-article">
            <p>{a.description}</p>
            <div className="a-demo-tags">
              {a.status === "draft" ? (
                <Badge tone="warning" icon={PencilRuler}>
                  טיוטה, מחכה לאישור
                </Badge>
              ) : (
                <Badge tone="success" icon={Globe}>
                  באתר
                </Badge>
              )}
              <Badge>{readingMinutes(a)} דקות קריאה</Badge>
              <Badge>עודכן ב-{articleDate(a.updated)}</Badge>
            </div>
            <div className="a-demo-tags">
              <a
                href={`/article-preview/${a.slug}`}
                className="a-btn a-btn-primary"
              >
                <Eye size={18} aria-hidden="true" />
                לקריאת הכתבה
                <span className="sr-only">: {a.title}</span>
              </a>
              {a.status === "published" && (
                <a
                  href={`${platformOrigin()}/guides/${a.slug}`}
                  target="_blank"
                  rel="noopener"
                  className="a-btn"
                >
                  <ExternalLink size={18} aria-hidden="true" />
                  העמוד באתר
                  <span className="sr-only"> {a.title}, נפתח בלשונית חדשה</span>
                </a>
              )}
            </div>
          </div>
        </Card>
      ))}
    </>
  );
}
