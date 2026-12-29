export const WORKDAY_PERIODS = Object.freeze({
  MORNING: "morning",
  LUNCH: "lunch",
  AFTERNOON: "afternoon",
  OVERTIME: "overtime",
});

export const WORKDAY_PRE_START_MINUTES = 8 * 60; // 08:00
export const WORKDAY_START_MINUTES = 8 * 60 + 30; // 08:30
export const STAGE_2_EXTENDED_START_MINUTES = 11 * 60 + 30; // 11:30
export const LUNCH_START_MINUTES = 12 * 60; // 12:00
export const MATRIX_AFTERNOON_START_MINUTES = 13 * 60; // 13:00
export const AFTERNOON_START_MINUTES = 13 * 60 + 30; // 13:30
export const INTERN_SHIFT_END_MINUTES = 14 * 60 + 30; // 14:30
export const DUSK_START_MINUTES = 16 * 60; // 16:00
export const WORKDAY_END_MINUTES = 17 * 60; // 17:00
export const OVERTIME_START_MINUTES = 18 * 60 + 30; // 18:30
export const DAY_TRANSITION_WINDOW_MINUTES = 90;
export const MAX_DAY_MINUTES = 23 * 60; // 23:00

/**
 * Formats minutes since 00:00 as "HH:MM".
 * @param {number} minutesOfDay
 * @returns {string}
 */
