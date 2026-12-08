import { Suspense } from "react";
import { AuthForm } from "@/components/dashboard/auth-form";
import { AuthShell } from "@/components/auth/shell";

export const metadata = { title: "התחברות | איקומרס.ישראל" };

async function Form({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthForm mode="sign-in" next={next} />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <AuthShell>
      <Suspense fallback={<p>טוען...</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
