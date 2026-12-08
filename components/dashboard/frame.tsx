import Link from "next/link";
import { Store } from "lucide-react";
import "@/app/(marketing)/landing.css";
import "./dash.css";

/** Dark merchant-console frame: aurora background + sticky top bar. Used by the dashboard home and store layout. */
export function DashFrame({
  children,
  crumb,
  external,
}: {
  children: React.ReactNode;
  crumb?: React.ReactNode;
  external?: React.ReactNode;
}) {
  return (
    <div className="lp-root dk">
      <div className="dk-glow" aria-hidden="true" />
      <header className="dk-top">
        <Link href="/" className="dk-brand">
          <Store size={22} aria-hidden="true" />
          <span>איקומרס.ישראל</span>
        </Link>
        {crumb && <span className="dk-crumb">{crumb}</span>}
        <span className="dk-spacer" />
        {external}
      </header>
      {children}
    </div>
  );
}
