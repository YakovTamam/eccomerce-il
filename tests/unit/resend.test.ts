import { describe, expect, it, vi } from "vitest";
import { addressOf, ResendEmailProvider, senderHeader } from "@/lib/email";

describe("Resend e-mail provider", () => {
  it("sends as the store's name from the platform address, with reply-to and one-click unsubscribe", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const f = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response('{"id":"x"}', { status: 200 });
    });
    const p = new ResendEmailProvider(
      "re_key",
      "איקומרס <shop@mail.example.co.il>",
      f as unknown as typeof fetch,
    );
    await p.send({
      to: "c@example.com",
      subject: "s",
      text: "t",
      html: "<p>t</p>",
      fromName: 'מאפיית "הכפר" <x>',
      replyTo: "owner@bakery.co.il",
      unsubscribeUrl: "https://app.example/api/unsubscribe?s=1&t=2",
    });
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(
      (calls[0].init.headers as Record<string, string>).authorization,
    ).toBe("Bearer re_key");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.from).toBe('"מאפיית הכפר x" <shop@mail.example.co.il>');
    expect(body.reply_to).toBe("owner@bakery.co.il");
    expect(body.headers).toEqual({
      "List-Unsubscribe": "<https://app.example/api/unsubscribe?s=1&t=2>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it("keeps the configured sender when no name is given and reports Resend's reason on failure", async () => {
    const f = vi.fn(
      async () =>
        new Response('{"message":"The domain is not verified"}', {
          status: 403,
        }),
    );
    const p = new ResendEmailProvider(
      "re_key",
      "noreply@x.co.il",
      f as unknown as typeof fetch,
    );
    await expect(
      p.send({ to: "a@b.c", subject: "s", text: "t", html: "h" }),
    ).rejects.toThrow(
      'Resend HTTP 403: {"message":"The domain is not verified"}',
    );
    const body = JSON.parse(
      String(
        (f.mock.calls[0] as unknown[])[1] &&
          (f.mock.calls[0] as unknown as [string, RequestInit])[1].body,
      ),
    );
    expect(body.from).toBe("noreply@x.co.il");
    expect(body.reply_to).toBeUndefined();
    expect(body.headers).toBeUndefined();
  });

  it("parses addresses", () => {
    expect(addressOf("Shop <a@b.co>")).toBe("a@b.co");
    expect(addressOf("a@b.co")).toBe("a@b.co");
    expect(senderHeader("a@b.co", "  ")).toBe("a@b.co");
  });
});
