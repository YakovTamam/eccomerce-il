import { Suspense } from "react";
import Link from "next/link";
import { VerifyEmailBanner } from "@/components/dashboard/verify-email-banner";
import { requireStoreAccess } from "@/lib/auth/access";
import { pendingDraftCount } from "@/lib/drafts/service";
import { chatsNeedingAttention } from "@/lib/chat/service";
import { withStore } from "@/lib/db/with-store";
import { stores } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

async function Shell({
  params,
  children,
}: {
  params: Promise<{ storeId: string }>;
  children: React.ReactNode;
}) {
  const { storeId } = await params;
  const { user } = await requireStoreAccess(storeId);
  const [store] = await withStore(storeId, (tx) =>
    tx.select().from(stores).where(eq(stores.id, storeId)),
  );
  const pendingDrafts = await pendingDraftCount(storeId);
  const unreadChats = await chatsNeedingAttention(storeId);
  const base = `/stores/${storeId}`;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
        <Link href="/" className="underline">
          כל החנויות
        </Link>
        <strong className="text-lg">{store?.name}</strong>
        <nav aria-label="ניהול החנות" className="flex flex-wrap gap-4">
          {[
            ["", "ראשי"],
            ["products", "מוצרים"],
            ["categories", "קטגוריות"],
            ["orders", "הזמנות"],
            ["pages", "עמודים"],
            ["discounts", "קופונים"],
            ["marketing", "שיווק"],
            ["inbox", unreadChats > 0 ? `שיחות (${unreadChats})` : "שיחות"],
            ["channels", "ערוצי צ׳אט"],
            [
              "drafts",
              pendingDrafts > 0 ? `טיוטות (${pendingDrafts})` : "טיוטות",
            ],
            ["claude", "חיבור ל-Claude"],
            ["audit", "יומן שינויים"],
            ["shipping", "משלוח"],
            ["payments", "תשלומים"],
            ["design", "עיצוב"],
            ["domain", "דומיין"],
            ["customers", "לקוחות"],
            ["team", "צוות"],
            ["legal", "מדיניות ונגישות"],
          ].map(([path, label]) => (
            <Link
              key={path}
              href={path ? `${base}/${path}` : base}
              className="underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <VerifyEmailBanner email={user.email} verified={user.emailVerified} />
      {children}
    </div>
  );
}

export default function StoreLayout({
  params,
  children,
}: {
  params: Promise<{ storeId: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<p className="p-6">טוען...</p>}>
      <Shell params={params}>{children}</Shell>
    </Suspense>
  );
}
