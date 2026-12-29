import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuidesFrame } from "@/components/guides/article-view";
import { publishedArticles } from "@/lib/articles";

const title = "מדריכים לחנויות אונליין";
const description =
  "מדריכים מעשיים לבעלי עסקים בישראל: הקמה, ניהול ושיווק של חנות אונליין.";

export const metadata: Metadata = {
  title: `${title} | איקומרס.ישראל`,
  description,
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  const articles = publishedArticles();
  if (articles.length === 0) notFound(); // nothing approved yet
  return (
    <GuidesFrame home="">
      <div className="gd-head">
        <div className="gd-wrap">
          <h1>{title}</h1>
          <p className="gd-lead">{description}</p>
        </div>
      </div>
      <ul className="gd-wrap gd-list">
        {articles.map((a) => (
          <li key={a.slug}>
            <h2>
              <Link href={`/guides/${a.slug}`}>{a.title}</Link>
            </h2>
            <p>{a.description}</p>
          </li>
        ))}
      </ul>
    </GuidesFrame>
  );
}
