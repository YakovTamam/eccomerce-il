import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgePercent,
  MessageSquareText,
  Package,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import { ClaudeDemo } from "@/components/landing/chat";
import { HeroChat } from "@/components/landing/hero-chat";
import { LandingMotion } from "@/components/landing/motion";
import { CostCalculator } from "@/components/landing/calculator";
import { StoreSliders } from "@/components/landing/stores";
import { appOrigin } from "@/lib/payments";
import { publishedArticles } from "@/lib/articles";
import { FAQ } from "@/components/landing/faq";
import { platformJsonLd, serializeJsonLd } from "@/lib/seo/platform";
import "./landing.css";

type Style = CSSProperties & Record<`--${string}`, number>;
import { LogoMark } from "@/components/brand/logo-mark";

export const metadata: Metadata = {
  title: "הקמת חנות אינטרנטית שמנהלים בשיחה | איקומרס.ישראל",
  description:
    "הקמת חנות אינטרנטית בעברית לעסקים בישראל: סליקה, הזמנות בוואטסאפ ושיווק במקום אחד. Claude מכין עמודים, קופונים ומוצרים, ואתם מאשרים.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "חנות אינטרנטית שמנהלים בשיחה | איקומרס.ישראל",
    description: "חנות, הזמנות ושיווק במקום אחד. Claude מכין, אתם מאשרים.",
    locale: "he_IL",
    type: "website",
  },
};
export const viewport: Viewport = {
  themeColor: "#06050f",
  colorScheme: "dark",
};

