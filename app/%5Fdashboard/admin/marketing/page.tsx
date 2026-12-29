import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, Megaphone } from "lucide-react";
import { Card, cx, Empty, PageHead } from "@/components/admin/ui";
import {
  GoalSwatch,
  PostChip,
  shortDate,
  StatusBadge,
} from "@/components/admin/marketing-ui";
import { ImportCalendarForm } from "@/components/admin/marketing-forms";
import { listCalendarFiles } from "@/lib/marketing/calendar/files";
import {
  filterSchema,
  listCampaigns,
  listPosts,
  summarize,
  weekGrid,
  type MarketingPost,
} from "@/lib/marketing/calendar/queries";
import {
  CHANNEL_LABELS,
  CHANNELS,
  GOAL_LABELS,
  GOALS,
  STATUSES,
} from "@/lib/marketing/calendar/schemas";
import { requirePlatformAdmin } from "@/lib/admin/auth";

export const metadata = { title: "שיווק" };

const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const nf = new Intl.NumberFormat("he-IL");

export default async function MarketingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePlatformAdmin();
  await connection(); // live platform data + calendar files on disk: request time only
  const raw = await searchParams;
  const f = filterSchema.parse(
    Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
    ),
  );
  const [files, campaigns] = await Promise.all([
    listCalendarFiles(),
    listCampaigns(),
  ]);
  const campaign =
    f.campaign && campaigns.includes(f.campaign) ? f.campaign : campaigns[0];
  const all = campaign ? await listPosts({ campaign }) : [];
  const posts = all.filter(
    (p) =>
      (!f.channel || p.channel === f.channel) && (!f.goal || p.goal === f.goal),
  );
  const s = summarize(all);
  const grid = weekGrid(posts);
  const byWeek = new Map<number, MarketingPost[]>();
  for (const p of posts) byWeek.set(p.week, [...(byWeek.get(p.week) ?? []), p]);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = {
      campaign: campaign === campaigns[0] ? undefined : campaign,
      channel: f.channel,
      goal: f.goal,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const q = p.toString();
    return `/admin/marketing${q ? `?${q}` : ""}`;
  };
  const segment = (
    label: string,
    key: "channel" | "goal" | "campaign",
    options: { value?: string; label: string }[],
    current?: string,
  ) => (
    <nav className="a-segment m-segment" aria-label={label}>
      {options.map((o) => (
        <Link
          key={o.value ?? "all"}
          href={href({ [key]: o.value })}
          aria-current={current === o.value ? "true" : undefined}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      <PageHead
        title="שיווק"
        description="לוח התוכן של הפלטפורמה: מה מתפרסם, איפה, ולמה. לחיצה על פוסט פותחת עריכה."
      />

      <Card title="ייבוא תוכנית">
        <ImportCalendarForm files={files} />
        <p className="a-muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
          הייבוא מעדכן פוסטים בטיוטה לפי המזהה שלהם. פוסטים שכבר אושרו, תוזמנו
          או פורסמו לא משתנים, אלא אם מסמנים דריסה.
        </p>
      </Card>

      {!campaign ? (
        <Card>
          <Empty
            icon={Megaphone}
            title="עדיין אין תוכנית תוכן"
            hint="בחרו קובץ תוכנית למעלה ולחצו ״ייבוא תוכנית״."
          />
        </Card>
      ) : (
        <>
          <div className="m-filters">
            {campaigns.length > 1 &&
              segment(
                "בחירת תוכנית",
                "campaign",
                campaigns.map((c) => ({ value: c, label: c })),
                campaign,
              )}
            {segment(
              "סינון לפי ערוץ",
              "channel",
              [
                { label: "כל הערוצים" },
                ...CHANNELS.map((c) => ({
                  value: c,
                  label: CHANNEL_LABELS[c],
                })),
              ],
              f.channel,
            )}
            {segment(
              "סינון לפי מטרה",
              "goal",
              [
                { label: "כל המטרות" },
                ...GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] })),
              ],
              f.goal,
            )}
          </div>

          <div className="a-grid a-grid-3 m-summary">
            <Card title={`מטרות (${s.total} פוסטים)`}>
              <ul className="m-counts">
                {GOALS.map((g) => (
                  <li key={g}>
                    <GoalSwatch goal={g} />
                    <b className="num">{s.byGoal[g]}</b>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="סטטוס">
              <ul className="m-counts">
                {STATUSES.map((st) => (
                  <li key={st}>
                    <StatusBadge status={st} />
                    <b className="num">{s.byStatus[st]}</b>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="יעדי מדדים">
              <ul className="m-counts">
                {s.metrics.map((m) => (
                  <li key={m.name}>
                    <span>
                      {m.name}{" "}
                      <small className="a-muted">({m.posts} פוסטים)</small>
                    </span>
                    <span className="num">
                      <b>{nf.format(m.actual)}</b>
                      <span className="a-muted"> / {nf.format(m.target)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card
            title={`לוח תוכן · ${campaign}`}
            action={
              <div className="m-legend" aria-label="מקרא צבעים">
                {GOALS.map((g) => (
                  <GoalSwatch key={g} goal={g} />
                ))}
              </div>
            }
          >
            {posts.length === 0 ? (
              <Empty icon={CalendarDays} title="אין פוסטים שמתאימים לסינון" />
            ) : (
              <>
                <div className="m-cal-wrap">
                  <table className="m-cal">
                    <caption className="sr-only">
                      לוח תוכן לפי שבועות וימים
                    </caption>
                    <thead>
                      <tr>
                        <td />
                        {DAYS.map((d) => (
                          <th key={d} scope="col">
                            {d}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {grid.map((w) => (
                        <tr key={w.index}>
                          <th scope="row">
                            שבוע {w.index}
                            <small>
                              {shortDate(w.days[0].date)}–
                              {shortDate(w.days[6].date)}
                            </small>
                          </th>
                          {w.days.map((d) => (
                            <td
                              key={d.date}
                              className={cx(d.posts.length === 0 && "m-empty")}
                            >
                              <span className="m-date">
                                {shortDate(d.date)}
                              </span>
                              {d.posts.length > 0 && (
                                <ul>
                                  {d.posts.map((p) => (
                                    <li key={p.id}>
                                      <PostChip post={p} />
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="m-weeks">
                  {[...byWeek.entries()]
                    .sort(([a], [b]) => a - b)
                    .map(([week, ps]) => (
                      <section key={week} aria-labelledby={`wk-${week}`}>
                        <h3 id={`wk-${week}`}>שבוע {week}</h3>
                        <ul>
                          {ps.map((p) => (
                            <li key={p.id}>
                              <span className="m-date">
                                {
                                  DAYS[
                                    new Date(`${p.date}T00:00:00Z`).getUTCDay()
                                  ]
                                }{" "}
                                {shortDate(p.date)}
                              </span>
                              <PostChip post={p} />
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </>
  );
}
