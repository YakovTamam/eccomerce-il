import { Suspense } from "react";
import { AuthShell } from "@/components/auth/shell";
import { AuthForm } from "@/components/dashboard/auth-form";

export const metadata = { title: "הרשמה | איקומרס.ישראל" };

async function Form({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthForm mode="sign-up" next={next} />;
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
