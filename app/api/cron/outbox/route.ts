import { timingSafeEqual } from "node:crypto";
import { runOutbox } from "@/lib/outbox/worker";
import { sweepAbandonedCheckouts } from "@/lib/marketing/abandoned";
import { sweepFeeds } from "@/lib/catalog/import/feed";
import { log } from "@/lib/log";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return Response.json({ error: "cron_not_configured" }, { status: 503 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (given.length !== want.length || !timingSafeEqual(given, want))
    return Response.json({ error: "unauthorized" }, { status: 401 });
  // Queue due abandoned-checkout reminders first, so this same run can send them.
  let abandoned: { queued: number } | { error: true };
  try {
    abandoned = await sweepAbandonedCheckouts();
  } catch (e) {
    log.error("abandoned.sweep_failed", e);
    abandoned = { error: true };
  }
  // Supplier feeds due today: each starts an import that the outbox below begins processing.
  let feeds: { ran: number; due: number } | { error: true };
  try {
    feeds = await sweepFeeds();
  } catch (e) {
    log.error("feeds.sweep_failed", e);
    feeds = { error: true };
  }
  return Response.json({
    ...(await runOutbox({ limit: 50 })),
    abandoned,
    feeds,
  });
}
