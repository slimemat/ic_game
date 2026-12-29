import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  CHALLENGES_CATALOG,
  getChallengeXpConfig,
  resolveChallengesList,
} from "./challengesCatalog.js";

const ptBR = JSON.parse(
  fs.readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);
const gamesJson = JSON.parse(
  fs.readFileSync(new URL("../../data/games.json", import.meta.url), "utf8"),
);

function resolveI18nPath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("CHALLENGES_CATALOG: mantém paridade com games.json e oculta test-platformer por padrão", () => {
  const jsonIds = gamesJson.map((g) => g.id).sort();
  const catalogIds = CHALLENGES_CATALOG.map((g) => g.id).sort();
  assert.deepEqual(catalogIds, jsonIds);

  const defaultVisible = resolveChallengesList({});
  assert.equal(
    defaultVisible.some((g) => g.id === "test-platformer"),
    false,
  );
  assert.equal(defaultVisible.length, 4);

  const withDevMode = resolveChallengesList({
    cheats: { showHiddenGames: true },
  });
  assert.equal(
    withDevMode.some((g) => g.id === "test-platformer"),
    true,
  );
});

test("resolveChallengesList: desbloqueia progressivamente pela história e via UNLOCKLEVELS", () => {
  const fresh = resolveChallengesList({
    totalXp: 0,
    currentRankId: "intern",
    completedStageIds: [],
  });
  assert.equal(
    fresh.every((g) => g.unlock.unlocked === false),
    true,
  );

  const afterStage1 = resolveChallengesList({
    totalXp: 200,
    currentRankId: "intern",
    completedStageIds: ["stage-1-intern-onboarding"],
  });
  const pattern = afterStage1.find((g) => g.id === "pattern-recognition");
  assert.equal(pattern.unlock.unlocked, true);
  assert.equal(pattern.hardUnlock.unlocked, false);

  const charadeLocked = afterStage1.find((g) => g.id === "charade-game");
  assert.equal(charadeLocked.unlock.unlocked, false);

  const afterDevAttempt = resolveChallengesList({
    totalXp: 2000,
    currentRankId: "junior_analyst",
    hasAttemptedDevTrack: true,
    devTrackStatus: "in_progress",
  });
  const charadeUnlocked = afterDevAttempt.find((g) => g.id === "charade-game");
  assert.equal(charadeUnlocked.unlock.unlocked, true);
  assert.equal(charadeUnlocked.unlock.unlockedByCheat, false);

  const cheated = resolveChallengesList({
    totalXp: 0,
    currentRankId: "intern",
    completedStageIds: [],
    cheats: { unlockAllLevels: true },
  });
  assert.equal(
    cheated.every((g) => g.unlock.unlocked),
    true,
  );
  assert.equal(
    cheated.every((g) => g.unlock.unlockedByCheat),
    true,
  );
});

test("CHALLENGES_CATALOG: todas as chaves i18n de desbloqueio e XP são válidas", () => {
  for (const entry of CHALLENGES_CATALOG) {
    if (entry.unlockHintKey) {
      assert.ok(
        resolveI18nPath(ptBR, entry.unlockHintKey),
        `Chave ausente: ${entry.unlockHintKey}`,
      );
    }
    if (entry.hardUnlockHintKey) {
      assert.ok(
        resolveI18nPath(ptBR, entry.hardUnlockHintKey),
        `Chave ausente: ${entry.hardUnlockHintKey}`,
      );
    }
  }
  assert.ok(getChallengeXpConfig("pattern-recognition", "hard").perLevel > 0);
});
