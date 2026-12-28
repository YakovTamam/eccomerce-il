# 0039 — Phone as a remote for the public concept pages

- **Context:** the `/shaot` perfume concept is filmed (and shared) with a phone that lights the niches on a big screen. That needs a channel between two devices with no login.
- **Decision:** the screen opens a room (`demo_rooms`, random 8-character code, shown as a QR) and polls it every 250 ms while the tab is visible; the phone writes its state. Postgres, because it is the only shared store we already run; no websocket service.
- **Limits:** platform table without a store id. It holds only what is on the screen (which bottle, size, a counter); input is checked with Zod, writes are rate limited, rooms expire after 30 minutes and are deleted after a day.
- **Not included:** this is a marketing page, not a storefront block.
