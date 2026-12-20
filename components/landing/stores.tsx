import Image from "next/image";
import { ShoppingCart } from "lucide-react";

type Store = {
  name: string;
  accent: string;
  /** Screenshot of a real demo storefront (lib/demo/stores.ts), 640×483. */
  image: { src: string; alt: string };
};

const shot = (slug: string, n: 1 | 2) => `/landing/store-${slug}-${n}.webp`;

// The example stores that really exist on the platform (lib/demo/stores.ts): their home page and their
// product grid. Replace with consenting merchants' stores once there are some.
const STORES: Store[] = [
  {
    name: "נגה תכשיטים",
    accent: "#c9a227",
    image: {
      src: shot("noga-jewelry", 1),
      alt: "חנות לדוגמה, נגה תכשיטים: דף הבית עם צילום של אישה עונדת שרשרת זהב",
    },
  },
  {
    name: "מאפיית הכפר",
    accent: "#d97706",
    image: {
      src: shot("kfar-bakery", 2),
      alt: "חנות לדוגמה, מאפיית הכפר: רשת מוצרים של חלות ולחמים עם מחירים",
    },
  },
  {
    name: "דרום",
    accent: "#f97316",
    image: {
      src: shot("darom-street", 1),
      alt: "חנות לדוגמה, דרום: דף הבית של מותג בגדי רחוב עם שלושה צעירים על גג",
    },
  },
  {
    name: "בוטיק נועה",
    accent: "#e11d48",
    image: {
      src: shot("noa-boutique", 2),
      alt: "חנות לדוגמה, בוטיק נועה: רשת שמלות ערב על בובות תצוגה",
    },
  },
  {
    name: "מאפיית הכפר",
    accent: "#d97706",
    image: {
      src: shot("kfar-bakery", 1),
      alt: "חנות לדוגמה, מאפיית הכפר: דף הבית עם אופה שמוציא חלות מהתנור",
    },
  },
  {
    name: "נגה תכשיטים",
    accent: "#c9a227",
    image: {
      src: shot("noga-jewelry", 2),
      alt: "חנות לדוגמה, נגה תכשיטים: רשת טבעות ושרשראות עם מחירים",
    },
  },
  {
    name: "בוטיק נועה",
    accent: "#e11d48",
    image: {
      src: shot("noa-boutique", 1),
      alt: "חנות לדוגמה, בוטיק נועה: דף הבית עם אישה בשמלת סאטן אדומה",
    },
  },
  {
    name: "דרום",
    accent: "#f97316",
    image: {
      src: shot("darom-street", 2),
      alt: "חנות לדוגמה, דרום: רשת קפוצ׳ונים וחולצות תלויים על קיר בטון",
    },
  },
];

function StoreCard({ s }: { s: Store }) {
  return (
    <div className="lp-store" style={{ ["--accent" as string]: s.accent }}>
      <div className="lp-store-top">
        <span>{s.name}</span>
        <span className="lp-dots">
          <i />
          <i />
          <ShoppingCart size={16} aria-hidden="true" />
        </span>
      </div>
      <Image
        className="lp-shot"
        src={s.image.src}
        alt={s.image.alt}
        width={640}
        height={483}
        sizes="(max-width: 640px) 200px, 240px"
      />
    </div>
  );
}

/**
 * Two rows of store cards, rotated 35° as one band, scrolling in opposite directions.
 * Decorative (aria-hidden); motion is off for prefers-reduced-motion (CSS).
 */
export function StoreSliders() {
  const rowA = [...STORES, ...STORES]; // each row = two identical sets → seamless -50% loop
  const rowB = [...STORES].reverse().flatMap((s) => [s]);
  const rowBFull = [...rowB, ...rowB];
  return (
    <div className="lp-stage">
      <div className="lp-band" aria-hidden="true">
        <div className="lp-row" data-dir="a">
          {[...rowA, ...rowA].map((s, i) => (
            <StoreCard key={`a${i}`} s={s} />
          ))}
        </div>
        <div className="lp-row" data-dir="b">
          {[...rowBFull, ...rowBFull].map((s, i) => (
            <StoreCard key={`b${i}`} s={s} />
          ))}
        </div>
      </div>
      <p className="sr-only">
        חנויות לדוגמה שנבנו בפלטפורמה: חנות תכשיטים, מאפייה, מותג בגדי רחוב
        ובוטיק שמלות ערב.
      </p>
    </div>
  );
}

/** Compact two-row slider for auth pages (decorative). Rows reuse the landing marquee animation. */
export function StoreStrip() {
  const a = [...STORES, ...STORES];
  const b = [...STORES].reverse();
  const b2 = [...b, ...b];
  return (
    <div className="au-strip" aria-hidden="true">
      <div className="lp-row" data-dir="a">
        {[...a, ...a].map((s, i) => (
          <StoreCard key={`a${i}`} s={s} />
        ))}
      </div>
      <div className="lp-row" data-dir="b">
        {[...b2, ...b2].map((s, i) => (
          <StoreCard key={`b${i}`} s={s} />
        ))}
      </div>
    </div>
  );
}
