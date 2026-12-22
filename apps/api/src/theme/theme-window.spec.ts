import { describe, expect, it } from "vitest";
import { isLive, jerusalemMidnight, monthWindow } from "./theme-window";

describe("jerusalemMidnight", () => {
  it("is 22:00 UTC the day before in winter (UTC+2)", () => {
    expect(jerusalemMidnight("2026-12-01").toISOString()).toBe("2026-11-30T22:00:00.000Z");
  });

  it("is 21:00 UTC the day before in summer (UTC+3)", () => {
    expect(jerusalemMidnight("2026-07-01").toISOString()).toBe("2026-06-30T21:00:00.000Z");
  });
});

describe("monthWindow", () => {
  it("runs from the 1st to the 1st of the next month, Jerusalem time", () => {
    const { startsAt, endsAt } = monthWindow("2026-12");
    expect(startsAt.toISOString()).toBe("2026-11-30T22:00:00.000Z");
    expect(endsAt.toISOString()).toBe("2026-12-31T22:00:00.000Z");
  });

  it("crosses a daylight-saving change inside the month", () => {
    const { startsAt, endsAt } = monthWindow("2026-10");
    expect(startsAt.toISOString()).toBe("2026-09-30T21:00:00.000Z");
    expect(endsAt.toISOString()).toBe("2026-10-31T22:00:00.000Z");
  });
});

describe("isLive", () => {
  const window = { status: "SCHEDULED", ...monthWindow("2026-12") };

  it("is live inside the window", () => {
    expect(isLive(window, new Date("2026-12-22T10:00:00Z"))).toBe(true);
  });

  it("starts at Jerusalem midnight on the 1st, not UTC midnight", () => {
    expect(isLive(window, new Date("2026-11-30T21:59:59Z"))).toBe(false);
    expect(isLive(window, new Date("2026-11-30T22:00:00Z"))).toBe(true);
  });

  it("ends exactly at the end, exclusive", () => {
    expect(isLive(window, new Date("2026-12-31T21:59:59Z"))).toBe(true);
    expect(isLive(window, new Date("2026-12-31T22:00:00Z"))).toBe(false);
  });

  it("is never live as a draft", () => {
    expect(isLive({ ...window, status: "DRAFT" }, new Date("2026-12-22T10:00:00Z"))).toBe(false);
  });
});
