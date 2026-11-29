import { Suspense } from "react";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getInvitation } from "@/lib/team/service";
import { ROLE_LABELS } from "@/lib/email/templates";
import { AcceptInvite } from "@/components/dashboard/accept-invite";

export const metadata = { title: "הזמנה לצוות | איקומרס.ישראל" };

type P = Promise<{ token: string }>;

async function Content({ params }: { params: P }) {
  const { token } = await params;
  const inv = await getInvitation(token);
  if (!inv || inv.state !== "open")
    return (
      <>
        <h1 className="text-2xl font-bold">ההזמנה לא תקפה</h1>
        <p role="alert">
          {inv?.state === "expired"
            ? "פג תוקף ההזמנה (7 ימים). בקשו מהחנות לשלוח הזמנה חדשה."
            : "הקישור לא תקף או שכבר השתמשו בו."}
        </p>
      </>
    );
  const session = await getSession();
  const next = encodeURIComponent(`/invite/${token}`);
  return (
    <>
      <h1 className="text-2xl font-bold">הוזמנת לצוות של {inv.storeName}</h1>
      <p>
        {inv.inviter ? `${inv.inviter} הזמין/ה אותך` : "הוזמנת"} בתפקיד{" "}
        <strong>{ROLE_LABELS[inv.role]}</strong>. ההזמנה נשלחה אל{" "}
        <span dir="ltr">{inv.email}</span>.
      </p>
      {session ? (
        session.user.email.toLowerCase() === inv.email ? (
          <AcceptInvite token={token} />
        ) : (
          <p role="alert">
            את/ה מחובר/ת כ-<span dir="ltr">{session.user.email}</span>. כדי
            להצטרף, התחברו עם החשבון של <span dir="ltr">{inv.email}</span>.
          </p>
        )
      ) : (
        <div className="flex flex-col gap-2">
          <p>כדי להצטרף צריך חשבון עם הכתובת הזו.</p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/sign-up?next=${next}`}
              className="rounded-md bg-neutral-900 px-5 py-2 font-semibold text-white"
            >
              יצירת חשבון
            </Link>
            <Link
              href={`/sign-in?next=${next}`}
              className="rounded-md border border-neutral-500 px-5 py-2"
            >
              כבר יש לי חשבון
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export default function Page({ params }: { params: P }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-6">
      <Suspense fallback={<p>טוען...</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
