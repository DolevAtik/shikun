/**
 * When a monthly theme is live. Pure, so it is easy to test around month edges.
 *
 * A theme is live when it is SCHEDULED and `startsAt <= now < endsAt`. Its
 * default window is its Jerusalem calendar month: from the 1st at 00:00 in
 * Jerusalem to the 1st of the next month at 00:00 — which is 21:00 or 22:00 UTC
 * the evening before, depending on daylight saving.
 */

/** Minutes Jerusalem is ahead of UTC at `instant`. */
function jerusalemOffsetMinutes(instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - instant.getTime()) / 60_000);
}

/** 00:00 in Jerusalem on `day` (YYYY-MM-DD), as an instant. */
export function jerusalemMidnight(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  const guess = new Date(Date.UTC(year!, month! - 1, date!));
  // The offset at midnight local time; one correction pass handles DST days.
  const first = new Date(guess.getTime() - jerusalemOffsetMinutes(guess) * 60_000);
  return new Date(guess.getTime() - jerusalemOffsetMinutes(first) * 60_000);
}

/** The Jerusalem calendar month as [start, end). */
export function monthWindow(month: string): { startsAt: Date; endsAt: Date } {
  const [year, index] = month.split("-").map(Number);
  const next = index === 12 ? `${year! + 1}-01` : `${year}-${String(index! + 1).padStart(2, "0")}`;
  return { startsAt: jerusalemMidnight(`${month}-01`), endsAt: jerusalemMidnight(`${next}-01`) };
}

export interface ThemeWindow {
  status: string;
  startsAt: Date;
  endsAt: Date;
}

export function isLive(theme: ThemeWindow, now: Date): boolean {
  return theme.status === "SCHEDULED" && theme.startsAt <= now && now < theme.endsAt;
}
