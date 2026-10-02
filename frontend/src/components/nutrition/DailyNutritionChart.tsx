"use client";

import { useState } from "react";
import { Card } from "@/components/common/Card";
import { formatDay, formatNutrient, parseDate, toIsoDate } from "@/lib/format";
import type { DailyNutrition, Nutrients, WeeklyNutrition } from "@/types/api";

type DayState = "tracked" | "untracked" | "upcoming";
interface DayRow {
  date: string;
  state: DayState;
  intake: Nutrients | null;
}

const COLUMNS: { key: keyof Nutrients; label: string; unit: string }[] = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "fiber", label: "Fiber", unit: "g" },
  { key: "addedSugar", label: "Added sugar", unit: "g" },
  { key: "sodium", label: "Sodium", unit: "mg" },
];

/** Builds Monday→Sunday, marking days the API didn't return (future) as upcoming. */
function buildWeek(week: WeeklyNutrition): DayRow[] {
  const byDate = new Map<string, DailyNutrition>(week.daily.map((d) => [d.date.slice(0, 10), d]));
  const start = parseDate(week.week.start);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const date = toIsoDate(d);
    const entry = byDate.get(date);
    if (entry?.tracked && entry.intake) return { date, state: "tracked", intake: entry.intake };
    return { date, state: date > week.week.end ? "upcoming" : "untracked", intake: null };
  });
}

export function DailyNutritionChart({ week, calorieTarget }: { week: WeeklyNutrition; calorieTarget: number }) {
  const days = buildWeek(week);
  const [hovered, setHovered] = useState<string | null>(null);
  const max = Math.max(calorieTarget * 1.25, ...days.map((d) => d.intake?.calories ?? 0));
  const targetPct = (calorieTarget / max) * 100;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-stone-900">Daily breakdown</h3>
        <p className="text-xs text-stone-500">Calories per day · dashed line is your {formatNutrient(calorieTarget, "kcal")} target</p>
      </div>

      {/* Chart */}
      <div className="relative mt-6 h-48" role="img" aria-label="Calories per day this week">
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-stone-400"
          style={{ bottom: `${targetPct}%` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 grid grid-cols-7 items-end gap-2 border-b border-stone-200 sm:gap-4">
          {days.map((day) => {
            const kcal = day.intake?.calories ?? 0;
            const isHovered = hovered === day.date;
            return (
              <div
                key={day.date}
                className="relative flex h-full items-end justify-center"
                onMouseEnter={() => setHovered(day.date)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(day.date)}
                onBlur={() => setHovered(null)}
                tabIndex={day.state === "tracked" ? 0 : -1}
              >
                {day.state === "tracked" ? (
                  <div
                    className={`w-full max-w-10 rounded-t-[4px] transition-colors ${isHovered ? "bg-emerald-700" : "bg-emerald-500"}`}
                    style={{ height: `${Math.max(1, (kcal / max) * 100)}%` }}
                  />
                ) : (
                  <span className="mb-2 text-center text-[10px] leading-tight text-stone-400 sm:text-xs">
                    {day.state === "upcoming" ? "Upcoming" : "No data"}
                  </span>
                )}
                {isHovered && day.intake && (
                  <div className="absolute bottom-full z-10 mb-2 w-40 rounded-lg border border-stone-200 bg-white p-3 text-xs shadow-lg">
                    <p className="mb-1 font-semibold text-stone-900">{formatDay(day.date, { weekday: "long", day: "numeric", month: "short" })}</p>
                    {COLUMNS.map((c) => (
                      <p key={c.key} className="flex justify-between gap-2 text-stone-600">
                        <span>{c.label}</span>
                        <span className="tabular-nums text-stone-900">{formatNutrient(day.intake![c.key], c.unit)}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2 text-center text-xs text-stone-500 sm:gap-4">
        {days.map((d) => (
          <span key={d.date}>{formatDay(d.date, { weekday: "short" })}</span>
        ))}
      </div>

      {/* Table view */}
      <div className="mt-6 -mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs text-stone-500">
              <th className="py-2 pr-3 font-medium">Day</th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="py-2 pr-3 text-right font-medium">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date} className="border-b border-stone-100 last:border-0">
                <td className="py-2 pr-3 font-medium text-stone-800">{formatDay(day.date)}</td>
                {day.intake ? (
                  COLUMNS.map((c) => (
                    <td key={c.key} className="py-2 pr-3 text-right tabular-nums text-stone-700">
                      {formatNutrient(day.intake![c.key], c.unit)}
                    </td>
                  ))
                ) : (
                  <td colSpan={COLUMNS.length} className="py-2 pr-3 text-right text-stone-400 italic">
                    {day.state === "upcoming" ? "Upcoming" : "No data"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
