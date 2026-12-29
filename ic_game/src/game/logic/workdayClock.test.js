import test from "node:test";
import assert from "node:assert/strict";
import {
  WORKDAY_PERIODS,
  advanceWorkdayClock,
  buildDaySummary,
  createInitialWorkdayClock,
  formatWorkdayTime,
  normalizeWorkdayClock,
  resolveWorkdayPeriod,
} from "./workdayClock.js";

test("formatWorkdayTime e resolveWorkdayPeriod: formatam horários e períodos corretamente", () => {
  assert.equal(formatWorkdayTime(510), "08:30");
  assert.equal(formatWorkdayTime(810), "13:30");
  assert.equal(formatWorkdayTime(1110), "18:30");

  assert.equal(resolveWorkdayPeriod(510), WORKDAY_PERIODS.MORNING);
  assert.equal(resolveWorkdayPeriod(720), WORKDAY_PERIODS.LUNCH);
  assert.equal(resolveWorkdayPeriod(810), WORKDAY_PERIODS.AFTERNOON);
  assert.equal(resolveWorkdayPeriod(1080), WORKDAY_PERIODS.OVERTIME);
  assert.equal(
    resolveWorkdayPeriod(600, { forceOvertime: true }),
    WORKDAY_PERIODS.OVERTIME,
  );
});

test("advanceWorkdayClock e normalizeWorkdayClock: avançam minutos mantendo invariantes", () => {
  const initial = createInitialWorkdayClock(1);
  assert.deepEqual(initial, {
    day: 1,
    minutesOfDay: 510,
    period: WORKDAY_PERIODS.MORNING,
  });

  const afternoon = advanceWorkdayClock(initial, 300);
  assert.equal(afternoon.minutesOfDay, 810);
  assert.equal(afternoon.period, WORKDAY_PERIODS.AFTERNOON);

  const normalized = normalizeWorkdayClock({ day: -2, minutesOfDay: 900 });
  assert.equal(normalized.day, 1);
  assert.equal(normalized.period, WORKDAY_PERIODS.AFTERNOON);
});

test("buildDaySummary: consolida entregas, XP, estrelas, escolhas e aprendizados", () => {
  const summary = buildDaySummary({
    day: 2,
    perception: "challenging",
    dailyLog: [
      {
        id: "s3",
        kind: "stage",
        titleKey: "story.stages.stage3.title",
        stars: 3,
        xpEarned: 315,
        learnedKey: "story.workday.learned.stage3",
      },
      {
        id: "c1",
        kind: "choice",
        choiceKey: "story.workday.choices.accepted_matrix_hard",
      },
      {
        id: "s4",
        kind: "stage",
        titleKey: "story.stages.stage4.title",
        stars: 2,
        xpEarned: 450,
        learnedKey: "story.workday.learned.stage4",
      },
    ],
  });

  assert.equal(summary.day, 2);
  assert.equal(summary.tasksCount, 2);
  assert.equal(summary.totalXp, 765);
  assert.equal(summary.averageStars, 2.5);
  assert.equal(summary.perception, "challenging");
  assert.deepEqual(summary.learnedKeys, [
    "story.workday.learned.stage3",
    "story.workday.learned.stage4",
  ]);
  assert.deepEqual(summary.choiceKeys, [
    "story.workday.choices.accepted_matrix_hard",
  ]);
});
