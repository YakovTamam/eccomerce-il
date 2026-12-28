import { connection, NextResponse } from "next/server";
import {
  openRoom,
  readRoom,
  remotePost,
  roomCode,
  writeRoom,
} from "@/lib/demo/remote";
import { clientIp, rateLimit } from "@/lib/ratelimit";

/** Pairs a phone with a big screen on our public concept pages (ADR 0039). Public, no personal data. */
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

export async function GET(req: Request) {
  await connection();
  const code = roomCode.safeParse(new URL(req.url).searchParams.get("code"));
  if (!code.success) return json({ error: "bad_code" }, 400);
  const room = await readRoom(code.data);
  return room ? json(room) : json({ error: "not_found" }, 404);
}

export async function POST(req: Request) {
  await connection();
  const raw = await req.text();
  if (raw.length > 500) return json({ error: "too_large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const input = remotePost.safeParse(body);
  if (!input.success) return json({ error: "bad_input" }, 400);

  if ("op" in input.data) {
    if (!(await rateLimit(`demo-room:${clientIp(req)}`, 20, 600)))
      return json({ error: "too_many" }, 429);
    return json({ code: await openRoom() });
  }
  if (!(await rateLimit(`demo-remote:${clientIp(req)}`, 600, 60)))
    return json({ error: "too_many" }, 429);
  return (await writeRoom(input.data.code, input.data.state))
    ? json({ ok: true })
    : json({ error: "not_found" }, 404);
}