export default function LandingPage() {
  const app = appOrigin();
  return (
    <div className="lp-root">
      <LandingMotion />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(platformJsonLd(FAQ)),
        }}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-black"
      >
        דלג לתוכן הראשי
      </a>

      <header className="lp-nav">
        <div className="lp-wrap">
          <div className="lp-nav-in">
            <Link href="/" className="lp-logo">
              <LogoMark size={40} className="lp-logo-svg" />
              איקומרס.ישראל
            </Link>
            <nav className="lp-links" aria-label="ראשי">
              <a href="#how">איך זה עובד</a>
              <a href="#claude">ניהול עם Claude</a>
              <a href="#faq">שאלות נפוצות</a>
            </nav>
            <div className="lp-nav-actions">
              <a className="lp-btn lp-btn-sm" href={`${app}/sign-in`}>
                כניסה
              </a>
              <a
                className="lp-btn lp-btn-primary lp-btn-sm"
                href={`${app}/sign-up`}
              >
                פתיחת חנות
              </a>
            </div>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="lp-hero" aria-labelledby="hero-title">
          <div className="lp-hero-grid">
            <div className="lp-copy">
              <span className="lp-pill lp-enter" style={{ "--i": 0 } as Style}>
                <Sparkles size={16} aria-hidden="true" />
                חדש: ניהול החנות בשיחה עם Claude
              </span>
              <h1 id="hero-title" className="lp-h1">
                <span className="lp-w" style={{ "--i": 1 } as Style}>
                  חנות
                </span>{" "}
                <span className="lp-w" style={{ "--i": 2 } as Style}>
                  אינטרנטית
                </span>{" "}
                <span className="lp-w" style={{ "--i": 3 } as Style}>
                  שמנהלים
                </span>{" "}
                <span className="lp-w" style={{ "--i": 4 } as Style}>
                  <span className="lp-grad">בשיחה</span>
                </span>
              </h1>
              <p className="lp-sub lp-enter" style={{ "--i": 5 } as Style}>
                חנות, הזמנות ושיווק במקום אחד. Claude מכין, אתם מאשרים.
              </p>
              <div className="lp-cta lp-enter" style={{ "--i": 6 } as Style}>
                <a
                  className="lp-btn lp-btn-primary lp-btn-lg"
                  href={`${app}/sign-up`}
                >
                  פתחו חנות
                  <ArrowLeft size={20} aria-hidden="true" />
                </a>
                <a className="lp-btn lp-btn-lg" href="#how">
                  ראו איך זה עובד
                </a>
              </div>
              <ul
                className="lp-trust lp-enter"
                style={{ "--i": 7 } as Style}
                aria-label="יתרונות"
              >
                <li>
                  <ShieldCheck size={18} aria-hidden="true" />
                  תשלום בדף מאובטח
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden="true" />
                  אישור לפני כל שינוי
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden="true" />
                  נגיש ובעברית מלאה
                </li>
              </ul>
            </div>
            <StoreSliders />
            <HeroChat />
          </div>
        </section>

        <section id="how" className="lp-section" aria-labelledby="how-title">
          <div className="lp-wrap">
            <div data-reveal="group">
              <p className="lp-eyebrow">איך זה עובד</p>
              <h2 id="how-title" className="lp-h2">
                שלושה צעדים, בלי סוכנות באמצע
              </h2>
              <p className="lp-lead">
                מתחילים בחנות, ממשיכים בשיחה, ומחליטים בעצמכם מה עולה לאוויר.
              </p>
            </div>
            <ol className="lp-steps" data-reveal="group">
              {[
                [
                  Rocket,
                  "פותחים חנות",
                  "שם, כתובת ומוצר ראשון. החנות מוכנה בעברית, מותאמת למובייל, עם תשלום בדף מאובטח.",
                ],
                [
                  MessageSquareText,
                  "מדברים עם Claude",
                  "עמודים, קופונים, מחירים, מוצרים ומלאי. מתארים מה רוצים, והוא מכין.",
                ],
                [
                  ShieldCheck,
                  "מאשרים ומוכרים",
                  "קוראים את הטיוטה, רואים תצוגה מקדימה ומאשרים. כל שינוי נשמר ביומן, ועמוד אפשר להחזיר לגרסה קודמת.",
                ],
              ].map(([Icon, title, text], i) => {
                const I = Icon as typeof Rocket;
                return (
                  <li key={title as string} className="lp-card">
                    <span className="lp-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="lp-ico">
                      <I size={26} aria-hidden="true" />
                    </span>
                    <h3>{title as string}</h3>
                    <p>{text as string}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section
          id="claude"
          className="lp-section"
          aria-labelledby="claude-title"
          style={{ paddingBlockStart: 24 }}
        >
          <div className="lp-wrap">
            <div className="lp-claude">
              <div data-reveal="group">
                <p className="lp-eyebrow">ניהול עם Claude</p>
                <h2 id="claude-title" className="lp-h2">
                  מה שעלה סוכנות, מבקשים בשיחה
                </h2>
                <p className="lp-lead">
                  דפי נחיתה, קופונים, עדכוני מחירים והעלאת מוצרים: מתארים,
                  מקבלים טיוטה, ומאשרים.
                </p>
                <ul className="lp-points" data-reveal="group">
                  {[
                    [
                      BadgePercent,
                      "פחות תשלום על עבודה חוזרת",
                      "מבצעים, דפים וקופונים נבנים בשיחה, לא בהזמנת עבודה.",
                    ],
                    [
                      Package,
                      "מוצרים ומלאי בלי עבודת קלדנות",
                      "מעדכנים מחירים, בודקים מה אזל ורואים סיכום מכירות, בכתב.",
                    ],
                    [
                      Wallet,
                      "שליטה מלאה בהוצאה ובתוכן",
                      "שום דבר לא עולה לאוויר בלי אישור, ואפשר לנתק את החיבור בכל רגע.",
                    ],
                  ].map(([Icon, title, text]) => {
                    const I = Icon as typeof Store;
                    return (
                      <li key={title as string}>
                        <span className="lp-ico">
                          <I size={22} aria-hidden="true" />
                        </span>
                        <span>
                          <b>{title as string}</b>
                          <span>{text as string}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <ClaudeDemo />
            </div>
            <CostCalculator />
          </div>
        </section>

        <section
          id="faq"
          className="lp-section"
          aria-labelledby="faq-title"
          style={{ paddingBlockStart: 24 }}
        >
          <div className="lp-wrap">
            <div data-reveal="group">
              <p className="lp-eyebrow">שאלות נפוצות</p>
              <h2 id="faq-title" className="lp-h2">
                כל מה ששואלים לפני שמתחילים
              </h2>
            </div>
            <div className="lp-faq" data-reveal="group">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus size={22} aria-hidden="true" />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>

            <div className="lp-final" data-reveal>
              <h2>
                מוכנים <span className="lp-grad">לדבר</span> עם החנות?
              </h2>
              <p>פותחים חנות, מחברים את Claude, ומתחילים לנהל בשיחה.</p>
              <a
                className="lp-btn lp-btn-primary lp-btn-lg"
                href={`${app}/sign-up`}
              >
                פתחו חנות
                <ArrowLeft size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-wrap lp-footer">
        <span className="lp-logo" style={{ fontSize: 17 }}>
          <LogoMark size={30} className="lp-logo-svg" />
          איקומרס.ישראל
        </span>
        <span>© איקומרס.ישראל · חנויות, הזמנות ושיווק בעברית</span>
        <nav aria-label="מידע משפטי" className="lp-legal">
          {publishedArticles().length > 0 && (
            <Link href="/guides">מדריכים</Link>
          )}
          <Link href="/accessibility">הצהרת נגישות</Link>
          <Link href="/privacy">מדיניות פרטיות</Link>
        </nav>
      </footer>
    </div>
  );
}
