import { supabaseAdmin } from "../../lib/supabase";

type Nutrients = {
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  addedSugar: number;
  sodium: number;
};

const DAILY_TARGETS: Nutrients = {
  calories: 2000,
  protein: 60,
  fat: 65,
  fiber: 25,
  addedSugar: 25,
  sodium: 2300,
};

const NUTRIENTS: (keyof Nutrients)[] = [
  "calories",
  "protein",
  "fat",
  "fiber",
  "addedSugar",
  "sodium",
];

const MINIMUM_TARGETS: (keyof Nutrients)[] = [
  "calories",
  "protein",
  "fat",
  "fiber",
];

const LIMIT_TARGETS: (keyof Nutrients)[] = [
  "addedSugar",
  "sodium",
];

function getIndiaDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getMonday(dateString: string): string {
  const date = parseDate(dateString);

  const day = date.getUTCDay();

  // Sunday = 0, Monday = 1
  const daysFromMonday =
    day === 0 ? 6 : day - 1;

  date.setUTCDate(
    date.getUTCDate() - daysFromMonday
  );

  return formatDate(date);
}

function addDays(
  dateString: string,
  days: number
): string {
  const date = parseDate(dateString);

  date.setUTCDate(
    date.getUTCDate() + days
  );

  return formatDate(date);
}

function emptyNutrients(): Nutrients {
  return {
    calories: 0,
    protein: 0,
    fat: 0,
    fiber: 0,
    addedSugar: 0,
    sodium: 0,
  };
}

function rowToNutrients(row: any): Nutrients {
  return {
    calories: Number(row.calories ?? 0),
    protein: Number(row.protein_g ?? 0),
    fat: Number(row.fat_g ?? 0),
    fiber: Number(row.fiber_g ?? 0),
    addedSugar: Number(
      row.added_sugar_g ?? 0
    ),
    sodium: Number(
      row.sodium_mg ?? 0
    ),
  };
}

function addNutrients(
  total: Nutrients,
  current: Nutrients
) {
  total.calories += current.calories;
  total.protein += current.protein;
  total.fat += current.fat;
  total.fiber += current.fiber;
  total.addedSugar += current.addedSugar;
  total.sodium += current.sodium;
}

function roundNutrients(
  nutrients: Nutrients
): Nutrients {
  return {
    calories: Number(
      nutrients.calories.toFixed(1)
    ),
    protein: Number(
      nutrients.protein.toFixed(1)
    ),
    fat: Number(
      nutrients.fat.toFixed(1)
    ),
    fiber: Number(
      nutrients.fiber.toFixed(1)
    ),
    addedSugar: Number(
      nutrients.addedSugar.toFixed(1)
    ),
    sodium: Number(
      nutrients.sodium.toFixed(1)
    ),
  };
}

export async function getTodayNutrition(
  customerId: string
) {
  const date = getIndiaDate();

  const { data: row, error } =
    await supabaseAdmin
      .from("customer_nutrition_daily")
      .select("*")
      .eq("customer_id", customerId)
      .eq("date", date)
      .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const intake = row
    ? rowToNutrients(row)
    : emptyNutrients();

  const remaining: Nutrients = {
    calories: Math.max(
      0,
      DAILY_TARGETS.calories -
        intake.calories
    ),

    protein: Math.max(
      0,
      DAILY_TARGETS.protein -
        intake.protein
    ),

    fat: Math.max(
      0,
      DAILY_TARGETS.fat -
        intake.fat
    ),

    fiber: Math.max(
      0,
      DAILY_TARGETS.fiber -
        intake.fiber
    ),

    addedSugar: Math.max(
      0,
      DAILY_TARGETS.addedSugar -
        intake.addedSugar
    ),

    sodium: Math.max(
      0,
      DAILY_TARGETS.sodium -
        intake.sodium
    ),
  };

  const exceeded: Nutrients = {
    calories: Math.max(
      0,
      intake.calories -
        DAILY_TARGETS.calories
    ),

    protein: Math.max(
      0,
      intake.protein -
        DAILY_TARGETS.protein
    ),

    fat: Math.max(
      0,
      intake.fat -
        DAILY_TARGETS.fat
    ),

    fiber: Math.max(
      0,
      intake.fiber -
        DAILY_TARGETS.fiber
    ),

    addedSugar: Math.max(
      0,
      intake.addedSugar -
        DAILY_TARGETS.addedSugar
    ),

    sodium: Math.max(
      0,
      intake.sodium -
        DAILY_TARGETS.sodium
    ),
  };

  // For today's recommendation engine.
  const deficiencies = {
    calories:
      Math.max(
        0,
        DAILY_TARGETS.calories -
          intake.calories
      ) /
      DAILY_TARGETS.calories,

    protein:
      Math.max(
        0,
        DAILY_TARGETS.protein -
          intake.protein
      ) /
      DAILY_TARGETS.protein,

    fat:
      Math.max(
        0,
        DAILY_TARGETS.fat -
          intake.fat
      ) /
      DAILY_TARGETS.fat,

    fiber:
      Math.max(
        0,
        DAILY_TARGETS.fiber -
          intake.fiber
      ) /
      DAILY_TARGETS.fiber,
  };

  const focus = Object.entries(
    deficiencies
  )
    .sort(
      ([, a], [, b]) => b - a
    )
    .map(([nutrient]) => nutrient);

  return {
    date,
    tracked: Boolean(row),
    intake: roundNutrients(intake),
    target: DAILY_TARGETS,
    remaining: roundNutrients(
      remaining
    ),
    exceeded: roundNutrients(
      exceeded
    ),
    focus,
  };
}

