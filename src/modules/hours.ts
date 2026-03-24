/** Opening-hours rules. Pure functions over wall-clock dates and times in the restaurant's time zone. */
export interface Interval { open: string; close: string }
/** Seven entries, Monday first. A close at or before the open time runs past midnight. */
export type Schedule = Interval[][];
export interface HoursConfig { schedule: Schedule | null; closedDates: string[] }

export const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Wall-clock date and time of an instant in a time zone. */
export function zoned(instant: Date, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(instant).map((x) => [x.type, x.value]));
  const time = `${p.hour}:${p.minute}`;
  return { date: `${p.year}-${p.month}-${p.day}`, time, minutes: toMinutes(time) };
}

/** Opening spans of one service day, in minutes from its midnight. `end` can exceed 1440. */
function spans({ schedule, closedDates }: HoursConfig, date: string): [number, number][] {
  if (!schedule || closedDates.includes(date)) return [];
  return schedule[weekday(date)]
    .map(({ open, close }): [number, number] => {
      const start = toMinutes(open), end = toMinutes(close);
      return [start, end <= start ? end + 1440 : end];
    })
    .sort((a, b) => a[0] - b[0]);
}

export function isOpenAt(config: HoursConfig, date: string, minutes: number, lastOrderMinutes = 0) {
  if (!config.schedule) return !config.closedDates.includes(date);
  const within = (day: string, at: number) => spans(config, day).some(([start, end]) => at >= start && at < end - lastOrderMinutes);
  // The previous day's service may still be running after midnight.
  return within(date, minutes) || within(addDays(date, -1), minutes + 1440);
}

export function nextOpening(config: HoursConfig, date: string, minutes: number) {
  for (let offset = 0; offset <= 14; offset++) {
    const day = addDays(date, offset);
    const span = spans(config, day).find(([start]) => offset > 0 || start > minutes);
    if (span) return { date: day, time: toTime(span[0]) };
  }
  return null;
}

/** Bookable start times on a calendar date. The last one leaves at least `beforeClose` minutes. */
export function slotsOn(config: HoursConfig, date: string, step: number, beforeClose: number): string[] {
  const times = new Set<number>();
  if (!config.schedule) {
    if (!config.closedDates.includes(date)) for (let t = 0; t < 1440; t += step) times.add(t);
  } else {
    for (const [dayOffset, shift] of [[0, 0], [-1, 1440]]) {
      for (const [start, end] of spans(config, addDays(date, dayOffset))) {
        for (let t = start; t <= end - Math.max(beforeClose, step); t += step) {
          const onDate = t - shift;
          if (onDate >= 0 && onDate < 1440) times.add(onDate);
        }
      }
    }
  }
  return [...times].sort((a, b) => a - b).map(toTime);
}

/** "Monday - Thursday: 12:00 - 22:00" rows for display. */
export function summarise(schedule: Schedule): { day: string; open: string }[] {
  const rows: { from: number; to: number; open: string }[] = [];
  schedule.forEach((intervals, day) => {
    const open = intervals.map((i) => `${i.open} - ${i.close}`).join(", ") || "Closed";
    const last = rows.at(-1);
    if (last?.open === open) last.to = day;
    else rows.push({ from: day, to: day, open });
  });
  return rows.map((r) => ({ day: r.from === r.to ? dayNames[r.from] : `${dayNames[r.from]} - ${dayNames[r.to]}`, open: r.open }));
}

export function openStatus(config: HoursConfig & { timezone: string; lastOrderMinutes: number }, instant: Date) {
  const now = zoned(instant, config.timezone);
  if (isOpenAt(config, now.date, now.minutes, config.lastOrderMinutes)) return { open: true as const, message: "" };
  const next = nextOpening(config, now.date, now.minutes);
  const when = !next ? "" : next.date === now.date ? ` Opens today at ${next.time}.` : ` Opens ${dayNames[weekday(next.date)]} at ${next.time}.`;
  return { open: false as const, message: `We're not taking orders right now.${when}` };
}
