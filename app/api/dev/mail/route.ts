import { connection } from "next/server";
import { devMailbox } from "@/lib/email";

/** Dev-only inbox: messages "sent" by the console e-mail provider. Never available in production. */
export async function GET(req: Request) {
  await connection();
  if (process.env.NODE_ENV === "production")
    return new Response("Not found", { status: 404 });
  const to = new URL(req.url).searchParams.get("to") ?? undefined;
  return Response.json(
    devMailbox(to).map(({ to, subject, text }) => ({ to, subject, text })),
  );
}
