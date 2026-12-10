import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHARADE_LEVELS } from "../data/CharadeLevels.js";
import { CHARADE_TUTORIAL_STEPS } from "../data/charadeTutorialSteps.js";
import {
  createEmptyGrid,
  evaluateAllClues,
  findAllValidSolutions,
  findRowDuplicates,
  validateLevelSolution,
} from "./charadeRules.js";

const ptBR = JSON.parse(
  fs.readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);

function resolvePath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("CHARADE_LEVELS: possui 3 fases com solucao unica valida e sem conflitos", () => {
  assert.equal(CHARADE_LEVELS.length, 3);

  for (const level of CHARADE_LEVELS) {
    const solutions = findAllValidSolutions(level);
    assert.equal(
      solutions.length,
      1,
      `A fase ${level.id} deve ter exatamente 1 solucao logica unica, mas encontrou ${solutions.length}`,
    );

    const grid = solutions[0];
    const cluesEval = evaluateAllClues(level, grid);
    assert.equal(cluesEval.invalidCount, 0);
    assert.equal(cluesEval.validCount, level.clues.length);

    const validation = validateLevelSolution(level, grid);
    assert.equal(validation.isComplete, true);
    assert.equal(validation.hasDuplicates, false);
    assert.equal(validation.isCorrect, true);
  }
});

test("evaluateAllClues: identifica pendente, correto e conflito em tempo real", () => {
  const level1 = CHARADE_LEVELS[0];
  const grid = createEmptyGrid(level1.categories, level1.columns.length);

  let status = evaluateAllClues(level1, grid);
  assert.equal(status.validCount, 0);
  assert.equal(status.invalidCount, 0);

  grid.analyst[1] = "beto";
  status = evaluateAllClues(level1, grid);
  assert.equal(status.items[0].status, "valid");

  grid.analyst[2] = "caio";
  grid.language[1] = "java";
  status = evaluateAllClues(level1, grid);
  assert.equal(status.items[4].status, "invalid");
});

test("findRowDuplicates: detecta opcao repetida na mesma categoria", () => {
  const level1 = CHARADE_LEVELS[0];
  const grid = createEmptyGrid(level1.categories, level1.columns.length);
  grid.analyst[0] = "ana";
  grid.analyst[2] = "ana";

  const dupes = findRowDuplicates(grid, level1.categories);
  assert.equal(dupes.length, 1);
  assert.equal(dupes[0].optionId, "ana");
  assert.deepEqual(dupes[0].colIndices, [0, 2]);
});

test("CHARADE_LEVELS: todas as chaves i18n existem em pt-BR.json e nao contem emojis", () => {
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const sharedKeys = [
    "charade.hint_button_aria",
    "charade.hint_button_label",
    "charade.restart_game",
    "charade.clues_hint",
    "charade.grid_progress",
    "charade.clue_toggle_aria",
    "charade.hint_tab_reveal",
    "charade.hint_tab_reveal_aria",
    "charade.hint_confirm_title",
    "charade.hint_reveal_btn",
    "charade.hint_cancel_btn",
    "charade.hint_xp_warning",
    "charade.hint_revealed_msg",
    "charade.hint_already_complete",
    "charade.stats_no_xp_hint",
    "charade.tutorial.bot_name",
    "charade.tutorial.dialog_label",
    ...CHARADE_TUTORIAL_STEPS.flatMap((step) => [step.titleKey, step.bodyKey]),
  ];

  for (const key of sharedKeys) {
    const text = resolvePath(ptBR, key);
    assert.ok(text, `Chave ausente em pt-BR.json: ${key}`);
    assert.equal(
      emojiRegex.test(text),
      false,
      `Texto com emoji nao permitido em ${key}: ${text}`,
    );
  }

  for (const level of CHARADE_LEVELS) {
    const keys = [
      level.titleKey,
      level.promptKey,
      level.hintKey,
      ...level.columns.flatMap((c) => [
        c.labelKey,
        c.labelKey.replace("charade.entities.", "charade.entities_short."),
      ]),
      ...level.categories.flatMap((cat) => [
        cat.labelKey,
        cat.labelKey.replace(
          "charade.categories.",
          "charade.categories_short.",
        ),
        ...cat.options.map((opt) => opt.labelKey),
      ]),
      ...level.clues.map((clue) => clue.textKey),
    ];

    for (const key of keys) {
      const text = resolvePath(ptBR, key);
      assert.ok(text, `Chave ausente em pt-BR.json: ${key}`);
      assert.equal(
        emojiRegex.test(text),
        false,
        `Texto com emoji nao permitido em ${key}: ${text}`,
      );
    }
  }
});
