import Link from "next/link";
import { StoreStrip } from "@/components/landing/stores";
import "@/app/(marketing)/landing.css";
import "./shell.css";
import { LogoMark } from "@/components/brand/logo-mark";

/**
 * Shared frame for the signed-out / one-off dashboard pages (sign-in, sign-up, reset, invite...).
 * Dark aurora background, a tilted glass card, and the tilted store sliders underneath,
 * matching the landing page. Pass `strip={false}` for pages that should stay quiet.
 */
export function AuthShell({
  children,
  strip = true,
  wide = false,
}: {
  children: React.ReactNode;
  strip?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="lp-root au-root">
      <div className="au-glow" aria-hidden="true" />
      <main className="au-main">
        <Link href="/" className="au-logo">
          <LogoMark size={30} />
          <span>איקומרס.ישראל</span>
        </Link>
        <div className="au-tilt">
          <div className="au-card" data-wide={wide || undefined}>
            {children}
          </div>
        </div>
      </main>
      {strip && <StoreStrip />}
    </div>
  );
}
