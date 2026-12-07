import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { isAdminClaimOpen } from "@/lib/admin/claim";
import { getSession } from "@/lib/auth/session";
import { ClaimAdminForm } from "@/components/dashboard/claim-admin-form";

export const metadata = { title: "הקמת מנהל | איקומרס.ישראל" };

async function Claim() {
  // Not configured, or an admin already exists: pretend the page isn't there.
  if (!(await isAdminClaimOpen())) notFound();
  if (!(await getSession())) redirect("/sign-in?next=%2Fclaim-admin");
  return (
    <main className="flex flex-1 items-center p-6">
      <ClaimAdminForm />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">טוען...</p>}>
      <Claim />
    </Suspense>
  );
}
