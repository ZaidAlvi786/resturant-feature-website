/** Opening-hours rules. Pure functions over wall-clock dates and times in the restaurant's time zone. */
export interface Interval { open: string; close: string }
/** Seven entries, Monday first. A close at or before the open time runs past midnight. */
export type Schedule = Interval[][];
export interface HoursConfig { schedule: Schedule | null; closedDates: string[] }

export const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
