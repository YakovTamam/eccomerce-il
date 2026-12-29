# 0043: Guides on the platform site, and search data for stores

Date: 2026-12-29. Status: accepted (founder request).

## Decision

- Guides live in `lib/articles` as typed entries with restricted markdown. Each has a `status`: `draft` or `published`.
- A draft is readable only by a platform admin: listed at `/admin/articles`, read at `/article-preview/<slug>` on the dashboard host. The preview renders the same component as the public page.
- The public pages (`/guides`, `/guides/<slug>`), the sitemap and the footer link only know published guides. Publishing is a one-word change to `status`, made after the founder approves the text.
- Stores: product data is one `Offer` per variant with SKU, shipping price and a link to the store's return policy. Shipping is left out when it depends on weight. The return policy is a link and not "14 days", because food and made-to-order goods are exempt.
- Home, category and product pages without a merchant description get one made only of the store's own names.
- The four public concept pages answer with `X-Robots-Tag: noindex`: they show other companies' brands or shops that do not exist. They stay open to anyone with the link.

## Consequences

- No CMS table: guides are few and reviewed in Git. If many people start writing, move them to the database.
