import Link from "next/link";
import { LogoMark } from "@/components/brand/logo-mark";
import { renderInline } from "@/components/storefront/markdown-view";
import {
  articleChapters,
  articleDate,
  readingMinutes,
  type Article,
} from "@/lib/articles";
import type { MdBlock } from "@/lib/blocks/markdown";
import { appOrigin } from "@/lib/payments";
import "./guides.css";

function Blocks({ blocks }: { blocks: MdBlock[] }) {
  return blocks.map((b, i) =>
    b.t === "ul" ? (
      <ul key={i}>
        {b.items.map((it, j) => (
          <li key={j}>{renderInline(it)}</li>
        ))}
      </ul>
    ) : b.t === "h" ? (
      <h3 key={i}>{renderInline(b.c)}</h3>
    ) : (
      <p key={i}>{renderInline(b.c)}</p>
    ),
  );
}

export function GuidesFrame({
  home,
  children,
}: {
  /** Origin of the marketing site; empty when already on it. */
  home: string;
  children: React.ReactNode;
}) {
  const app = appOrigin();
  return (
    <div className="gd-root">
      <a href="#main" className="gd-skip">
        דלג לתוכן הראשי
      </a>
      <header className="gd-top">
        <Link href={`${home}/`} className="gd-logo">
          <LogoMark size={34} />
          איקומרס.ישראל
        </Link>
        <a href={`${app}/sign-up`} className="gd-btn">
          פתיחת חנות
        </a>
      </header>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <footer className="gd-foot">
        <Link href={`${home}/`}>דף הבית</Link>
        <Link href={`${home}/accessibility`}>הצהרת נגישות</Link>
        <Link href={`${home}/privacy`}>מדיניות פרטיות</Link>
      </footer>
    </div>
  );
}

/** One guide, exactly as visitors see it. The admin preview renders this same component. */
export function ArticleView({
  article,
  related,
  relatedHref,
}: {
  article: Article;
  related: Article | null;
  relatedHref?: string;
}) {
  const { intro, chapters } = articleChapters(article);
  return (
    <article>
      <div className="gd-head">
        <div className="gd-wrap">
          <h1>{article.title}</h1>
          <p className="gd-lead">{article.lead}</p>
          <p className="gd-meta">
            <time dateTime={article.updated}>
              עודכן ב-{articleDate(article.updated)}
            </time>
            , {readingMinutes(article)} דקות קריאה
          </p>
        </div>
      </div>
      <div className="gd-wrap gd-cols">
        <nav aria-label="תוכן המדריך" className="gd-toc">
          <h2>במדריך</h2>
          <ol>
            {chapters.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`}>{c.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="gd-body">
          <section aria-label="בקצרה" className="gd-points">
            <ul>
              {article.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
          <Blocks blocks={intro} />
          {chapters.map((c) => (
            <section key={c.id} aria-labelledby={c.id}>
              <h2 id={c.id}>{c.title}</h2>
              <Blocks blocks={c.blocks} />
            </section>
          ))}
          <aside className="gd-cta" aria-labelledby="gd-cta-h">
            <h2 id="gd-cta-h">רוצים שהחנות תעשה חלק מזה לבד?</h2>
            <p>
              באיקומרס.ישראל החנות, ההזמנות בוואטסאפ והקטלוג לגוגל יושבים על
              אותם מוצרים ואותם מחירים. הקמה ב-990 ₪, ואחר כך 350 ₪ לחודש, בלי
              התחייבות.
            </p>
            <a href={`${appOrigin()}/sign-up`} className="gd-btn gd-btn-lg">
              פתיחת חנות
            </a>
          </aside>
          {related && relatedHref && (
            <p className="gd-next">
              להמשך קריאה: <Link href={relatedHref}>{related.title}</Link>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
