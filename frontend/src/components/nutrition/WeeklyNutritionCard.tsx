import { Card } from "@/components/common/Card";
import { NUTRIENTS, formatNutrient, formatDay } from "@/lib/format";
import type { WeeklyNutrition } from "@/types/api";

export function BalanceScoreCard({ week }: { week: WeeklyNutrition }) {
  const score = week.nutritionBalanceScore;
  const label = score == null ? "Not enough data" : score >= 80 ? "Well balanced" : score >= 60 ? "Fairly balanced" : "Room to improve";
  return (
    <Card className="flex flex-col justify-between p-5">
      <div>
        <p className="text-sm font-medium text-stone-500">Nutrition balance</p>
        <p className="mt-2 flex items-baseline gap-1">
          <span className="text-4xl font-semibold tabular-nums text-stone-900">{score ?? "—"}</span>
          {score != null && <span className="text-stone-400">/ 100</span>}
        </p>
        <p className="mt-1 text-sm font-medium text-emerald-700">{label}</p>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-stone-500">
        A simple guide to how close your weekly averages are to everyday targets. It isn&apos;t a medical or clinically
        validated health score.
      </p>
    </Card>
  );
}

export function WeekMetaCard({ week }: { week: WeeklyNutrition }) {
  const range = `${formatDay(week.week.start, { day: "numeric", month: "short" })} – ${formatDay(week.week.end, { day: "numeric", month: "short" })}`;
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-stone-500">This week</p>
      <p className="mt-2 text-lg font-semibold text-stone-900">{range}</p>
      <p className="mt-1 text-sm text-stone-600">
        <span className="font-semibold tabular-nums">{week.trackedDays}</span> day{week.trackedDays === 1 ? "" : "s"} tracked
      </p>
      <p className="mt-4 text-xs text-stone-500">Averages only include days with logged food.</p>
    </Card>
  );
}

export function AverageIntakeCard({ week }: { week: WeeklyNutrition }) {
  const avg = week.overallIntake.averagePerDay;
  return (
    <Card className="p-5">
      <h3 className="font-semibold text-stone-900">Average daily intake</h3>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
        {NUTRIENTS.map((n) => (
          <div key={n.key}>
            <dt className="text-xs text-stone-500">{n.label}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-stone-900">{formatNutrient(avg[n.key], n.unit)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function RequirementsCard({ week }: { week: WeeklyNutrition }) {
  const req = week.requirements;
  return (
    <Card className="p-5">
      <h3 className="font-semibold text-stone-900">Requirement achievement</h3>
      <p className="mt-0.5 text-xs text-stone-500">Days you reached a target, or stayed within a limit</p>
      {week.trackedDays === 0 ? (
        <p className="mt-4 text-sm text-stone-500">No tracked days yet this week.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {NUTRIENTS.map((n) => {
            const stat = req[n.key];
            if (!stat) return null;
            const pct = stat.trackedDays ? (stat.metDays / stat.trackedDays) * 100 : 0;
            return (
              <li key={n.key}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-stone-700">{n.label}</span>
                  <span className="tabular-nums text-stone-600">
                    <span className="font-semibold text-stone-900">
                      {stat.metDays} / {stat.trackedDays}
                    </span>{" "}
                    days {n.isLimit ? "within limit" : "met"}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
