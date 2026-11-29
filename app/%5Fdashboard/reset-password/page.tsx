import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/dashboard/password-reset-forms";

export const metadata = { title: "סיסמה חדשה | איקומרס.ישראל" };

type SP = Promise<{ token?: string; error?: string }>;

async function Content({ searchParams }: { searchParams: SP }) {
  const { token, error } = await searchParams;
  if (error || !token || !/^[\w-]{8,200}$/.test(token))
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4" role="alert">
        <h1 className="text-2xl font-bold">הקישור לא תקף</h1>
        <p>ייתכן שפג תוקפו (שעה) או שכבר השתמשו בו.</p>
        <a className="underline" href="/forgot-password">
          בקשת קישור חדש
        </a>
      </div>
    );
  return <ResetPasswordForm token={token} />;
}

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <main className="flex flex-1 items-center p-6">
      <Suspense fallback={<p>טוען...</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
