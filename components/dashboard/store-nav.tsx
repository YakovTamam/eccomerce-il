"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Sparkles,
  CreditCard,
  FileText,
  History,
  Home,
  LayoutList,
  MessageCircle,
  Megaphone,
  Package,
  Palette,
  PieChart,
  PenLine,
  Percent,
  Radio,
  Scale,
  Truck,
  Users,
  UsersRound,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

type Item = { path: string; label: string; icon: LucideIcon; badge?: number };

export function StoreNav({
  storeId,
  pendingDrafts,
  unreadChats,
}: {
  storeId: string;
  pendingDrafts: number;
  unreadChats: number;
}) {
  const pathname = usePathname();
  const base = `/stores/${storeId}`;
  const groups: { title: string; items: Item[] }[] = [
    {
      title: "החנות",
      items: [
        { path: "", label: "ראשי", icon: Home },
        { path: "products", label: "מוצרים", icon: Package },
        { path: "categories", label: "קטגוריות", icon: LayoutList },
        { path: "orders", label: "הזמנות", icon: ShoppingBag },
        { path: "customers", label: "לקוחות", icon: Users },
      ],
    },
    {
      title: "תוכן ושיווק",
      items: [
        { path: "pages", label: "עמודים", icon: FileText },
        { path: "design", label: "עיצוב", icon: Palette },
        { path: "discounts", label: "קופונים", icon: Percent },
        { path: "marketing", label: "שיווק", icon: Megaphone },
        {
          path: "drafts",
          label: "טיוטות",
          icon: PenLine,
          badge: pendingDrafts,
        },
      ],
    },
    {
      title: "שיחות",
      items: [
        {
          path: "inbox",
          label: "שיחות",
          icon: MessageCircle,
          badge: unreadChats,
        },
        { path: "automation", label: "אוטומציה", icon: PieChart },
        { path: "channels", label: "ערוצי צ׳אט", icon: Radio },
        { path: "assistant", label: "העוזר החכם", icon: Sparkles },
        { path: "claude", label: "חיבור ל-Claude", icon: Bot },
        { path: "audit", label: "יומן שינויים", icon: History },
      ],
    },
    {
      title: "הגדרות",
      items: [
        { path: "shipping", label: "משלוח", icon: Truck },
        { path: "payments", label: "תשלומים", icon: CreditCard },
        { path: "team", label: "צוות", icon: UsersRound },
        { path: "legal", label: "מדיניות ונגישות", icon: Scale },
      ],
    },
  ];
  return (
    <nav aria-label="ניהול החנות" className="dk-side">
      {groups.map((g) => (
        <div key={g.title} className="dk-group">
          <h2>{g.title}</h2>
          {g.items.map(({ path, label, icon: Icon, badge }) => {
            const href = path ? `${base}/${path}` : base;
            const active = path ? pathname.startsWith(href) : pathname === base;
            return (
              <Link
                key={path || "home"}
                href={href}
                aria-current={active ? "page" : undefined}
                className="dk-link"
              >
                <Icon size={18} aria-hidden="true" />
                {label}
                {badge ? (
                  <span className="dk-badge">
                    {badge}
                    <span className="sr-only"> ממתינים</span>
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
