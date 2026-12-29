export type Article = {
  /** The address: /guides/<slug>. */
  slug: string;
  /** "draft" is readable only by a platform admin. The founder approves, then it becomes "published". */
  status: "draft" | "published";
  /** YYYY-MM-DD */
  updated: string;
  title: string;
  /** Shown in search results (about 60 characters). */
  metaTitle: string;
  description: string;
  lead: string;
  /** Three takeaways above the text. */
  points: string[];
  /** Restricted markdown (lib/blocks/markdown.ts); "##" opens a chapter. */
  body: string;
  related?: string;
};
