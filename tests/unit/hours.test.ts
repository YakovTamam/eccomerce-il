import { describe, expect, it } from "vitest";
import {
  groupHours,
  openLabel,
  openState,
  type Hours,
} from "@/lib/blocks/hours";

const day = { open: "10:00", close: "20:00" };
// Sunday–Thursday 10–20, Friday 9:30–14, Saturday closed
const H: Hours = [
  day,
  day,
  day,
  day,
  day,
  { open: "09:30", close: "14:00" },
  null,
];

describe("opening hours", () => {
  it("groups consecutive days with the same hours", () => {
    expect(groupHours(H)).toEqual([
      { days: "ראשון–חמישי", hours: "10:00–20:00" },
      { days: "שישי", hours: "09:30–14:00" },
      { days: "שבת", hours: "סגור" },
    ]);
    expect(groupHours([day, null, day, day, day, day, day])).toEqual([
      { days: "ראשון", hours: "10:00–20:00" },
      { days: "שני", hours: "סגור" },
      { days: "שלישי–שבת", hours: "10:00–20:00" },
    ]);
  });

  it("knows when the shop is open, Israel time (winter and summer)", () => {
    // Wed 2026-12-16 12:00 Israel = 10:00Z (winter, UTC+2)
    expect(openState(new Date("2026-12-16T10:00:00Z"), H)).toEqual({
      open: true,
      closes: "20:00",
    });
    // Wed 2026-07-15 19:59 Israel = 16:59Z (summer, UTC+3)
    expect(openState(new Date("2026-07-15T16:59:00Z"), H).open).toBe(true);
    // 20:00 sharp is closed
    expect(openLabel(openState(new Date("2026-07-15T17:00:00Z"), H))).toBe(
      "סגור עכשיו · נפתח מחר ב-10:00",
    );
  });

  it("finds the next opening", () => {
    // Wed 08:00 Israel: opens today
    expect(openLabel(openState(new Date("2026-12-16T06:00:00Z"), H))).toBe(
      "סגור עכשיו · נפתח היום ב-10:00",
    );
    // Fri 15:00 Israel: Saturday closed, opens Sunday
    expect(openLabel(openState(new Date("2026-12-18T13:00:00Z"), H))).toBe(
      "סגור עכשיו · נפתח ביום ראשון ב-10:00",
    );
    expect(openLabel(openState(new Date(), Array(7).fill(null)))).toBe(
      "סגור כרגע",
    );
  });
});
