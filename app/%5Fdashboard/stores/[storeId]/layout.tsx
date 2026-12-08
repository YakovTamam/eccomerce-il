import { Suspense } from "react";
import Link from "next/link";
import { DashFrame } from "@/components/dashboard/frame";
import { StoreNav } from "@/components/dashboard/store-nav";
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
  return (
    <DashFrame
      crumb={
        <>
          <Link href="/">כל החנויות</Link>
          <span aria-hidden="true">/</span>
          <strong>{store?.name}</strong>
        </>
      }
    >
      <div className="dk-body">
        <StoreNav
          storeId={storeId}
          pendingDrafts={pendingDrafts}
          unreadChats={unreadChats}
        />
        <div className="dk-main">
          <VerifyEmailBanner email={user.email} verified={user.emailVerified} />
          {children}
        </div>
      </div>
    </DashFrame>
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
