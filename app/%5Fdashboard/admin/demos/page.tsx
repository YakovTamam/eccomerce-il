import { headers } from "next/headers";
import Image from "next/image";
import { ExternalLink, Globe, Lock, PencilRuler, Store } from "lucide-react";
import { Badge, Card, Empty, PageHead } from "@/components/admin/ui";
import { requirePlatformAdmin } from "@/lib/admin/auth";
import { listDemoStores } from "@/lib/admin/queries";
import {
  demoHref,
  PRIVATE_DEMOS,
  PUBLIC_DEMOS,
  type DemoSite,
} from "@/lib/admin/demos";
import { storeBaseUrl } from "@/lib/storefront/urls";

export const metadata = { title: "אתרי דמו" };

function DemoCard({
  site,
  cover,
  href,
  isPrivate,
}: {
  site: DemoSite;
  cover: string;
  href: string;
  isPrivate: boolean;
}) {
  return (
    <li className="a-card a-demo">
      <a href={href} target="_blank" rel="noopener" className="a-demo-pic">
        {/* as is: the image optimizer has no admin session for the private covers */}
        <Image
          src={cover}
          alt={site.alt}
          width={960}
          height={504}
          unoptimized
        />
      </a>
      <div className="a-demo-body">
        <h3>{site.name}</h3>
        <p>{site.line}</p>
        <div className="a-demo-tags">
          <Badge>{site.field}</Badge>
          {isPrivate ? (
            <Badge tone="accent" icon={Lock}>
              רק באדמין
            </Badge>
          ) : (
            <Badge tone="success" icon={Globe}>
              פתוח לכולם
            </Badge>
          )}
          {site.stage === "sketch" && (
            <Badge tone="warning" icon={PencilRuler}>
              סקיצה
            </Badge>
          )}
        </div>
        <div className="a-demo-go">
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="a-btn a-btn-primary"
          >
            <ExternalLink size={18} aria-hidden="true" />
            כניסה לאתר
            <span className="sr-only"> {site.name}, נפתח בלשונית חדשה</span>
          </a>
          {site.extra && (
            <a
              href={demoHref(site.id, site.extra.file)}
              target="_blank"
              rel="noopener"
              className="a-btn"
            >
              {site.extra.label}
              <span className="sr-only">
                {" "}
                של {site.name}, נפתח בלשונית חדשה
              </span>
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

export default async function DemosPage() {
  await requirePlatformAdmin(); // here too: a layout guard alone does not cover requests for just this segment
  const [h, stores] = await Promise.all([headers(), listDemoStores()]);
  const root = (h.get("host") ?? "").replace(/^app\./, "");
  const origin = `${root.startsWith("localhost") ? "http" : "https"}://${root}`;
  return (
    <>
      <PageHead
        title="אתרי דמו"
        description="כל אתרי הקונספט וחנויות הדוגמה במקום אחד. העמוד הזה פתוח רק למנהל הפלטפורמה."
      />
      <ul className="a-demos" aria-label="אתרי קונספט">
        {PRIVATE_DEMOS.map((s) => (
          <DemoCard
            key={s.id}
            site={s}
            cover={demoHref(s.id, "cover.jpg")}
            href={demoHref(s.id)}
            isPrivate
          />
        ))}
        {PUBLIC_DEMOS.map((s) => (
          <DemoCard
            key={s.id}
            site={s}
            cover={`/demo/${s.id}/og.jpg`}
            href={`${origin}/${s.id}`}
            isPrivate={false}
          />
        ))}
      </ul>
      <Card title="חנויות דוגמה במערכת">
        {stores.length === 0 ? (
          <Empty icon={Store} title="אין כרגע חנויות דוגמה" />
        ) : (
          <ul className="a-demo-stores">
            {stores.map((s) => (
              <li key={s.id}>
                <a
                  className="a-btn"
                  href={storeBaseUrl({ slug: s.slug, primaryDomain: null })}
                  target="_blank"
                  rel="noopener"
                >
                  <Store size={18} aria-hidden="true" />
                  {s.name}
                  <span className="sr-only">, נפתח בלשונית חדשה</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