export async function getWeeklyNutrition(
  customerId: string
) {
  const today = getIndiaDate();
  const weekStart = getMonday(today);

  const { data: rows, error } =
    await supabaseAdmin
      .from("customer_nutrition_daily")
      .select(`
        date,
        calories,
        protein_g,
        carbs_g,
        fat_g,
        fiber_g,
        added_sugar_g,
        sodium_mg
      `)
      .eq("customer_id", customerId)
      .gte("date", weekStart)
      .lte("date", today)
      .order("date", {
        ascending: true,
      });

  if (error) {
    throw new Error(error.message);
  }

  const rowMap = new Map(
    (rows ?? []).map((row) => [
      row.date,
      row,
    ])
  );

  // ------------------------------------
  // Daily analysis
  // ------------------------------------

  const daily = [];

  let currentDate = weekStart;

  while (currentDate <= today) {
    const row =
      rowMap.get(currentDate);

    if (!row) {
      daily.push({
        date: currentDate,
        tracked: false,
        intake: null,
        remaining: null,
        exceeded: null,
        requirements: null,
      });
    } else {
      const intake =
        rowToNutrients(row);

      const remaining: Nutrients = {
        calories: Math.max(
          0,
          DAILY_TARGETS.calories -
            intake.calories
        ),

        protein: Math.max(
          0,
          DAILY_TARGETS.protein -
            intake.protein
        ),

        fat: Math.max(
          0,
          DAILY_TARGETS.fat -
            intake.fat
        ),

        fiber: Math.max(
          0,
          DAILY_TARGETS.fiber -
            intake.fiber
        ),

        addedSugar: Math.max(
          0,
          DAILY_TARGETS.addedSugar -
            intake.addedSugar
        ),

        sodium: Math.max(
          0,
          DAILY_TARGETS.sodium -
            intake.sodium
        ),
      };

      const exceeded: Nutrients = {
        calories: Math.max(
          0,
          intake.calories -
            DAILY_TARGETS.calories
        ),

        protein: Math.max(
          0,
          intake.protein -
            DAILY_TARGETS.protein
        ),

        fat: Math.max(
          0,
          intake.fat -
            DAILY_TARGETS.fat
        ),

        fiber: Math.max(
          0,
          intake.fiber -
            DAILY_TARGETS.fiber
        ),

        addedSugar: Math.max(
          0,
          intake.addedSugar -
            DAILY_TARGETS.addedSugar
        ),

        sodium: Math.max(
          0,
          intake.sodium -
            DAILY_TARGETS.sodium
        ),
      };

      daily.push({
        date: currentDate,
        tracked: true,
        intake: roundNutrients(
          intake
        ),
        remaining: roundNutrients(
          remaining
        ),
        exceeded: roundNutrients(
          exceeded
        ),
        requirements:
          getDailyRequirementStatus(
            intake
          ),
      });
    }

    currentDate = addDays(
      currentDate,
      1
    );
  }

  // ------------------------------------
  // Overall weekly intake
  // ------------------------------------

  const total =
    emptyNutrients();

  for (const row of rows ?? []) {
    addNutrients(
      total,
      rowToNutrients(row)
    );
  }

  const trackedDays =
    rows?.length ?? 0;

  const averagePerDay =
    trackedDays === 0
      ? emptyNutrients()
      : {
          calories:
            total.calories /
            trackedDays,

          protein:
            total.protein /
            trackedDays,

          fat:
            total.fat /
            trackedDays,

          fiber:
            total.fiber /
            trackedDays,

          addedSugar:
            total.addedSugar /
            trackedDays,

          sodium:
            total.sodium /
            trackedDays,
        };

  // ------------------------------------
  // Requirement analysis
  // ------------------------------------

  const requirements =
    calculateWeeklyRequirements(
      rows ?? []
    );

  // ------------------------------------
  // What should user focus on?
  // ------------------------------------

  function calculateFocus(
  average: Nutrients
) {
  const gaps = NUTRIENTS.map(
    (nutrient) => {
      const target =
        DAILY_TARGETS[nutrient];

      const value =
        average[nutrient];

      let gapPercent = 0;

      if (
        LIMIT_TARGETS.includes(
          nutrient
        )
      ) {
        // For sugar/sodium,
        // being ABOVE target is bad.
        gapPercent =
          Math.max(
            0,
            ((value - target) /
              target) *
              100
          );
      } else {
        // For calories/protein/fat/fiber,
        // being BELOW target is the gap.
        gapPercent =
          Math.max(
            0,
            ((target - value) /
              target) *
              100
          );
      }

      return {
        nutrient,
        average: Number(
          value.toFixed(1)
        ),
        target,
        gapPercent: Number(
          gapPercent.toFixed(1)
        ),
      };
    }
  );

  return gaps
    .filter(
      (item) =>
        item.gapPercent > 0
    )
    .sort(
      (a, b) =>
        b.gapPercent -
        a.gapPercent
    );
}
  const focusMore =
    calculateFocus(
      averagePerDay
    );

  // ------------------------------------
  // Overall heuristic score
  // ------------------------------------
function calculateNutritionBalanceScore(
  average: Nutrients
): number {
  const scores: number[] = [];

  // Calories:
  // closer to target = better
  scores.push(
    Math.max(
      0,
      100 -
        (
          Math.abs(
            average.calories -
              DAILY_TARGETS.calories
          ) /
          DAILY_TARGETS.calories
        ) *
          100
    )
  );

  // Protein:
  // meeting target = full points
  scores.push(
    Math.min(
      100,
      (
        average.protein /
        DAILY_TARGETS.protein
      ) * 100
    )
  );

  // Fiber
  scores.push(
    Math.min(
      100,
      (
        average.fiber /
        DAILY_TARGETS.fiber
      ) * 100
    )
  );

  // Fat:
  // closer to target = better
  scores.push(
    Math.max(
      0,
      100 -
        (
          Math.abs(
            average.fat -
              DAILY_TARGETS.fat
          ) /
          DAILY_TARGETS.fat
        ) *
          100
    )
  );

  // Added sugar:
  // lower is better
  scores.push(
    Math.max(
      0,
      Math.min(
        100,
        (
          (
            DAILY_TARGETS.addedSugar -
            average.addedSugar
          ) /
          DAILY_TARGETS.addedSugar
        ) * 100
      )
    )
  );

  // Sodium:
  // lower is better
  scores.push(
    Math.max(
      0,
      Math.min(
        100,
        (
          (
            DAILY_TARGETS.sodium -
            average.sodium
          ) /
          DAILY_TARGETS.sodium
        ) * 100
      )
    )
  );

  const score =
    scores.reduce(
      (sum, value) =>
        sum + value,
      0
    ) / scores.length;

  return Math.round(score);
}

  const nutritionBalanceScore =
    trackedDays === 0
      ? null
      : calculateNutritionBalanceScore(
          averagePerDay
        );

  return {
    week: {
      start: weekStart,
      end: today,
    },

    trackedDays,

    overallIntake: {
      total: roundNutrients(total),

      averagePerDay:
        roundNutrients(
          averagePerDay
        ),
    },

    requirements,

    focusMore,

    nutritionBalanceScore,

    daily,
  };
}