export function formatWorkdayTime(minutesOfDay) {
  const safe = Math.max(0, Math.round(Number(minutesOfDay) || 0)) % 1440;
  const hours = String(Math.floor(safe / 60)).padStart(2, "0");
  const minutes = String(safe % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Resolves the narrative workday period for a given time of day.
 * @param {number} minutesOfDay
 * @param {{ forceOvertime?: boolean }} [options]
 * @returns {"morning" | "lunch" | "afternoon" | "overtime"}
 */
export function resolveWorkdayPeriod(
  minutesOfDay,
  { forceOvertime = false } = {},
) {
  const mins = Math.max(0, Number(minutesOfDay) || 0);
  if (forceOvertime || mins >= WORKDAY_END_MINUTES) {
    return WORKDAY_PERIODS.OVERTIME;
  }
  if (mins >= AFTERNOON_START_MINUTES) {
    return WORKDAY_PERIODS.AFTERNOON;
  }
  if (mins >= LUNCH_START_MINUTES) {
    return WORKDAY_PERIODS.LUNCH;
  }
  return WORKDAY_PERIODS.MORNING;
}

/**
 * Creates a normalized workday clock state.
 * @param {number} [day=1]
 * @param {number} [minutesOfDay=WORKDAY_START_MINUTES]
 * @param {"morning" | "lunch" | "afternoon" | "overtime"} [period]
 */
export function createInitialWorkdayClock(
  day = 1,
  minutesOfDay = WORKDAY_START_MINUTES,
  period,
) {
  const safeDay = Math.max(1, Math.trunc(Number(day) || 1));
  const safeMinutes = Math.max(0, Math.round(Number(minutesOfDay) || 0));
  const resolvedPeriod = Object.values(WORKDAY_PERIODS).includes(period)
    ? period
    : resolveWorkdayPeriod(safeMinutes);

  return {
    day: safeDay,
    minutesOfDay: safeMinutes,
    period: resolvedPeriod,
  };
}

/**
 * Advances the workday clock by deltaMinutes while keeping the current day.
 * @param {{ day?: number, minutesOfDay?: number, period?: string }} clock
 * @param {number} deltaMinutes
 * @param {{ forceOvertime?: boolean }} [options]
 */
export function advanceWorkdayClock(
  clock,
  deltaMinutes,
  { forceOvertime = false } = {},
) {
  const base = normalizeWorkdayClock(clock);
  const delta = Math.max(0, Math.round(Number(deltaMinutes) || 0));
  const nextMinutes = Math.min(23 * 60 + 50, base.minutesOfDay + delta);
  return {
    day: base.day,
    minutesOfDay: nextMinutes,
    period: resolveWorkdayPeriod(nextMinutes, {
      forceOvertime: forceOvertime || base.period === WORKDAY_PERIODS.OVERTIME,
    }),
  };
}

/**
 * Validates and normalizes persisted workday clock state.
 * @param {unknown} raw
 * @param {number} [fallbackDay=1]
 */
export function normalizeWorkdayClock(raw, fallbackDay = 1) {
  if (!raw || typeof raw !== "object") {
    return createInitialWorkdayClock(fallbackDay);
  }
  const day = Math.max(1, Math.trunc(Number(raw.day) || fallbackDay || 1));
  const minutesOfDay = Math.min(
    23 * 60 + 59,
    Math.max(0, Math.round(Number(raw.minutesOfDay) || WORKDAY_START_MINUTES)),
  );
  const period = Object.values(WORKDAY_PERIODS).includes(raw.period)
    ? raw.period
    : resolveWorkdayPeriod(minutesOfDay);

  return { day, minutesOfDay, period };
}

/**
 * Resolves the scheduled start time (minutes since 00:00) for a story stage,
 * accounting for the Stage 2 late-shift decision.
 *
 * @param {Record<string, any> | null | undefined} stage
 * @param {Record<string, any> | null | undefined} [storyDecisions={}]
 * @returns {number | null}
 */
export function resolveStageStartMinutes(stage, storyDecisions = {}) {
  const workday = stage?.workday;
  if (!workday) return null;
  if (
    stage.stageNumber === 2 &&
    storyDecisions?.stage2TimeOfDay === "night" &&
    Number.isFinite(workday.nightStartMinutes)
  ) {
    return workday.nightStartMinutes;
  }
  return Number.isFinite(workday.startMinutes) ? workday.startMinutes : null;
}

/**
 * Determines whether a story stage ends at or after DUSK_START_MINUTES (16:00)
 * and should display the sunset sky effect. Single source of truth reused by
 * mini-games and tests.
 *
 * @param {Record<string, any> | null | undefined} stage
 * @param {Record<string, any> | null | undefined} [storyDecisions={}]
 * @returns {boolean}
 */
export function isStageLateShift(stage, storyDecisions = {}) {
  if (!stage?.workday) return false;
  const startMinutes = resolveStageStartMinutes(stage, storyDecisions);
  if (!Number.isFinite(startMinutes)) return false;
  const duration = Math.max(0, Number(stage.workday.durationMinutes) || 0);
  return startMinutes + duration >= DUSK_START_MINUTES;
}

/**
 * Aggregates daily activities, XP, stars, choices, and learnings into a Visual Novel summary.
 * @param {{
 *   day: number,
 *   dailyLog?: Array<Record<string, any>>,
 *   perception?: string | null,
 * }} params
 */
export function buildDaySummary({ day, dailyLog = [], perception = null }) {
  const safeDay = Math.max(1, Math.trunc(Number(day) || 1));
  const entries = Array.isArray(dailyLog)
    ? dailyLog.filter((item) => item && item.kind !== "choice")
    : [];
  const choiceEntries = Array.isArray(dailyLog)
    ? dailyLog.filter((item) => item && item.kind === "choice")
    : [];

  const totalXp = entries.reduce(
    (sum, item) => sum + Math.max(0, Number(item.xpEarned) || 0),
    0,
  );
  const starValues = entries
    .map((item) => Number(item.stars))
    .filter((s) => Number.isFinite(s) && s > 0);
  const averageStars = starValues.length
    ? Math.round(
        (starValues.reduce((sum, s) => sum + s, 0) / starValues.length) * 10,
      ) / 10
    : 3;

  const learnedKeys = [
    ...new Set(entries.map((item) => item.learnedKey).filter(Boolean)),
  ];

  const rawChoiceKeys = [
    ...choiceEntries.map((item) => item.choiceKey),
    ...entries.flatMap((item) =>
      Array.isArray(item.choiceKeys) ? item.choiceKeys : [],
    ),
  ].filter(Boolean);
  const choiceKeys = [...new Set(rawChoiceKeys)];

  return {
    day: safeDay,
    totalXp,
    tasksCount: entries.length,
    averageStars,
    entries,
    learnedKeys,
    choiceKeys,
    perception: perception || null,
  };
}
