/** Opening-hours rules. Pure functions over wall-clock dates and times in the restaurant's time zone. */
export interface Interval { open: string; close: string }
/** Seven entries, Monday first. A close at or before the open time runs past midnight. */
export type Schedule = Interval[][];
export interface HoursConfig { schedule: Schedule | null; closedDates: string[] }

export const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

