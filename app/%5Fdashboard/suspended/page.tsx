import Link from "next/link";
import { AuthShell } from "@/components/auth/shell";

export const metadata = {
  title: "החנות מושעית | איקומרס.ישראל",
  robots: { index: false },
};

export default function SuspendedPage() {
  return (
    <AuthShell strip={false}>
      <h1 className="text-2xl font-bold">החנות הושעתה</h1>
      <p>
        הגישה לניהול החנות הזו הושהתה זמנית על ידי צוות הפלטפורמה. הנתונים שלכם
        שמורים. לבירורים ולהפעלה מחדש, פנו לתמיכה.
      </p>
      <Link href="/" className="underline">
        חזרה לחנויות שלי
      </Link>
    </AuthShell>
  );
}
