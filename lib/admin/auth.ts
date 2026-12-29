import { cache } from "react";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

const platformUser = cache(async (id: string) => {
  const [u] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.platformRole,
    })
    .from(users)
    .where(eq(users.id, id));
  return u;
});

/** Only decides whether to show a link to the admin area; every admin page still checks for itself. */
export const isPlatformAdmin = async (userId: string) =>
  (await platformUser(userId))?.role === "admin";

/**
 * Platform admins are users with users.platform_role = 'admin', granted either out-of-band
 * (`pnpm admin:grant <email>`) or once via the setup-token page (`/claim-admin`, see
 * lib/admin/claim.ts). Email allow-lists are deliberately NOT used: anyone could register an
 * admin's address first, and mail may not even be configured.
 *
 * Call it in EVERY admin page and route, not only in the layout: Next renders a page alongside its
 * layout, so a guard in the layout alone still sends the page's content to a signed-out visitor.
 */
export async function requirePlatformAdmin() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Fadmin");
  const u = await platformUser(session.user.id);
  if (u?.role !== "admin") notFound(); // do not reveal that an admin area exists
  return { id: u.id, name: u.name, email: u.email };
}
