/**
 * Ad text limits and house rules, so Claude can write copy that fits the platforms.
 * Limits are the platforms' published guidance; the rules are ours (Israeli consumer protection + honesty).
 */
export const AD_SPECS = {
  meta: {
    placements: "Facebook / Instagram feed, stories, reels",
    fields: {
      primary_text: {
        recommended_max: 125,
        note: "Text above the image; longer text is truncated with 'more'.",
      },
      headline: { recommended_max: 40 },
      description: {
        recommended_max: 30,
        note: "Not shown on every placement.",
      },
    },
    image:
      "1080×1080 (feed) or 1080×1920 (stories/reels); little text on the image.",
    tips: [
      "First line must carry the offer; most people never tap 'more'.",
      "One clear call to action that matches the landing page.",
    ],
  },
  google: {
    placements:
      "Search responsive ads; Performance Max / Shopping use the product feed",
    fields: {
      headline: {
        max: 30,
        count: "3–15",
        note: "Mix product, offer, trust and brand headlines.",
      },
      long_headline: { max: 90, note: "Performance Max" },
      description: { max: 90, count: "2–4" },
      path: { max: 15, count: 2, note: "Display URL paths, e.g. /חלות/מבצע" },
    },
    tips: [
      "Hebrew characters count like Latin ones; keep within the limits exactly.",
      "Include the main keyword in at least two headlines.",
    ],
  },
  rules: [
    "Prices shown to consumers include VAT (מע״מ) and must match the store at the time of the ad.",
    "Only promise discounts/coupons that exist (list_discounts) or that the user is creating now as a draft.",
    "No invented reviews, ratings, 'best in Israel' claims, or fake urgency ('only today') unless true.",
    "Sale prices: show the real previous price only if the product was actually sold at it.",
    "Every link must point to the store and carry UTM tags (create_campaign_link).",
    "Claude prepares copy and links; it never launches or pays for ads by itself.",
  ],
} as const;
