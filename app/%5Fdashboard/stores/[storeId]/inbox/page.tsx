import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { listConversations } from "@/lib/chat/service";
import { connectedChannels } from "@/lib/chat/channels-status";
import { InboxList } from "@/components/dashboard/inbox-list";
import { AutoRefresh, ChatSimulator } from "@/components/dashboard/chat";

export const metadata = { title: "שיחות | איקומרס.ישראל" };

export default async function InboxPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const rows = await listConversations(storeId);
  const channels = await connectedChannels(storeId);
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">שיחות</h1>
      <p className="text-neutral-700">
        כל השיחות מוואטסאפ ומטלגרם במקום אחד. הסוכן עונה ומקבל הזמנות; שיחות
        שסומנו &quot;ממתין לצוות&quot; מחכות לכם.
      </p>
      <AutoRefresh />
      <InboxList base={`/stores/${storeId}`} rows={rows} />
      {process.env.NODE_ENV !== "production" && (
        <ChatSimulator storeId={storeId} channels={channels} />
      )}
    </main>
  );
}
