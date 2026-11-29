import { ForgotPasswordForm } from "@/components/dashboard/password-reset-forms";

export const metadata = { title: "שכחתי סיסמה | איקומרס.ישראל" };

export default function Page() {
  return (
    <main className="flex flex-1 items-center p-6">
      <ForgotPasswordForm />
    </main>
  );
}
