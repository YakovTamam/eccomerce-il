# 0018 — New store from a template, and a setup checklist

## Decision

- "New store" offers an empty store or one of the five templates (same content as the example stores):
  theme, categories, a published home page, shipping, AI-agent tone and FAQ.
- For a real store, template products are created as **drafts** (nothing fake is for sale until the owner
  edits price/photo and publishes), the testimonials block is left out (no invented reviews), and legal
  details are left for the owner (only their e-mail is prefilled). Example stores keep everything.
- A template failure never blocks store creation; the store is created and the error is logged.
- After creation the owner lands on the store home: a checklist computed from real state
  (verified e-mail, an active product, legal details, shipping, payment account; optional: design, own domain, team).
