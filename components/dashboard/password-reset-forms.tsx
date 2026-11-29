"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { authClient } from "@/lib/auth/client";

const field = "w-full rounded-md border border-neutral-400 px-3 py-2";
const btn = "rounded-md bg-black px-4 py-2 text-white disabled:opacity-60";

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const parsed = z
      .string()
      .trim()
      .email("כתובת אימייל לא תקינה")
      .safeParse(new FormData(e.currentTarget).get("email"));
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setPending(true);
    const res = await authClient.requestPasswordReset({
      email: parsed.data,
      redirectTo: "/reset-password",
    });
    setPending(false);
    // Same answer whether or not the address has an account.
    if (res.error && res.error.status === 429)
      return setError("יותר מדי בקשות. נסו שוב בעוד כמה דקות.");
    setSent(true);
  }

  if (sent)
    return (
      <div
        className="mx-auto flex w-full max-w-sm flex-col gap-4"
        role="status"
      >
        <h1 className="text-2xl font-bold">בדקו את תיבת הדואר</h1>
        <p>
          אם הכתובת רשומה אצלנו, שלחנו אליה קישור לבחירת סיסמה חדשה. הקישור תקף
          לשעה. לא מוצאים? בדקו גם בתיקיית הספאם.
        </p>
        <a className="underline" href="/sign-in">
          חזרה להתחברות
        </a>
      </div>
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <h1 className="text-2xl font-bold">שכחתי סיסמה</h1>
      <p>נשלח אליכם קישור לבחירת סיסמה חדשה.</p>
      <label className="flex flex-col gap-1">
        אימייל
        <input
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          required
          className={field}
        />
      </label>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {error}
      </p>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "רגע..." : "שליחת קישור"}
      </button>
      <a className="underline" href="/sign-in">
        חזרה להתחברות
      </a>
    </form>
  );
}

const resetSchema = z
  .object({
    password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים").max(128),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "הסיסמאות לא תואמות",
  });

export function ResetPasswordForm({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const parsed = resetSchema.safeParse({
      password: fd.get("password"),
      confirm: fd.get("confirm"),
    });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setPending(true);
    const res = await authClient.resetPassword({
      newPassword: parsed.data.password,
      token,
    });
    setPending(false);
    if (res.error)
      return setError(
        "הקישור לא תקף או שפג תוקפו. בקשו קישור חדש מעמוד ״שכחתי סיסמה״.",
      );
    setDone(true);
  }

  if (done)
    return (
      <div
        className="mx-auto flex w-full max-w-sm flex-col gap-4"
        role="status"
      >
        <h1 className="text-2xl font-bold">הסיסמה עודכנה</h1>
        <p>מטעמי אבטחה התנתקנו מכל המכשירים. אפשר להתחבר עם הסיסמה החדשה.</p>
        <a className={`${btn} text-center`} href="/sign-in">
          להתחברות
        </a>
      </div>
    );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
    >
      <h1 className="text-2xl font-bold">בחירת סיסמה חדשה</h1>
      <label className="flex flex-col gap-1">
        סיסמה חדשה
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          required
          minLength={8}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1">
        אימות הסיסמה
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          required
          className={field}
        />
      </label>
      <p role="alert" aria-live="polite" className="min-h-6 text-red-700">
        {error}
      </p>
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "רגע..." : "שמירת הסיסמה"}
      </button>
    </form>
  );
}
