import { useId } from "react";

/**
 * Brand mark (2026-12-26): a shopping cart leaning forward like a race car, speed lines cut into
 * the basket, sport "turbine" rims. Single color: it takes the surrounding text color, so it works
 * on dark and light. Decorative: pair it with the visible brand name. Files and icons use
 * lib/brand/mark.ts (same geometry).
 */
const BODY =
  "M 345.6 562.3 C 360.1 562.1 374.5 562 389 561.9 L 483.8 562 C 504.5 562 522.6 561.2 543.5 564.8 C 608.8 575.8 649.5 628.7 691.1 674.9 C 712.8 698.8 732.8 726.9 755.2 749.7 C 780.4 774.7 816.9 798.4 852.6 804.4 C 884.8 809.9 924.4 807.8 957.6 807.8 L 1125.8 807.6 L 1705.7 807.5 C 1632.1 894.8 1558.1 981.7 1483.6 1068.3 L 1418.7 1144.5 C 1404.4 1161.3 1387.9 1181.5 1371.7 1196 C 1346.9 1218.4 1317.9 1235.7 1286.5 1246.8 C 1241.4 1262.8 1200.4 1260.4 1153.9 1260.5 L 1037.3 1260.5 L 944.6 1260.2 C 924.4 1260.1 902.3 1260.9 882.5 1258.5 C 861.4 1256 840.9 1250 821.8 1240.8 C 773.9 1217.5 736 1177.5 718.4 1126.9 C 755.5 1125.8 796.7 1126.7 834.1 1126.7 L 1051.9 1126.8 C 1077.9 1126.8 1174.7 1129.6 1194.4 1122.8 C 1208.9 1117.7 1246.1 1085.1 1260.5 1074 L 701.2 1073.9 C 692.5 1044.8 682 1014.4 674 985.3 C 722.8 986.3 773.5 985.3 822.5 985.3 L 1112.4 985.2 L 1218.8 985.7 C 1235.3 985.7 1267.5 986.8 1282.3 983.3 C 1293.7 980.6 1322.9 959.4 1334.3 952.5 C 1345.7 945.5 1360.6 936.3 1372.2 929 C 1299.7 927.4 1221.3 929 1148.5 929 L 656.3 929.1 L 613.9 791.8 C 606.4 766.9 592.7 710.7 578.6 692.2 C 564 673 541.6 661.5 517.5 660.8 C 476.6 659.9 447.6 665.9 409.3 643.7 C 376.6 624.7 355.7 598.6 345.6 562.3 z";

/** Wheel centers and radii; the body is cut 30 units around each so the wheels sit in arches. */
const WHEELS = [
  [830, 1330, 118],
  [1270, 1330, 118],
] as const;

type Part =
  | { t: "c"; cx: number; cy: number; r: number; w: number }
  | { t: "p"; d: string; w: number };

/** Tires, rim lips, curved spokes and hub rings, all stroked. */
const PARTS: Part[] = [
  { t: "c", cx: 830, cy: 1330, r: 106.2, w: 23.6 },
  { t: "c", cx: 830, cy: 1330, r: 82.6, w: 7.1 },
  { t: "p", d: "M853.6 1330Q870.7 1364.1 878.1 1398.6", w: 13 },
  { t: "p", d: "M844.7 1348.5Q828.7 1383.1 806.3 1410.4", w: 13 },
  { t: "p", d: "M824.7 1353Q787.7 1362.1 752.4 1361.6", w: 13 },
  { t: "p", d: "M808.7 1340.2Q778.5 1316.9 756.9 1289", w: 13 },
  { t: "p", d: "M808.7 1319.8Q808.2 1281.6 816.5 1247.3", w: 13 },
  { t: "p", d: "M824.7 1307Q854.2 1282.7 886.2 1267.9", w: 13 },
  { t: "p", d: "M844.7 1311.5Q882 1319.5 913.6 1335.2", w: 13 },
  { t: "c", cx: 830, cy: 1330, r: 16.3, w: 14.6 },
  { t: "c", cx: 1270, cy: 1330, r: 106.2, w: 23.6 },
  { t: "c", cx: 1270, cy: 1330, r: 82.6, w: 7.1 },
  { t: "p", d: "M1293.6 1330Q1310.7 1364.1 1318.1 1398.6", w: 13 },
  { t: "p", d: "M1284.7 1348.5Q1268.7 1383.1 1246.3 1410.4", w: 13 },
  { t: "p", d: "M1264.7 1353Q1227.7 1362.1 1192.4 1361.6", w: 13 },
  { t: "p", d: "M1248.7 1340.2Q1218.5 1316.9 1196.9 1289", w: 13 },
  { t: "p", d: "M1248.7 1319.8Q1248.2 1281.6 1256.5 1247.3", w: 13 },
  { t: "p", d: "M1264.7 1307Q1294.2 1282.7 1326.2 1267.9", w: 13 },
  { t: "p", d: "M1284.7 1311.5Q1322 1319.5 1353.6 1335.2", w: 13 },
  { t: "c", cx: 1270, cy: 1330, r: 16.3, w: 14.6 },
];

export function LogoMark({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const cut = `lm-cut-${useId().replace(/:/g, "")}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="276 274 1500 1500"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ flex: "none" }}
    >
      <defs>
        <mask
          id={cut}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="2048"
          height="2048"
        >
          <rect width="2048" height="2048" fill="#fff" />
          {WHEELS.map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r + 30} />
          ))}
        </mask>
      </defs>
      <path d={BODY} fill="currentColor" mask={`url(#${cut})`} />
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {PARTS.map((p, i) =>
          p.t === "c" ? (
            <circle key={i} cx={p.cx} cy={p.cy} r={p.r} strokeWidth={p.w} />
          ) : (
            <path key={i} d={p.d} strokeWidth={p.w} />
          ),
        )}
      </g>
    </svg>
  );
}
