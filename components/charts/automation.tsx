/**
 * Inline-SVG charts for the "rules vs AI" automation split (ADR 0025). Server components, no chart
 * library. Colours are mid-tones that keep ≥3:1 against both the dark merchant theme and the admin
 * light/dark themes; every chart has role="img", an aria-label and a visible legend with numbers,
 * so colour is never the only carrier of meaning.
 */

export type SplitKey = "rule" | "ai" | "human";
export type SplitValues = Record<SplitKey, number>;

export const SPLIT_ORDER: SplitKey[] = ["rule", "ai", "human"];
export const SPLIT_LABEL: Record<SplitKey, string> = {
  rule: "חוקים",
  ai: "בינה מלאכותית",
  human: "צוות העסק",
};
export const SPLIT_COLOR: Record<SplitKey, string> = {
  rule: "#0d9488", // teal
  ai: "#8b5cf6", // violet
  human: "#d97706", // amber
};

/**
 * Whole-number percentages that always sum to 100 (largest remainder), or all zeros when there is no
 * data. Pure — unit-tested.
 */
export function splitPercents(v: SplitValues): SplitValues {
  const total = v.rule + v.ai + v.human;
  if (total <= 0) return { rule: 0, ai: 0, human: 0 };
  const raw = SPLIT_ORDER.map((k) => ({ k, x: (v[k] / total) * 100 }));
  const out = { rule: 0, ai: 0, human: 0 } as SplitValues;
  let used = 0;
  for (const r of raw) {
    out[r.k] = Math.floor(r.x);
    used += out[r.k];
  }
  raw
    .sort((a, b) => b.x - Math.floor(b.x) - (a.x - Math.floor(a.x)))
    .slice(0, 100 - used)
    .forEach((r) => (out[r.k] += 1));
  return out;
}

/** Donut arcs as [start, end] fractions of the full circle, in SPLIT_ORDER, skipping empty slices. */
export function pieArcs(
  v: SplitValues,
): { key: SplitKey; from: number; to: number }[] {
  const total = v.rule + v.ai + v.human;
  if (total <= 0) return [];
  let at = 0;
  return SPLIT_ORDER.filter((k) => v[k] > 0).map((key) => {
    const from = at;
    at += v[key] / total;
    return { key, from, to: at };
  });
}

function arcPath(from: number, to: number, r: number, ri: number): string {
  const pt = (f: number, rad: number) => {
    const a = f * 2 * Math.PI - Math.PI / 2;
    return `${(50 + rad * Math.cos(a)).toFixed(3)} ${(50 + rad * Math.sin(a)).toFixed(3)}`;
  };
  const large = to - from > 0.5 ? 1 : 0;
  return [
    `M${pt(from, r)}`,
    `A${r} ${r} 0 ${large} 1 ${pt(to, r)}`,
    `L${pt(to, ri)}`,
    `A${ri} ${ri} 0 ${large} 0 ${pt(from, ri)}`,
    "Z",
  ].join(" ");
}

export function describeSplit(v: SplitValues): string {
  const p = splitPercents(v);
  const total = v.rule + v.ai + v.human;
  if (!total) return "אין עדיין תשובות מתויגות";
  return SPLIT_ORDER.map((k) => `${SPLIT_LABEL[k]} ${p[k]}% (${v[k]})`).join(
    ", ",
  );
}

