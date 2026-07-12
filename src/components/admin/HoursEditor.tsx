"use client";
import { dayNames, type Schedule } from "@/modules/hours";

const emptyWeek = (): Schedule => dayNames.map(() => [{ open: "12:00", close: "22:00" }]);

export function HoursEditor({ value, onChange }: { value: Schedule | null; onChange(next: Schedule | null): void }) {
  if (!value)
    return (
      <div className="sm:col-span-2">
        <p className="mb-2 text-sm text-red-700">No opening hours are set, so orders and bookings are accepted at any time.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onChange(emptyWeek())}>Set opening hours</button>
      </div>
    );
  const setDay = (day: number, intervals: Schedule[number]) => onChange(value.map((d, i) => (i === day ? intervals : d)));
  return (
    <div className="space-y-2 sm:col-span-2">
      {value.map((intervals, day) => (
        <div key={day} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="w-24 font-medium">{dayNames[day]}</span>
          {!intervals.length && <span className="text-muted">Closed</span>}
          {intervals.map((interval, n) => (
            <span key={n} className="flex items-center gap-1">
              {(["open", "close"] as const).map((edge) => (
                <input key={edge} type="time" required aria-label={`${dayNames[day]} ${edge === "open" ? "opens" : "closes"}`} className="field !min-h-9 w-28" value={interval[edge]}
                  onChange={(e) => setDay(day, intervals.map((x, i) => (i === n ? { ...x, [edge]: e.target.value } : x)))} />
              ))}
              <button type="button" aria-label={`Remove ${dayNames[day]} period`} className="btn btn-ghost btn-sm" onClick={() => setDay(day, intervals.filter((_, i) => i !== n))}>×</button>
            </span>
          ))}
          {intervals.length < 3 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDay(day, [...intervals, { open: "17:00", close: "22:00" }])}>Add period</button>}
        </div>
      ))}
      <p className="text-xs text-muted">A closing time earlier than the opening time means after midnight.</p>
    </div>
  );
}
