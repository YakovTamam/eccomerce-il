import { describe, expect, it } from "vitest";
import {
  deadlineState,
  israelInstant,
  timeLeft,
  timeLeftSeconds,
} from "@/lib/blocks/deadline";
import { blockSchema } from "@/lib/blocks/schemas";

/** Israel wall-clock time as it reads on a clock in Tel Aviv. */
const il = (d: Date) =>
  d.toLocaleString("en-GB", {
    timeZone: "Asia/Jerusalem",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    hourCycle: "h23",
  });

describe("weekly order deadline (Israel time)", () => {
  // Wed 16 Dec 2026, 10:00 in Israel (UTC+2 in winter)
  const wed = new Date("2026-12-16T08:00:00Z");

  it("counts to the coming Thursday 20:00", () => {
    const s = deadlineState(wed, 4, "20:00");
    expect(s.state).toBe("open");
    expect(s.deadline.toISOString()).toBe("2026-12-17T18:00:00.000Z");
    expect(il(s.deadline)).toBe("Thu 17/12, 20:00");
    expect(timeLeft(wed, s.deadline)).toEqual({
      days: 1,
      hours: 10,
      minutes: 0,
    });
  });

  it("the same day before the time, and a week later right after it", () => {
    const thu1959 = new Date("2026-12-17T17:59:00Z");
    expect(deadlineState(thu1959, 4, "20:00").deadline.toISOString()).toBe(
      "2026-12-17T18:00:00.000Z",
    );
    const thu2000 = new Date("2026-12-17T18:00:00Z");
    expect(deadlineState(thu2000, 4, "20:00").deadline.toISOString()).toBe(
      "2026-12-24T18:00:00.000Z",
    );
  });

  it("shows 'closed' for the configured hours after the deadline, then opens for next week", () => {
    const fri9 = new Date("2026-12-18T07:00:00Z"); // 13h after Thursday 20:00
    const closed = deadlineState(fri9, 4, "20:00", 24);
    expect(closed.state).toBe("closed");
    if (closed.state === "closed")
      expect(closed.reopensAt.toISOString()).toBe("2026-12-18T18:00:00.000Z");
    expect(deadlineState(fri9, 4, "20:00", 12).state).toBe("open");
    expect(deadlineState(fri9, 4, "20:00", 0).state).toBe("open");
  });

  it("keeps 20:00 on the wall clock across daylight saving (summer is UTC+3)", () => {
    // Israel moves to summer time on Fri 26 Mar 2027
    const mon = new Date("2027-03-22T08:00:00Z");
    expect(deadlineState(mon, 4, "20:00").deadline.toISOString()).toBe(
      "2027-03-25T18:00:00.000Z", // still winter
    );
    const fri = new Date("2027-03-26T08:00:00Z");
    expect(deadlineState(fri, 4, "20:00").deadline.toISOString()).toBe(
      "2027-04-01T17:00:00.000Z", // summer: 20:00 = 17:00Z
    );
  });

  it("rounds the time left up to the minute", () => {
    const now = new Date("2026-12-17T17:59:30Z");
    expect(timeLeft(now, new Date("2026-12-17T18:00:00Z"))).toEqual({
      days: 0,
      hours: 0,
      minutes: 1,
    });
  });
});

describe("new blocks: schemas", () => {
  it("order_deadline validates day and time", () => {
    const ok = blockSchema.safeParse({
      id: "a",
      type: "order_deadline",
      heading: "נסגר בעוד",
      day: 4,
      time: "20:00",
    });
    expect(ok.success).toBe(true);
    for (const bad of [
      { day: 7, time: "20:00" },
      { day: 4, time: "8pm" },
      { day: 4, time: "24:00" },
    ])
      expect(
        blockSchema.safeParse({
          id: "a",
          type: "order_deadline",
          heading: "x",
          ...bad,
        }).success,
      ).toBe(false);
  });

  it("process_timeline: 2–8 steps, images need alt and safe URLs", () => {
    const step = (i: number) => ({ time: `0${i}:00`, title: `שלב ${i}` });
    expect(
      blockSchema.safeParse({
        id: "t",
        type: "process_timeline",
        heading: "ככה",
        steps: [step(1), step(2)],
      }).success,
    ).toBe(true);
    expect(
      blockSchema.safeParse({
        id: "t",
        type: "process_timeline",
        heading: "ככה",
        steps: [step(1)],
      }).success,
    ).toBe(false);
    expect(
      blockSchema.safeParse({
        id: "t",
        type: "process_timeline",
        heading: "ככה",
        steps: [
          step(1),
          { ...step(2), image: { url: "javascript:alert(1)", alt: "x" } },
        ],
      }).success,
    ).toBe(false);
    expect(
      blockSchema.safeParse({
        id: "t",
        type: "process_timeline",
        heading: "ככה",
        steps: [
          step(1),
          { ...step(2), image: { url: "/uploads/a.webp", alt: "" } },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("one-time drops", () => {
  it("reads an Israel wall-clock time in winter and summer", () => {
    expect(israelInstant("2027-01-12T20:00").toISOString()).toBe(
      "2027-01-12T18:00:00.000Z",
    );
    expect(israelInstant("2027-07-12T20:00").toISOString()).toBe(
      "2027-07-12T17:00:00.000Z",
    );
  });
  it("counts down to the second and never below zero", () => {
    const at = israelInstant("2027-01-12T20:00");
    expect(timeLeftSeconds(new Date("2027-01-10T16:58:55Z"), at)).toEqual({
      days: 2,
      hours: 1,
      minutes: 1,
      seconds: 5,
    });
    expect(timeLeftSeconds(new Date("2027-01-13T00:00:00Z"), at)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
  it("rejects a launch time that is not a date and time", () => {
    for (const at of ["2027-01-12", "12.01.2027 20:00", "2027-13-01T20:00"])
      expect(
        blockSchema.safeParse({
          id: "d",
          type: "drop_countdown",
          heading: "x",
          at,
        }).success,
      ).toBe(false);
  });
});