export function AutomationPie({
  values,
  size = 160,
  title = "חלוקת תשובות לפי מי שסגר אותן",
  center,
}: {
  values: SplitValues;
  size?: number;
  title?: string;
  /** Big number in the hole (e.g. "82%"); defaults to the automated share. */
  center?: { value: string; label: string };
}) {
  const total = values.rule + values.ai + values.human;
  const p = splitPercents(values);
  const arcs = pieArcs(values);
  const c = center ?? {
    value: total ? `${p.rule + p.ai}%` : "—",
    label: "אוטומטי",
  };
  return (
    <div
      className="auto-pie"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 20,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        role="img"
        aria-label={`${title}: ${describeSplit(values)}`}
        style={{ flexShrink: 0 }}
      >
        {arcs.length === 0 ? (
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="16"
          />
        ) : arcs.length === 1 ? (
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={SPLIT_COLOR[arcs[0].key]}
            strokeWidth="16"
          />
        ) : (
          arcs.map((a) => (
            <path
              key={a.key}
              d={arcPath(a.from, a.to, 48, 32)}
              fill={SPLIT_COLOR[a.key]}
            />
          ))
        )}
        <text
          x="50"
          y="50"
          textAnchor="middle"
          fill="currentColor"
          style={{ fontSize: 17, fontWeight: 700 }}
        >
          {c.value}
        </text>
        <text
          x="50"
          y="63"
          textAnchor="middle"
          fill="currentColor"
          style={{ fontSize: 8, opacity: 0.7 }}
        >
          {c.label}
        </text>
      </svg>
      <ul
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          margin: 0,
          padding: 0,
          listStyle: "none",
        }}
      >
        {SPLIT_ORDER.map((k) => (
          <li key={k} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              aria-hidden="true"
              style={{
                inlineSize: 12,
                blockSize: 12,
                borderRadius: 3,
                background: SPLIT_COLOR[k],
                flexShrink: 0,
              }}
            />
            <span style={{ minInlineSize: 96 }}>{SPLIT_LABEL[k]}</span>
            <b style={{ fontVariantNumeric: "tabular-nums" }}>{p[k]}%</b>
            <span style={{ opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>
              ({values[k]})
            </span>
          </li>
        ))}
        {!total && (
          <li style={{ opacity: 0.75, fontSize: 14 }}>
            עדיין אין תשובות ב-30 הימים האחרונים.
          </li>
        )}
      </ul>
    </div>
  );
}

/** Daily stacked bars (oldest → newest, left to right like a time axis). */
export function AutomationBars({
  days,
  title = "תשובות ביום לפי מי שסגר אותן",
}: {
  days: { day: string; split: SplitValues }[];
  title?: string;
}) {
  const W = 600;
  const H = 160;
  const max = Math.max(
    1,
    ...days.map((d) => d.split.rule + d.split.ai + d.split.human),
  );
  const bw = W / Math.max(days.length, 1);
  const sum = days.reduce(
    (a, d) => ({
      rule: a.rule + d.split.rule,
      ai: a.ai + d.split.ai,
      human: a.human + d.split.human,
    }),
    { rule: 0, ai: 0, human: 0 },
  );
  const fmt = (d: string) =>
    `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}`;
  return (
    <figure style={{ margin: 0 }}>
      <svg
        viewBox={`0 0 ${W} ${H + 18}`}
        role="img"
        aria-label={`${title}, ${days.length} ימים. סה״כ: ${describeSplit(sum)}`}
        style={{ inlineSize: "100%", blockSize: "auto", direction: "ltr" }}
      >
        <line
          x1="0"
          x2={W}
          y1={H}
          y2={H}
          stroke="currentColor"
          strokeOpacity="0.25"
        />
        {days.map((d, i) => {
          let y = H;
          return (
            <g key={d.day}>
              {SPLIT_ORDER.map((k) => {
                const h = (d.split[k] / max) * (H - 8);
                if (!h) return null;
                y -= h;
                return (
                  <rect
                    key={k}
                    x={i * bw + bw * 0.15}
                    y={y}
                    width={bw * 0.7}
                    height={h}
                    fill={SPLIT_COLOR[k]}
                  >
                    <title>{`${fmt(d.day)} · ${SPLIT_LABEL[k]}: ${d.split[k]}`}</title>
                  </rect>
                );
              })}
            </g>
          );
        })}
        {days.length > 0 &&
          [0, Math.floor((days.length - 1) / 2), days.length - 1].map((i) => (
            <text
              key={i}
              // middle anchor + clamp: start/end anchors flip inside the RTL page
              x={Math.min(W - 22, Math.max(22, i * bw + bw / 2))}
              y={H + 14}
              textAnchor="middle"
              fill="currentColor"
              style={{ fontSize: 11, opacity: 0.7 }}
            >
              {fmt(days[i].day)}
            </text>
          ))}
      </svg>
      <figcaption
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          fontSize: 14,
          marginBlockStart: 6,
        }}
      >
        {SPLIT_ORDER.map((k) => (
          <span
            key={k}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <span
              aria-hidden="true"
              style={{
                inlineSize: 10,
                blockSize: 10,
                borderRadius: 2,
                background: SPLIT_COLOR[k],
              }}
            />
            {SPLIT_LABEL[k]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
