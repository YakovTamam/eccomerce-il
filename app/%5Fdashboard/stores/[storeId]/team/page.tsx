import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { canManage, listTeam, type Role } from "@/lib/team/service";
import { InviteForm, MemberControls } from "@/components/dashboard/team";
import { revokeInviteAction } from "../team-actions";

export const metadata = { title: "צוות | איקומרס.ישראל" };

const LABELS: Record<Role, string> = {
  owner: "בעלים",
  admin: "מנהל/ת",
  staff: "עובד/ת",
};
const ALL: Role[] = ["owner", "admin", "staff"];
const fmt = (d: Date) =>
  d.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });

export default async function TeamPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  const { user, role } = await requireStoreAccess(storeId);
  const me = role as Role;
  const team = await listTeam(storeId);
  const inviteRoles = (["admin", "staff"] as const).filter((r) =>
    canManage(me, r),
  );

  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-2xl font-bold">צוות</h1>
      <dl className="grid max-w-3xl gap-1 text-sm text-neutral-800 sm:grid-cols-3">
        <div>
          <dt className="font-semibold">בעלים</dt>
          <dd>הכול, כולל צוות, סליקה ובעלות.</dd>
        </div>
        <div>
          <dt className="font-semibold">מנהל/ת</dt>
          <dd>הכול חוץ משינוי בעלים ומנהלים. מזמין/ה עובדים.</dd>
        </div>
        <div>
          <dt className="font-semibold">עובד/ת</dt>
          <dd>הזמנות, מוצרים ושיחות. בלי סליקה, צוות והגדרות משפטיות.</dd>
        </div>
      </dl>

      <section aria-labelledby="members-h" className="flex flex-col gap-3">
        <h2 id="members-h" className="text-xl font-semibold">
          חברי הצוות ({team.members.length})
        </h2>
        <ul className="flex max-w-3xl flex-col divide-y divide-neutral-200 rounded-md border border-neutral-300">
          {team.members.map((m) => {
            const isSelf = m.userId === user.id;
            const assignable = canManage(me, m.role)
              ? ALL.filter((r) => canManage(me, r))
              : [];
            return (
              <li
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-3 p-3"
              >
                <div>
                  <p className="font-semibold">
                    {m.name}{" "}
                    {isSelf && <span className="text-neutral-600">(את/ה)</span>}
                  </p>
                  <p className="text-sm text-neutral-700">
                    <span dir="ltr">{m.email}</span> · {LABELS[m.role]}
                  </p>
                </div>
                <MemberControls
                  storeId={storeId}
                  userId={m.userId}
                  name={m.name}
                  role={m.role}
                  assignable={isSelf ? [] : assignable}
                  canRemove={isSelf || canManage(me, m.role)}
                  isSelf={isSelf}
                />
              </li>
            );
          })}
        </ul>
      </section>

      {inviteRoles.length > 0 && (
        <section
          aria-labelledby="invite-h"
          className="flex max-w-3xl flex-col gap-3"
        >
          <h2 id="invite-h" className="text-xl font-semibold">
            הזמנה לצוות
          </h2>
          <p>נשלח מייל עם קישור הצטרפות. הקישור תקף ל-7 ימים.</p>
          <InviteForm storeId={storeId} roles={[...inviteRoles]} />
          {team.invites.length > 0 && (
            <>
              <h3 className="font-semibold">הזמנות שמחכות</h3>
              <ul className="flex flex-col gap-2">
                {team.invites.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-3">
                    <span dir="ltr">{i.email}</span>
                    <span>· {LABELS[i.role]}</span>
                    <span className="text-sm text-neutral-700">
                      · בתוקף עד {fmt(i.expiresAt)}
                    </span>
                    {canManage(me, i.role) && (
                      <form action={revokeInviteAction}>
                        <input type="hidden" name="storeId" value={storeId} />
                        <input type="hidden" name="invitationId" value={i.id} />
                        <button
                          className="text-red-800 underline"
                          aria-label={`ביטול ההזמנה של ${i.email}`}
                        >
                          ביטול
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </main>
  );
}
