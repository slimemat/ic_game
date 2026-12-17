import { evaluateUnlockCondition } from "../logic/unlockConditions.js";

/**
 * Declarative Challenges Catalog.
 *
 * Defines visibility, story-driven unlock conditions, Hard mode prerequisites,
 * and grind XP payouts for every minigame in the Challenges tab.
 * Kept in pure JS (synced with `src/data/games.json` via unit tests) so both
 * Vite and Node's native test runner can import it directly.
 */
export const CHALLENGES_CATALOG = Object.freeze([
  Object.freeze({
    id: "test-platformer",
    number: "01",
    category: "platform",
    icon: "gamepad",
    previewImage: null,
    companyId: "logicompany",
    visibleByDefault: false,
    unlockCondition: Object.freeze({ type: "free" }),
    unlockHintKey: "",
    supportsHard: false,
    hardUnlockCondition: null,
    hardUnlockHintKey: "",
    challengeXp: Object.freeze({
      normal: Object.freeze({ perLevel: 0, completionBonus: 0 }),
      hard: Object.freeze({ perLevel: 0, completionBonus: 0 }),
    }),
  }),
  Object.freeze({
    id: "pattern-recognition",
    number: "03",
    category: "logic",
    icon: "sparkles",
    previewImage: null,
    companyId: "logicompany",
    visibleByDefault: true,
    unlockCondition: Object.freeze({
      type: "stage_completed",
      stageId: "stage-1-intern-onboarding",
    }),
    unlockHintKey: "hub.challenges.unlock_hint.pattern_recognition",
    supportsHard: true,
    hardUnlockCondition: Object.freeze({
      type: "stage_completed",
      stageId: "stage-2-corrupted-archives",
    }),
    hardUnlockHintKey: "hub.challenges.hard_hint.pattern_recognition",
    challengeXp: Object.freeze({
      normal: Object.freeze({ perLevel: 12, completionBonus: 40 }),
      hard: Object.freeze({ perLevel: 20, completionBonus: 70 }),
    }),
  }),
  Object.freeze({
    id: "matrix-mirror",
    number: "05",
    category: "educational",
    icon: "grid",
    previewImage: null,
    companyId: "logicompany",
    visibleByDefault: true,
    unlockCondition: Object.freeze({
      type: "stage_completed",
      stageId: "stage-4-matrix-manipulation",
    }),
    unlockHintKey: "hub.challenges.unlock_hint.matrix_mirror",
    supportsHard: true,
    hardUnlockCondition: Object.freeze({
      type: "stage_completed",
      stageId: "stage-5-matrix-hard",
    }),
    hardUnlockHintKey: "hub.challenges.hard_hint.matrix_mirror",
    challengeXp: Object.freeze({
      normal: Object.freeze({ perLevel: 15, completionBonus: 50 }),
      hard: Object.freeze({ perLevel: 25, completionBonus: 80 }),
    }),
  }),
  Object.freeze({
    id: "charade-game",
    number: "06",
    category: "logic",
    icon: "search",
    previewImage: null,
    companyId: "logicompany",
    visibleByDefault: true,
    unlockCondition: Object.freeze({
      type: "stage_completed",
      stageId: "stage-5-matrix-hard",
    }),
    unlockHintKey: "hub.challenges.unlock_hint.charade_game",
    supportsHard: false,
    hardUnlockCondition: null,
    hardUnlockHintKey: "",
    challengeXp: Object.freeze({
      normal: Object.freeze({ perLevel: 35, completionBonus: 60 }),
      hard: Object.freeze({ perLevel: 35, completionBonus: 60 }),
    }),
  }),
  Object.freeze({
    id: "python-blocks",
    number: "07",
    category: "educational",
    icon: "code",
    previewImage: null,
    companyId: "partner_dev",
    visibleByDefault: true,
    unlockCondition: Object.freeze({
      type: "rank_reached",
      rankId: "junior_analyst",
    }),
    unlockHintKey: "hub.challenges.unlock_hint.python_blocks",
    supportsHard: true,
    hardUnlockCondition: Object.freeze({
      type: "rank_reached",
      rankId: "junior_analyst",
    }),
    hardUnlockHintKey: "hub.challenges.hard_hint.python_blocks",
    challengeXp: Object.freeze({
      normal: Object.freeze({ perLevel: 15, completionBonus: 50 }),
      hard: Object.freeze({ perLevel: 30, completionBonus: 90 }),
    }),
  }),
]);

/**
 * Returns the catalog entry for a minigame ID.
 * @param {string} gameId
 */
export function getChallengeConfig(gameId) {
  return CHALLENGES_CATALOG.find((entry) => entry.id === gameId) || null;
}

/**
 * Returns XP configuration for a minigame and difficulty mode.
 * @param {string} gameId
 * @param {"normal" | "hard"} [difficulty="normal"]
 */
export function getChallengeXpConfig(gameId, difficulty = "normal") {
  const entry = getChallengeConfig(gameId);
  if (!entry) return { perLevel: 0, completionBonus: 0 };
  const mode = difficulty === "hard" ? "hard" : "normal";
  return entry.challengeXp?.[mode] || { perLevel: 0, completionBonus: 0 };
}

/**
 * Filters and evaluates unlock states for all Challenges Tab entries.
 * @param {Record<string, unknown>} [unlockContext={}]
 */
export function resolveChallengesList(unlockContext = {}) {
  const showHidden = Boolean(unlockContext?.cheats?.showHiddenGames);

  return CHALLENGES_CATALOG.filter(
    (entry) => entry.visibleByDefault || showHidden,
  ).map((entry) => {
    const unlock = evaluateUnlockCondition(
      entry.unlockCondition,
      unlockContext,
    );
    const hardUnlock = entry.supportsHard
      ? evaluateUnlockCondition(entry.hardUnlockCondition, unlockContext)
      : {
          unlocked: false,
          unlockedByCheat: false,
          type: "none",
          current: 0,
          target: 1,
          remaining: 1,
          progressPercent: 0,
        };

    return {
      ...entry,
      unlock,
      hardUnlock,
    };
  });
}
