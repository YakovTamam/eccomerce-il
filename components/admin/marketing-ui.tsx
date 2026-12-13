import Link from "next/link";
import {
  Briefcase,
  Camera,
  Store,
  Eye,
  ShieldCheck,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Badge, type Tone } from "@/components/admin/ui";
import {
  CHANNEL_LABELS,
  GOAL_LABELS,
  STATUS_LABELS,
  type Channel,
  type Goal,
  type PostStatus,
} from "@/lib/marketing/calendar/schemas";
import type { MarketingPost } from "@/lib/marketing/calendar/queries";

/** Shared pieces of the platform marketing calendar (ADR 0027). Server components. */

export const CHANNEL_ICON: Record<Channel, LucideIcon> = {
  brand: Store,
  instagram: Camera,
  facebook_groups: Users,
  linkedin: Briefcase,
};
// Goal is shown by color AND icon AND (screen-reader) text, never by color alone (WCAG 1.4.1).
export const GOAL_ICON: Record<Goal, LucideIcon> = {
  exposure: Eye,
  trust: ShieldCheck,
  leads: Target,
};
const STATUS_TONE: Record<PostStatus, Tone> = {
  draft: "neutral",
  approved: "accent",
  scheduled: "warning",
  published: "success",
};

export const StatusBadge = ({ status }: { status: PostStatus }) => (
  <Badge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</Badge>
);

export function GoalSwatch({ goal }: { goal: Goal }) {
  const Icon = GOAL_ICON[goal];
  return (
    <span className="m-swatch" data-goal={goal}>
      <Icon size={14} aria-hidden="true" />
      {GOAL_LABELS[goal]}
    </span>
  );
}

export function PostChip({ post }: { post: MarketingPost }) {
  const Ch = CHANNEL_ICON[post.channel];
  const G = GOAL_ICON[post.goal];
  return (
    <Link
      href={`/admin/marketing/${post.id}`}
      className="m-chip"
      data-goal={post.goal}
    >
      <span className="m-chip-icons" aria-hidden="true">
        <Ch size={14} />
        <G size={14} />
      </span>
      <span className="m-chip-title">{post.title}</span>
      <span className="sr-only">
        {" "}
        · {CHANNEL_LABELS[post.channel]} · מטרה: {GOAL_LABELS[post.goal]} ·
        סטטוס:
      </span>
      <StatusBadge status={post.status} />
    </Link>
  );
}

/** "2026-12-20" → "20.12" (plain string math: no time zone shifts). */
export const shortDate = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;
