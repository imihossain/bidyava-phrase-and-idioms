/**
 * Calendar helpers. A "day" is a `YYYY-MM-DD` string in some IANA time zone (default Asia/Dhaka).
 * Postgres `@db.Date` columns are stored as UTC midnight of that day (`dayToDate` / `dateToDay`).
 */
export type DayStr = string;

export const DEFAULT_TZ = "Asia/Dhaka";

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

function parts(at: Date, tz: string) {
  const p: Record<string, number> = {};
  for (const x of fmt(isValidTimeZone(tz) ? tz : DEFAULT_TZ).formatToParts(at)) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { y: p.year, m: p.month, d: p.day, h: p.hour === 24 ? 0 : p.hour, min: p.minute, s: p.second };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day of `at` in `tz`. */
export function localDate(at: Date, tz: string = DEFAULT_TZ): DayStr {
  const p = parts(at, tz);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** Local hour (0–23) of `at` in `tz`. */
export function localHour(at: Date, tz: string = DEFAULT_TZ): number {
  return parts(at, tz).h;
}

/** Offset of `tz` from UTC at instant `at`, in minutes (Asia/Dhaka → +360). */
export function tzOffsetMinutes(at: Date, tz: string = DEFAULT_TZ): number {
  const p = parts(at, tz);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

export function dayToDate(day: DayStr): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function dateToDay(d: Date): DayStr {
  return d.toISOString().slice(0, 10);
}

export function addDays(day: DayStr, n: number): DayStr {
  const d = dayToDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return dateToDay(d);
}

/** b − a in whole days. */
export function diffDays(a: DayStr, b: DayStr): number {
  return Math.round((dayToDate(b).getTime() - dayToDate(a).getTime()) / 86_400_000);
}

/** The instant local midnight of `day` happens in `tz`. */
export function zonedMidnight(day: DayStr, tz: string = DEFAULT_TZ): Date {
  const base = dayToDate(day).getTime();
  let guess = base - tzOffsetMinutes(new Date(base), tz) * 60000;
  guess = base - tzOffsetMinutes(new Date(guess), tz) * 60000;
  return new Date(guess);
}

/** Last `n` days ending at `today` (oldest first). */
export function lastDays(today: DayStr, n: number): DayStr[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

/** Weekly challenges run Saturday → Friday (the Bangladesh week). Next Saturday 00:00 in `tz`, strictly after `now`. */
export function weekEndsAt(now: Date = new Date(), tz: string = DEFAULT_TZ): Date {
  const today = localDate(now, tz);
  const dow = dayToDate(today).getUTCDay(); // 0 Sun … 6 Sat
  return zonedMidnight(addDays(today, (6 - dow + 7) % 7 || 7), tz);
}
