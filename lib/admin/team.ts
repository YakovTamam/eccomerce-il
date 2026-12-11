import { promises as fs } from "node:fs";
import path from "node:path";

/** Read-only view of the AI team's shared memory (`ops/`). Agents run from Claude Code, not here. */

export const AGENTS = [
  {
    id: "manager",
    name: "אברהם",
    role: "מנהל ואסטרטג",
    command: "/manager",
    dir: "manager",
  },
  {
    id: "marketing",
    name: "דוד",
    role: "שיווק",
    command: "/marketing",
    dir: "marketing",
  },
  { id: "sales", name: "משה", role: "מכירות", command: "/sales", dir: "sales" },
  { id: "dev", name: "יוסף", role: "פיתוח ומוצר", command: "/dev", dir: "dev" },
  {
    id: "finance",
    name: "יצחק",
    role: "כספים",
    command: "/finance",
    dir: "finance",
  },
  {
    id: "coach",
    name: "שלמה",
    role: "מאמן עסקי ומנטלי",
    command: "/coach",
    dir: "coach",
  },
] as const;

export type AgentId = (typeof AGENTS)[number]["id"];

const OPS = path.join(process.cwd(), "ops");
const MAX_BYTES = 60_000;

async function readText(file: string): Promise<string | null> {
  try {
    const buf = await fs.readFile(file, "utf8");
    return buf.length > MAX_BYTES ? buf.slice(0, MAX_BYTES) : buf;
  } catch {
    return null;
  }
}

export type AgentReport = { file: string; text: string } | null;

/** Latest report = last file name in `ops/reports/<dir>` (names are ISO dates). */
export async function latestReport(dir: string): Promise<AgentReport> {
  const base = path.join(OPS, "reports", dir);
  try {
    const files = (await fs.readdir(base))
      .filter((f) => f.endsWith(".md"))
      .sort();
    const file = files.at(-1);
    if (!file) return null;
    const text = await readText(path.join(base, file));
    return text === null ? null : { file, text };
  } catch {
    return null;
  }
}

export type FounderTask = { text: string; done: boolean };

export function parseFounderTasks(md: string): FounderTask[] {
  const out: FounderTask[] = [];
  for (const line of md.split("\n")) {
    const m = /^- \[( |x|X)\] (.+)$/.exec(line); // top-level only (sub-steps are indented)
    if (m) {
      out.push({
        done: m[1] !== " ",
        text: m[2].replace(/\*\*/g, "").replace(/`/g, "").trim(),
      });
    }
  }
  return out;
}

export async function founderTasks(): Promise<FounderTask[]> {
  const md = await readText(path.join(OPS, "founder-tasks.md"));
  return md ? parseFounderTasks(md) : [];
}
