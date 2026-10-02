"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { PageHeader, SectionHeader } from "@/components/common/Card";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingBlock } from "@/components/common/Spinner";
import { AddFoodModal } from "@/components/nutrition/AddFoodModal";
import { DailyNutritionChart } from "@/components/nutrition/DailyNutritionChart";
import { FocusCard } from "@/components/nutrition/FocusCard";
import { NutritionSummary } from "@/components/nutrition/NutritionSummary";
import { AverageIntakeCard, BalanceScoreCard, RequirementsCard, WeekMetaCard } from "@/components/nutrition/WeeklyNutritionCard";
import { useApiData } from "@/hooks/useApiData";
import { useNutrition } from "@/hooks/useNutrition";
import { getWeeklyNutrition } from "@/lib/api";
import { formatDay, nutrientMeta } from "@/lib/format";

export default function NutritionPage() {
  const { today, refreshToday } = useNutrition();
  const week = useApiData(getWeeklyNutrition);
  const [modalOpen, setModalOpen] = useState(false);

  const focus = (today?.focus ?? []).slice(0, 2).map((k) => nutrientMeta(k).label.toLowerCase());

  return (
    <div className="space-y-10">
      <PageHeader
        title="Nutrition"
        subtitle="Based on saved recipes you marked as eaten and food you added."
        action={<Button onClick={() => setModalOpen(true)}>+ Add food I ate</Button>}
      />

      <section>
        <SectionHeader
          title="Today"
          subtitle={
            today
              ? `${formatDay(today.date, { weekday: "long", day: "numeric", month: "long" })}${focus.length ? ` · Focus on ${focus.join(" and ")}` : ""}`
              : undefined
          }
        />
        <NutritionSummary />
      </section>

      <section>
        <SectionHeader title="This week" />
        {week.error ? (
          <ErrorMessage error={week.error} onRetry={week.reload} title="Couldn't load this week's nutrition" />
        ) : !week.data ? (
          <LoadingBlock label="Loading your nutrition..." />
        ) : (
          <div className={`space-y-4 ${week.loading ? "opacity-70" : ""}`} aria-busy={week.loading}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr]">
              <BalanceScoreCard week={week.data} />
              <WeekMetaCard week={week.data} />
              <div className="md:col-span-2 lg:col-span-1">
                <AverageIntakeCard week={week.data} />
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <RequirementsCard week={week.data} />
              <FocusCard gaps={week.data.focusMore} />
            </div>
            <DailyNutritionChart week={week.data} calorieTarget={today?.target.calories ?? 2000} />
          </div>
        )}
      </section>

      <AddFoodModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onAdded={() => {
          void refreshToday();
          void week.reload();
        }}
      />
    </div>
  );
}
