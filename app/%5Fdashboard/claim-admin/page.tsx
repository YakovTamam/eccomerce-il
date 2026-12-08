import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { isAdminClaimOpen } from "@/lib/admin/claim";
import { getSession } from "@/lib/auth/session";
import { ClaimAdminForm } from "@/components/dashboard/claim-admin-form";
import { AuthShell } from "@/components/auth/shell";

export const metadata = { title: "הקמת מנהל | איקומרס.ישראל" };

async function Claim() {
  // Not configured, or an admin already exists: pretend the page isn't there.
  if (!(await isAdminClaimOpen())) notFound();
  if (!(await getSession())) redirect("/sign-in?next=%2Fclaim-admin");
  return (
    <AuthShell strip={false}>
      <ClaimAdminForm />
    </AuthShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">טוען...</p>}>
      <Claim />
    </Suspense>
  );
}
