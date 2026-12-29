import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ExternalLink, MonitorPlay, Settings, ShieldCheck } from "lucide-react";
import { DashFrame } from "@/components/dashboard/frame";
import { VerifyEmailBanner } from "@/components/dashboard/verify-email-banner";
import { CreateStoreForm } from "@/components/dashboard/create-store-form";
import { isPlatformAdmin } from "@/lib/admin/auth";
import { getSession } from "@/lib/auth/session";
import { listStoresForUser } from "@/lib/tenancy/stores";

export const metadata = { title: "לוח בקרה | איקומרס.ישראל" };

async function Dashboard() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const host = (await headers()).get("host") ?? "";
  const rootHost = host.replace(/^app\./, "");
  const proto = rootHost.startsWith("localhost") ? "http" : "https";
  const [myStores, admin] = await Promise.all([
    listStoresForUser(session.user.id),
    isPlatformAdmin(session.user.id),
  ]);

  return (
    <DashFrame>
      <main className="dk-page">
        <div>
          <h1 className="dk-hello">
            שלום, <span>{session.user.name}</span>
          </h1>
          <p className="dk-sub">
            {myStores.length === 0
              ? "בואו נקים את החנות הראשונה שלכם."
              : "בחרו חנות לניהול, או פתחו חנות חדשה."}
          </p>
        </div>
        {admin && (
          <nav className="dk-actions" aria-label="ניהול הפלטפורמה">
            <a className="dk-btn" data-primary href="/admin/demos">
              <MonitorPlay size={16} aria-hidden="true" />
              אתרי דמו
            </a>
            <a className="dk-btn" href="/admin">
              <ShieldCheck size={16} aria-hidden="true" />
              ניהול הפלטפורמה
            </a>
          </nav>
        )}
        <VerifyEmailBanner
          email={session.user.email}
          verified={session.user.emailVerified}
        />
        {myStores.length > 0 && (
          <section aria-labelledby="stores-h" className="flex flex-col gap-4">
            <h2 id="stores-h" className="text-xl font-bold">
              החנויות שלי
            </h2>
            <ul className="dk-grid">
              {myStores.map((s) => (
                <li key={s.id}>
                  <div className="dk-store">
                    <div>
                      <div className="dk-store-name">{s.name}</div>
                      <div className="dk-store-slug">{s.slug}</div>
                    </div>
                    <div className="dk-actions">
                      <a
                        className="dk-btn"
                        data-primary
                        href={`/stores/${s.id}`}
                      >
                        <Settings size={16} aria-hidden="true" />
                        ניהול
                      </a>
                      <a
                        className="dk-btn"
                        href={`${proto}://${s.slug}.${rootHost}`}
                      >
                        <ExternalLink size={16} aria-hidden="true" />
                        צפייה בחנות
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="new-h" className="dk-card dk-main">
          <h2 id="new-h" className="mb-4 text-xl font-bold">
            חנות חדשה
          </h2>
          <CreateStoreForm rootHost={rootHost} />
        </section>
      </main>
    </DashFrame>
  );
}

export default function AppHome() {
  return (
    <Suspense fallback={<p className="p-6">טוען...</p>}>
      <Dashboard />
    </Suspense>
  );
}
