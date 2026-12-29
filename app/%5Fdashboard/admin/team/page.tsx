import { connection } from "next/server";
import { Bot, ListChecks } from "lucide-react";
import { Badge, Card, Empty, PageHead } from "@/components/admin/ui";
import { AGENTS, founderTasks, latestReport } from "@/lib/admin/team";
import { requirePlatformAdmin } from "@/lib/admin/auth";

export const metadata = { title: "צוות AI" };

export default async function TeamPage() {
  await requirePlatformAdmin();
  await connection(); // reads files at request time
  const [tasks, reports] = await Promise.all([
    founderTasks(),
    Promise.all(AGENTS.map((a) => latestReport(a.dir))),
  ]);
  const open = tasks.filter((t) => !t.done);
  return (
    <>
      <PageHead
        title="צוות AI"
        description="הסוכנים רצים מ-Claude Code. כאן רואים את הדוחות האחרונים שלהם ואת המשימות שלך. קריאה בלבד."
      />
      <Card title={`המשימות שלך (${open.length} פתוחות)`}>
        {open.length === 0 ? (
          <Empty icon={ListChecks} title="אין משימות פתוחות" />
        ) : (
          <ul style={{ paddingInlineStart: 20, display: "grid", gap: 6 }}>
            {open.map((t) => (
              <li key={t.text}>{t.text}</li>
            ))}
          </ul>
        )}
      </Card>
      <div style={{ display: "grid", gap: 16, marginBlockStart: 16 }}>
        {AGENTS.map((a, i) => {
          const r = reports[i];
          return (
            <Card key={a.id} title={`${a.name} · ${a.role}`}>
              <p style={{ marginBlockEnd: 8 }}>
                <Badge tone="accent" icon={Bot}>
                  <bdi dir="ltr">{a.command}</bdi>
                </Badge>
              </p>
              {r ? (
                <details>
                  <summary>
                    דוח אחרון: <bdi dir="ltr">{r.file}</bdi>
                  </summary>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      font: "inherit",
                      marginBlockStart: 8,
                    }}
                  >
                    {r.text}
                  </pre>
                </details>
              ) : (
                <p>עדיין אין דוח. להריץ את הסוכן מ-Claude Code.</p>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
