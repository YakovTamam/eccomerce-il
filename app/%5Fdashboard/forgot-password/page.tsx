import { ForgotPasswordForm } from "@/components/dashboard/password-reset-forms";
import { AuthShell } from "@/components/auth/shell";

export const metadata = { title: "שכחתי סיסמה | איקומרס.ישראל" };

export default function Page() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
