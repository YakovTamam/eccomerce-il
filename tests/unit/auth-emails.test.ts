import { afterEach, describe, expect, it, vi } from "vitest";
import { passwordResetEmail, verifyEmailEmail } from "@/lib/email/templates";
import { sendAuthEmail } from "@/lib/auth/emails";

afterEach(() => vi.unstubAllGlobals());

describe("auth e-mails", () => {
  it("carry the link and escape the user's name", () => {
    const m = passwordResetEmail(
      "a@example.com",
      "<b>דנה</b>",
      "http://app.localhost:3000/api/auth/reset-password/t0k?callbackURL=%2Freset-password",
    );
    expect(m.subject).toContain("איפוס סיסמה");
    expect(m.text).toContain("/api/auth/reset-password/t0k");
    expect(m.text).toContain("תקף לשעה");
    expect(m.html).toContain("&lt;b&gt;דנה&lt;/b&gt;");
    expect(m.html).not.toContain("<b>דנה");
    const v = verifyEmailEmail(
      "a@example.com",
      "דנה",
      "http://x/verify?token=1&callbackURL=%2F",
    );
    expect(v.html).toContain(
      'href="http://x/verify?token=1&amp;callbackURL=%2F"',
    );
  });

  it("never throws when the mail provider fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("down", { status: 503 })),
    );
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      sendAuthEmail(
        "password_reset",
        passwordResetEmail("a@example.com", "x", "http://x"),
      ),
    ).resolves.toBeUndefined();
    vi.unstubAllEnvs();
    err.mockRestore();
  });
});
