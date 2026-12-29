import { requirePlatformAdmin } from "@/lib/admin/auth";
import Link from "next/link";
import { connection } from "next/server";
import { Bot, Coins, PieChart, Workflow } from "lucide-react";
import { Card, Empty, PageHead, Stat } from "@/components/admin/ui";
import {
  AutomationBars,
  AutomationPie,
  SPLIT_LABEL,
  SPLIT_ORDER,
  splitPercents,
} from "@/components/charts/automation";
import { aiCostRates, platformAutomation } from "@/lib/chat/automation-stats";
import { formatAgorot } from "@/lib/catalog/money";

export const metadata = { title: "אוטומציה" };

const nf = new Intl.NumberFormat("he-IL");

export default async function AdminAutomation() {
  await requirePlatformAdmin();
  await connection(); // live platform data
  const a = await platformAutomation();
  const rates = aiCostRates();
  return (
    <>
      <PageHead
        title="אוטומציה — חוקים מול AI"
        description="מי סגר את הפניות בצ׳אט בכל החנויות, 30 הימים האחרונים. עלות ה-AI היא הערכה בלבד."
      />

      <div className="a-grid a-grid-4">
        <Stat
          label="נסגרו אוטומטית"
          value={`${a.automatedPct}%`}
          icon={PieChart}
          hint={`${nf.format(a.total)} תשובות מתויגות`}
        />
        <Stat
          label="נסגרו בחוקים"
          value={nf.format(a.totals.rule)}
          icon={Workflow}
          hint="אפס טוקנים"
        />
        <Stat
          label="טוקנים של AI"
          value={nf.format(a.tokens.input + a.tokens.output)}
          icon={Bot}
          hint={`קלט ${nf.format(a.tokens.input)} · פלט ${nf.format(a.tokens.output)}`}
        />
        <Stat
          label="עלות AI משוערת"
          value={formatAgorot(a.tokens.costAgorot)}
          icon={Coins}
          hint="הערכה — החיוב בפועל במסוף Anthropic"
        />
      </div>

      <div className="a-grid a-grid-2">
        <Card title="חלוקה כוללת">
          <AutomationPie values={a.totals} size={180} />
        </Card>
        <Card title="לפי יום">
          <AutomationBars days={a.days} />
        </Card>
      </div>

      <Card title="לפי חנות" pad={false}>
        {a.stores.length === 0 ? (
          <Empty
            icon={PieChart}
            title="עדיין אין תשובות מתויגות"
            hint="התיוג התחיל עם הנתב החדש; נתונים יופיעו עם ההודעות הבאות."
          />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <caption className="sr-only">
                חלוקת תשובות, טוקנים ועלות משוערת לפי חנות
              </caption>
              <thead>
                <tr>
                  <th scope="col">חנות</th>
                  {SPLIT_ORDER.map((k) => (
                    <th key={k} scope="col" className="a-end">
                      {SPLIT_LABEL[k]}
                    </th>
                  ))}
                  <th scope="col" className="a-end">
                    טוקנים
                  </th>
                  <th scope="col" className="a-end">
                    עלות משוערת
                  </th>
                </tr>
              </thead>
              <tbody>
                {a.stores.map((s) => {
                  const p = splitPercents(s.split);
                  return (
                    <tr key={s.storeId}>
                      <td>
                        <Link
                          href={`/admin/stores/${s.storeId}`}
                          className="a-link"
                          style={{ color: "var(--a-text)", fontWeight: 700 }}
                        >
                          {s.name}
                        </Link>
                        <small
                          className="a-muted"
                          dir="ltr"
                          style={{ display: "block", textAlign: "start" }}
                        >
                          {s.slug}
                        </small>
                      </td>
                      {SPLIT_ORDER.map((k) => (
                        <td key={k} className="a-end num">
                          {nf.format(s.split[k])}{" "}
                          <span className="a-muted">({p[k]}%)</span>
                        </td>
                      ))}
                      <td className="a-end num">
                        {nf.format(s.inputTokens + s.outputTokens)}
                      </td>
                      <td className="a-end num">
                        {formatAgorot(s.costAgorot)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="a-muted" style={{ fontSize: 13 }}>
        העלות מחושבת לפי {formatAgorot(rates.inputPerMTok)} למיליון טוקני קלט ו-
        {formatAgorot(rates.outputPerMTok)} למיליון טוקני פלט (ניתן לשנות במשתני
        הסביבה AI_COST_INPUT_AGOROT_PER_MTOK ו- AI_COST_OUTPUT_AGOROT_PER_MTOK).
        זו הערכה בלבד.
      </p>
    </>
  );
}
