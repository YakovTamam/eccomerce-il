import { describe, expect, it } from "vitest";
import {
  ARTICLES,
  articleChapters,
  findPublished,
  publishedArticles,
} from "@/lib/articles";

describe("guides", () => {
  it("have what a search result and the page need", () => {
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) {
      expect(a.slug).toMatch(/^[a-z0-9-]+$/);
      expect(a.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.metaTitle.length, a.slug).toBeLessThanOrEqual(60);
      expect(a.description.length, a.slug).toBeLessThanOrEqual(160);
      expect(articleChapters(a).chapters.length).toBeGreaterThan(2);
    }
  });

  it("a draft is never found by the public page", () => {
    for (const a of ARTICLES.filter((x) => x.status === "draft"))
      expect(findPublished(a.slug)).toBeNull();
  });

  it("a published guide links only to published guides", () => {
    for (const a of publishedArticles())
      for (const [, slug] of a.body.matchAll(/\(\/guides\/([^)]+)\)/g))
        expect(findPublished(slug), `${a.slug} -> ${slug}`).not.toBeNull();
  });
});
