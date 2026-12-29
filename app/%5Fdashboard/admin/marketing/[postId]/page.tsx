import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Images,
  Trash2,
  Video,
} from "lucide-react";
import { Badge, Card, Empty, PageHead } from "@/components/admin/ui";
import {
  GoalSwatch,
  shortDate,
  StatusBadge,
} from "@/components/admin/marketing-ui";
import { AssetAddForm, PostEditForm } from "@/components/admin/marketing-forms";
import {
  removeAssetAction,
  toggleAssetAction,
} from "@/app/%5Fdashboard/admin/marketing/actions";
import { getPost } from "@/lib/marketing/calendar/queries";
import {
  CHANNEL_LABELS,
  FORMAT_LABELS,
} from "@/lib/marketing/calendar/schemas";
import { requirePlatformAdmin } from "@/lib/admin/auth";

export const metadata = { title: "עריכת פוסט" };

export default async function MarketingPostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  await requirePlatformAdmin();
  await connection(); // live platform data: request time only
  const { postId } = await params;
  const data = await getPost(postId);
  if (!data) notFound();
  const { post, assets } = data;

  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <Link href="/admin/marketing" className="a-link">
          <ArrowRight size={16} aria-hidden="true" />
          חזרה ללוח התוכן
        </Link>
      </p>
      <PageHead
        title={post.title}
        description={`${post.campaign} · ${post.slug} · ${shortDate(post.date)} · ${CHANNEL_LABELS[post.channel]} · ${FORMAT_LABELS[post.format]}`}
        actions={
          <>
            <GoalSwatch goal={post.goal} />
            <StatusBadge status={post.status} />
            {post.publishedUrl && (
              <a
                href={post.publishedUrl}
                target="_blank"
                rel="noreferrer"
                className="a-btn a-btn-sm"
              >
                <ExternalLink size={16} aria-hidden="true" />
                לפוסט שפורסם
                <span className="sr-only">(נפתח בכרטיסייה חדשה)</span>
              </a>
            )}
          </>
        }
      />

      <div className="m-detail">
        <Card title="פרטי הפוסט">
          <PostEditForm post={post} />
        </Card>

        <Card title={`קבצים (${assets.length})`}>
          {assets.length === 0 ? (
            <Empty
              icon={Images}
              title="עדיין אין קבצים"
              hint="צרפו תמונה או וידאו לפי כתובת."
            />
          ) : (
            <ul className="m-assets">
              {assets.map((a, i) => (
                <li key={a.id} data-selected={a.selected}>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noreferrer"
                    className="m-thumb"
                  >
                    {a.kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={a.url}
                        alt={
                          a.prompt
                            ? `תמונה: ${a.prompt.slice(0, 120)}`
                            : `תמונה ${i + 1} לפוסט ״${post.title}״`
                        }
                        loading="lazy"
                      />
                    ) : (
                      <span className="m-video">
                        <Video size={28} aria-hidden="true" />
                        <span>וידאו {i + 1}</span>
                      </span>
                    )}
                    <span className="sr-only">(נפתח בכרטיסייה חדשה)</span>
                  </a>
                  <div className="m-asset-meta">
                    <span>
                      <bdi dir="ltr">{a.source}</bdi>
                      {a.sourceRef && (
                        <small className="a-muted" dir="ltr">
                          {" "}
                          {a.sourceRef}
                        </small>
                      )}
                    </span>
                    {a.selected && (
                      <Badge tone="success" icon={Check}>
                        נבחר
                      </Badge>
                    )}
                  </div>
                  <div className="m-asset-actions">
                    <form action={toggleAssetAction}>
                      <input type="hidden" name="assetId" value={a.id} />
                      <button
                        className="a-btn a-btn-sm"
                        aria-pressed={a.selected}
                        aria-label={`בחירה: ${a.kind === "image" ? "תמונה" : "וידאו"} ${i + 1}`}
                      >
                        <Check size={16} aria-hidden="true" />
                        בחירה
                      </button>
                    </form>
                    <form action={removeAssetAction}>
                      <input type="hidden" name="assetId" value={a.id} />
                      <button
                        className="a-btn a-btn-sm a-btn-ghost"
                        aria-label={`הסרה: ${a.kind === "image" ? "תמונה" : "וידאו"} ${i + 1}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        הסרה
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <h3 className="m-subhead">צירוף קובץ לפי כתובת</h3>
          <AssetAddForm postId={post.id} />
        </Card>
      </div>
    </>
  );
}
