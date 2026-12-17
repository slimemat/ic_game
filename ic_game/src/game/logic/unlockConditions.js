/**
 * Extensible Unlock Condition Engine (Open/Closed Principle).
 *
 * New condition types (e.g. `{ type: "level_stars", levelId, minStars }`)
 * can be registered via `registerUnlockEvaluator` without modifying core logic
 * or UI components.
 */

import { RANKS } from "../data/progressionConfig.js";

const UNLOCK_EVALUATORS = new Map();

function buildResult({
  unlocked,
  type,
  current,
  target,
  unlockedByCheat = false,
}) {
  const safeTarget = Math.max(0, Number(target) || 0);
  const safeCurrent = Math.max(0, Number(current) || 0);
  const remaining = Math.max(0, safeTarget - safeCurrent);
  const progressPercent =
    safeTarget <= 0
      ? unlocked
        ? 100
        : 0
      : Math.min(100, Math.round((safeCurrent / safeTarget) * 100));

  return {
    unlocked: Boolean(unlocked),
    unlockedByCheat: Boolean(unlockedByCheat),
    type,
    current: safeCurrent,
    target: safeTarget,
    remaining,
    progressPercent,
  };
}

/**
 * Registers or overrides an unlock condition evaluator by type.
 * @param {string} type
 * @param {(condition: Record<string, unknown>, context: Record<string, unknown>) => ReturnType<typeof buildResult>} evaluatorFn
 */
export function registerUnlockEvaluator(type, evaluatorFn) {
  if (!type || typeof evaluatorFn !== "function") {
    throw new TypeError(
      "registerUnlockEvaluator requires a valid type and function.",
    );
  }
  UNLOCK_EVALUATORS.set(type, evaluatorFn);
}

// Built-in: always unlocked
registerUnlockEvaluator("free", () =>
  buildResult({ unlocked: true, type: "free", current: 1, target: 1 }),
);

// Built-in: passive cumulative XP milestone (never deducts XP)
registerUnlockEvaluator("xp", (condition, context) => {
  const requiredXp = Math.max(0, Number(condition?.requiredXp) || 0);
  const totalXp = Math.max(0, Number(context?.totalXp) || 0);
  return buildResult({
    unlocked: totalXp >= requiredXp,
    type: "xp",
    current: totalXp,
    target: requiredXp,
  });
});

// Built-in: single story stage completed
registerUnlockEvaluator("stage_completed", (condition, context) => {
  const stageId = condition?.stageId;
  const completedIds = Array.isArray(context?.completedStageIds)
    ? context.completedStageIds
    : [];
  const met = Boolean(stageId) && completedIds.includes(stageId);
  return buildResult({
    unlocked: met,
    type: "stage_completed",
    current: met ? 1 : 0,
    target: 1,
  });
});

// Built-in: any of the listed story stages completed
registerUnlockEvaluator("any_stage_completed", (condition, context) => {
  const stageIds = Array.isArray(condition?.stageIds)
    ? condition.stageIds.filter(Boolean)
    : [];
  const completedIds = Array.isArray(context?.completedStageIds)
    ? context.completedStageIds
    : [];
  const met = stageIds.some((id) => completedIds.includes(id));
  return buildResult({
    unlocked: met,
    type: "any_stage_completed",
    current: met ? 1 : 0,
    target: 1,
  });
});

// Built-in: all listed story stages completed
registerUnlockEvaluator("all_stages_completed", (condition, context) => {
  const stageIds = Array.isArray(condition?.stageIds)
    ? condition.stageIds.filter(Boolean)
    : [];
  const completedIds = Array.isArray(context?.completedStageIds)
    ? context.completedStageIds
    : [];
  const doneCount = stageIds.filter((id) => completedIds.includes(id)).length;
  return buildResult({
    unlocked: stageIds.length > 0 && doneCount >= stageIds.length,
    type: "all_stages_completed",
    current: doneCount,
    target: stageIds.length,
  });
});

// Built-in: career rank reached
registerUnlockEvaluator("rank_reached", (condition, context) => {
  const targetRankId = condition?.rankId;
  const targetIdx = RANKS.findIndex((r) => r.id === targetRankId);
  const currentIdx = RANKS.findIndex((r) => r.id === context?.currentRankId);
  if (targetIdx === -1) {
    return buildResult({
      unlocked: false,
      type: "rank_reached",
      current: 0,
      target: 1,
    });
  }
  const safeCurrent = Math.max(0, currentIdx);
  return buildResult({
    unlocked: currentIdx >= targetIdx,
    type: "rank_reached",
    current: safeCurrent,
    target: targetIdx,
  });
});

// Built-in: player attempted the partner dev track at least once
registerUnlockEvaluator("dev_track_attempted", (_condition, context) => {
  const attempted =
    Boolean(context?.hasAttemptedDevTrack) ||
    ["in_progress", "paused", "completed"].includes(context?.devTrackStatus);
  return buildResult({
    unlocked: attempted,
    type: "dev_track_attempted",
    current: attempted ? 1 : 0,
    target: 1,
  });
});

/**
 * Evaluates whether an item's unlock condition is met in the given player context.
 * Supports non-destructive `cheats.unlockAllLevels` override without mutating XP or stage records.
 * @param {{ type?: string, ignoreCheatOverride?: boolean } | null | undefined} condition
 * @param {{ totalXp?: number, currentRankId?: string, completedStageIds?: string[], levelStars?: Record<string, number>, cheats?: { unlockAllLevels?: boolean } }} [context={}]
 */
export function evaluateUnlockCondition(condition, context = {}) {
  const type = condition?.type || "free";
  const evaluator = UNLOCK_EVALUATORS.get(type);
  const result = evaluator
    ? evaluator(condition, context)
    : buildResult({ unlocked: false, type, current: 0, target: 1 });

  if (
    !result.unlocked &&
    Boolean(context?.cheats?.unlockAllLevels) &&
    !condition?.ignoreCheatOverride
  ) {
    return {
      ...result,
      unlocked: true,
      unlockedByCheat: true,
    };
  }

  return {
    ...result,
    unlockedByCheat: Boolean(result.unlockedByCheat),
  };
}
