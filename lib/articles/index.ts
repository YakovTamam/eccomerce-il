import {
  parseMarkdown,
  type Inline,
  type MdBlock,
} from "@/lib/blocks/markdown";
import { ecommerceSuccess2027 } from "./ecommerce-success-2027";
import { marketingMethods2027 } from "./marketing-methods-2027";
import type { Article } from "./types";

export type { Article } from "./types";

/** Guides on the platform site (ADR 0043). Import from server code only: drafts must not reach the browser. */
export const ARTICLES: Article[] = [marketingMethods2027, ecommerceSuccess2027];

export const publishedArticles = () =>
  ARTICLES.filter((a) => a.status === "published");

export const findArticle = (slug: string) =>
  ARTICLES.find((a) => a.slug === slug) ?? null;

export const findPublished = (slug: string) =>
  publishedArticles().find((a) => a.slug === slug) ?? null;

export const inlineText = (nodes: Inline[]): string =>
  nodes.map((n) => (n.t === "text" ? n.v : inlineText(n.c))).join("");

/** The text split into chapters, so the page can build its table of contents. */
export function articleChapters(a: Article) {
  const intro: MdBlock[] = [];
  const chapters: { id: string; title: string; blocks: MdBlock[] }[] = [];
  // "##" is a chapter in the source; parseMarkdown shifts headings one level down (h3).
  for (const b of parseMarkdown(a.body)) {
    if (b.t === "h" && b.level === 3)
      chapters.push({
        id: `s${chapters.length + 1}`,
        title: inlineText(b.c),
        blocks: [],
      });
    else (chapters.at(-1)?.blocks ?? intro).push(b);
  }
  return { intro, chapters };
}

/** At about 200 Hebrew words a minute. */
export const readingMinutes = (a: Article) =>
  Math.max(1, Math.round(a.body.split(/\s+/).length / 200));

export const articleDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("he-IL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
