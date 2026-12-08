import { Suspense } from "react";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { VerifyEmailBanner } from "@/components/dashboard/verify-email-banner";
import { AuthShell } from "@/components/auth/shell";

export const metadata = { title: "אימות אימייל | איקומרס.ישראל" };

type SP = Promise<{ error?: string }>;

async function Content({ searchParams }: { searchParams: SP }) {
  const { error } = await searchParams;
  const session = await getSession();
  if (!error && session?.user.emailVerified)
    return (
      <div className="flex flex-col gap-4" role="status">
        <h1 className="text-2xl font-bold">האימייל אומת</h1>
        <p>תודה! כתובת האימייל {session.user.email} אושרה.</p>
        <Link className="underline" href="/">
          ללוח הבקרה
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">לא הצלחנו לאמת את האימייל</h1>
      <p role="alert">
        {error === "TOKEN_EXPIRED"
          ? "פג תוקף הקישור (24 שעות)."
          : "הקישור לא תקף או שכבר השתמשו בו."}
      </p>
      {session ? (
        <VerifyEmailBanner
          email={session.user.email}
          verified={session.user.emailVerified}
        />
      ) : (
        <a className="underline" href="/sign-in">
          התחברו כדי לקבל קישור חדש
        </a>
      )}
    </div>
  );
}

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <AuthShell>
      <Suspense fallback={<p>טוען...</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