function getDailyRequirementStatus(
  intake: Nutrients
) {
  return {
    calories:
      intake.calories >=
      DAILY_TARGETS.calories,

    protein:
      intake.protein >=
      DAILY_TARGETS.protein,

    fat:
      intake.fat >=
      DAILY_TARGETS.fat,

    fiber:
      intake.fiber >=
      DAILY_TARGETS.fiber,

    addedSugar:
      intake.addedSugar <=
      DAILY_TARGETS.addedSugar,

    sodium:
      intake.sodium <=
      DAILY_TARGETS.sodium,
  };
}

function calculateWeeklyRequirements(
  rows: any[]
) {
  const trackedDays =
    rows.length;

  if (trackedDays === 0) {
    return {
      trackedDays: 0,
    };
  }

  const result: any = {};

  for (
    const nutrient of NUTRIENTS
  ) {
    let metDays = 0;

    for (const row of rows) {
      const intake =
        rowToNutrients(row);

      const value =
        intake[nutrient];

      const target =
        DAILY_TARGETS[nutrient];

      const met =
        LIMIT_TARGETS.includes(
          nutrient
        )
          ? value <= target
          : value >= target;

      if (met) {
        metDays++;
      }
    }

    result[nutrient] = {
      metDays,
      trackedDays,
      percentage: Number(
        (
          (metDays /
            trackedDays) *
          100
        ).toFixed(1)
      ),

      met:
        metDays === trackedDays,
    };
  }

  return result;
}

