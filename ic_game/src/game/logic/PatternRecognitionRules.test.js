import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  AnswerSlot,
  AnswerStatus,
  NO_ANSWER,
  TrayArrangement,
  evaluateAnswer,
  findTraySlotAt,
  isOverSlot,
  prepareLevelConfig,
  resolveMissingSlot,
  shuffleLevelOptions,
} from "./PatternRecognitionRules.js";
import {
  LEVEL_CONFIGS,
  resolveStageStartIndex,
} from "../data/PatternRecognitionLevels.js";
import { STORY_STAGES } from "../data/progressionConfig.js";
import { scenes } from "../../data/dialogues/index.js";
import { characters } from "../../data/characters.js";
import {
  computeColumns,
  computeGridPositions,
  getCellWidth,
  getCompactCellWidth,
} from "../utils/gridLayout.js";

const ptBR = JSON.parse(
  fs.readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);

function resolveI18nPath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("computeColumns: uma linha até 5 opções, duas linhas equilibradas acima disso", () => {
  assert.equal(computeColumns(0), 0);
  assert.equal(computeColumns(4), 4);
  assert.equal(computeColumns(5), 5);
  assert.equal(computeColumns(8), 4); // grade 4x2
  assert.equal(computeColumns(6), 3);
});

test("computeGridPositions: 8 opções formam 2 linhas de 4, simétricas", () => {
  const width = 800;
  const pos = computeGridPositions({
    count: 8,
    columns: 4,
    width,
    startY: 100,
    rowGap: 50,
  });
  assert.equal(pos.length, 8);
  assert.equal(pos[0].y, 100);
  assert.equal(pos[4].y, 150);
  assert.equal(pos[0].x, getCellWidth(width, 4));
  assert.equal(pos[0].x + pos[3].x, width); // simetria
});

test("computeGridPositions: uma linha igual ao espaçamento width/(n+1) original", () => {
  const pos = computeGridPositions({
    count: 5,
    columns: 5,
    width: 600,
    startY: 0,
    rowGap: 0,
  });
  pos.forEach((p, i) => assert.ok(Math.abs(p.x - (600 / 6) * (i + 1)) < 1e-9));
});

test("computeGridPositions: última linha incompleta é centralizada", () => {
  const pos = computeGridPositions({
    count: 5,
    columns: 3,
    width: 400,
    startY: 0,
    rowGap: 10,
  });
  assert.equal((pos[3].x + pos[4].x) / 2, 200);
});

test("getCompactCellWidth e computeGridPositions com horizontalPadding: aproveitam largura mobile mantendo simetria", () => {
  const width = 360;
  const pad = 15;
  const cellW = getCompactCellWidth(width, 3, pad);
  assert.equal(cellW, 110); // (360 - 30) / 3

  const pos = computeGridPositions({
    count: 5,
    columns: 3,
    width,
    startY: 100,
    rowGap: 90,
    horizontalPadding: pad,
  });
  assert.equal(pos.length, 5);
  assert.equal(pos[0].x + pos[2].x, width); // simetria na linha 1
  assert.equal((pos[3].x + pos[4].x) / 2, width / 2); // linha 2 centralizada
  assert.equal(pos[1].x - pos[0].x, 110);
});

test("computeGridPositions com cellStep: mantém espaçamento horizontal uniforme e bloco centralizado", () => {
  const width = 360;
  const step = 100;
  const pos = computeGridPositions({
    count: 4,
    columns: 2,
    width,
    startY: 300,
    rowGap: step,
    horizontalPadding: 14,
    cellStep: step,
  });

  assert.equal(pos.length, 4);
  assert.equal(pos[1].x - pos[0].x, step); // passo horizontal exato
  assert.equal(pos[2].y - pos[0].y, step); // passo vertical idêntico
  assert.equal((pos[0].x + pos[1].x) / 2, width / 2); // perfeitamente centralizado
  assert.equal(pos[0].x, 130);
  assert.equal(pos[1].x, 230);
});

test("AnswerSlot: place, deslocamento, release e clear", () => {
  const slot = new AnswerSlot();
  assert.ok(slot.isEmpty);
  assert.equal(slot.place(2), NO_ANSWER);
  assert.equal(slot.place(3), 2); // 2 foi deslocada
  assert.equal(slot.place(3), NO_ANSWER); // mesma peça de novo
  slot.release(2); // não é a ocupante: ignora
  assert.equal(slot.occupant, 3);
  slot.release(3);
  assert.ok(slot.isEmpty);
  slot.place(1);
  slot.clear();
  assert.ok(slot.isEmpty);
});

test("evaluateAnswer", () => {
  assert.equal(evaluateAnswer(NO_ANSWER, 3), AnswerStatus.EMPTY);
  assert.equal(evaluateAnswer(3, 3), AnswerStatus.CORRECT);
  assert.equal(evaluateAnswer(1, 3), AnswerStatus.INCORRECT);
  assert.equal(evaluateAnswer(0, 0), AnswerStatus.CORRECT); // índice 0 é válido
});

test("isOverSlot", () => {
  assert.ok(isOverSlot(100, 100, 100, 100, 80));
  assert.ok(isOverSlot(140, 100, 100, 100, 80)); // dentro da tolerância
  assert.ok(!isOverSlot(200, 100, 100, 100, 80));
});

test("TrayArrangement: inicialização, troca entre slots e índices inválidos", () => {
  const tray = new TrayArrangement(4);
  assert.equal(tray.length, 4);
  assert.equal(tray.getSlotOf(2), 2);
  assert.equal(tray.getOptionAt(2), 2);

  // Troca opção 0 (slot 0) com opção 3 (slot 3)
  const displaced = tray.moveOrSwap(0, 3);
  assert.equal(displaced, 3);
  assert.equal(tray.getSlotOf(0), 3);
  assert.equal(tray.getSlotOf(3), 0);
  assert.equal(tray.getOptionAt(3), 0);
  assert.equal(tray.getOptionAt(0), 3);

  // No-op no mesmo slot ou fora dos limites
  assert.equal(tray.moveOrSwap(1, 1), NO_ANSWER);
  assert.equal(tray.moveOrSwap(-1, 2), NO_ANSWER);
  assert.equal(tray.moveOrSwap(1, 99), NO_ANSWER);

  // Reset restaura ordem original
  tray.reset(3);
  assert.equal(tray.length, 3);
  assert.equal(tray.getOptionAt(0), 0);
  assert.equal(tray.getOptionAt(3), NO_ANSWER);
});

test("findTraySlotAt: identifica slot sob o ponteiro e escolhe o mais próximo", () => {
  const slots = [
    { x: 100, y: 400, size: 80 },
    { x: 200, y: 400, size: 80 },
    { x: 300, y: 400, size: 80 },
  ];

  assert.equal(findTraySlotAt(105, 405, slots), 0);
  assert.equal(findTraySlotAt(195, 395, slots), 1);
  // Próximo à fronteira entre 0 e 1, mas mais perto de 1
  assert.equal(findTraySlotAt(155, 400, slots), 1);
  // Fora de qualquer slot
  assert.equal(findTraySlotAt(500, 400, slots), NO_ANSWER);
  assert.equal(findTraySlotAt(100, 400, []), NO_ANSWER);
});

test("shuffleLevelOptions: preserva todas as opções e atualiza correctOptionIndex", () => {
  const original = {
    difficulty: 1,
    type: "rotation",
    shape: "triangle",
    sequence: [0, 90, 180],
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 3, // 270
  };

  const shuffled = shuffleLevelOptions(original);

  // Não muta o original
  assert.notEqual(shuffled, original);
  assert.equal(shuffled.answerOptions.length, 4);

  // O valor correto permanece 270 no novo índice
  assert.equal(shuffled.answerOptions[shuffled.correctOptionIndex], 270);

  // Todas as opções originais ainda estão presentes
  assert.deepEqual(
    [...shuffled.answerOptions].sort((a, b) => a - b),
    [0, 90, 180, 270],
  );

  // A validação de acerto continua funcionando
  assert.equal(
    evaluateAnswer(shuffled.correctOptionIndex, shuffled.correctOptionIndex),
    AnswerStatus.CORRECT,
  );
});

test("shuffleLevelOptions: determinístico com mock RNG", () => {
  const config = {
    answerOptions: [10, 20, 30],
    correctOptionIndex: 1, // 20
  };

  // Mock RNG que inverte posições
  let counter = 0;
  const mockRng = () => {
    counter++;
    return 0; // sempre troca com o primeiro
  };

  const result = shuffleLevelOptions(config, mockRng);
  assert.equal(result.answerOptions[result.correctOptionIndex], 20);
});

test("shuffleLevelOptions: embaralha objetos de transformação preservando propriedades e resposta correta", () => {
  const transformConfig = {
    type: "transformation",
    shape: "split_square",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false }, // Correta
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1,
  };

  const shuffled = shuffleLevelOptions(transformConfig);
  assert.notEqual(shuffled, transformConfig);
  assert.equal(shuffled.answerOptions.length, 4);

  const correctItem = shuffled.answerOptions[shuffled.correctOptionIndex];
  assert.equal(correctItem.angle, 90);
  assert.equal(correctItem.flipX, false);

  assert.equal(
    evaluateAnswer(shuffled.correctOptionIndex, shuffled.correctOptionIndex),
    AnswerStatus.CORRECT,
  );
});

test("LEVEL_CONFIGS: todas as fases possuem promptKey e hintKey traduzidos em pt-BR.json", () => {
  assert.ok(LEVEL_CONFIGS.length >= 22);
  assert.equal(
    typeof resolveI18nPath(ptBR, "pattern.mechanics.drag_to_slot"),
    "string",
  );

  LEVEL_CONFIGS.forEach((level, index) => {
    assert.ok(level.promptKey, `Fase ${index + 1} sem promptKey`);
    assert.ok(level.hintKey, `Fase ${index + 1} sem hintKey`);

    const promptText = resolveI18nPath(ptBR, level.promptKey);
    const hintText = resolveI18nPath(ptBR, level.hintKey);

    assert.equal(
      typeof promptText,
      "string",
      `Tradução ausente para promptKey "${level.promptKey}" na fase ${index + 1}`,
    );
    assert.ok(promptText.length > 0);

    assert.equal(
      typeof hintText,
      "string",
      `Tradução ausente para hintKey "${level.hintKey}" na fase ${index + 1}`,
    );
    assert.ok(hintText.length > 0);

    if (Array.isArray(level.steps)) {
      const shuffled = shuffleLevelOptions(level);
      assert.equal(shuffled.steps.length, level.steps.length);

      level.steps.forEach((step, stepIdx) => {
        assert.equal(
          typeof resolveI18nPath(ptBR, step.promptKey),
          "string",
          `Tradução ausente para step.promptKey "${step.promptKey}"`,
        );
        assert.equal(
          typeof resolveI18nPath(ptBR, step.hintKey),
          "string",
          `Tradução ausente para step.hintKey "${step.hintKey}"`,
        );

        const expectedOption = level.answerOptions[step.correctOptionIndex];
        const shuffledOption =
          shuffled.answerOptions[shuffled.steps[stepIdx].correctOptionIndex];
        assert.deepEqual(shuffledOption, expectedOption);
      });
    }
  });
});

test("post-pattern-recognition-2 e Etapa 2: bifurcação dia/noite, tipster_bot e lobby", () => {
  assert.ok(characters.tipster_bot);
  assert.equal(
    typeof resolveI18nPath(ptBR, "story.characters.tipster_bot"),
    "string",
  );

  const stage2 = STORY_STAGES.find(
    (s) => s.id === "stage-2-corrupted-archives",
  );
  assert.ok(stage2);
  assert.equal(stage2.levelStartIndex, 11);
  assert.equal(stage2.nightLevelStartIndex, 16);
  assert.equal(stage2.opensLobbyOnComplete, true);

  const postScene = scenes["post-pattern-recognition-2"];
  assert.ok(postScene);
  assert.equal(postScene.start, "check_shift");

  const branchFn = postScene.nodes.check_shift.branch;
  assert.equal(
    branchFn({ story: { storyDecisions: { stage2TimeOfDay: "night" } } }),
    "tipster_bot_joins",
  );
  assert.equal(
    branchFn({ story: { storyDecisions: { stage2TimeOfDay: "day" } } }),
    "assistant_all_done",
  );

  // Verifica que todos os nós de mensagem da cena possuem texto no pt-BR.json
  Object.entries(postScene.nodes).forEach(([nodeId, node]) => {
    if (!node.type || node.type === "message") {
      const text = resolveI18nPath(
        ptBR,
        `story.scenes.post-pattern-recognition-2.${nodeId}`,
      );
      assert.equal(
        typeof text,
        "string",
        `Texto ausente para post-pattern-recognition-2.${nodeId}`,
      );
      assert.ok(text.length > 0);
    }
  });
});

test("resolveMissingSlot: mantém último quadro por padrão e aplica Backward Fading quando configurado", () => {
  const baseLevel = {
    type: "rotation",
    sequence: [0, 90, 180, 270],
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 0, // 0° no final
  };

  const defaultResolved = resolveMissingSlot(baseLevel);
  assert.deepEqual(defaultResolved.fullSequence, [0, 90, 180, 270, 0]);
  assert.equal(defaultResolved.missingIndex, 4);
  assert.equal(
    defaultResolved.answerOptions[defaultResolved.correctOptionIndex],
    0,
  );

  // Backward fading explícito (índice 2 -> 180°)
  const faded = resolveMissingSlot({ ...baseLevel, missingIndex: 2 });
  assert.equal(faded.missingIndex, 2);
  assert.deepEqual(faded.sequence, [0, 90, 270, 0]);
  assert.equal(faded.answerOptions[faded.correctOptionIndex], 180);
});

test("prepareLevelConfig: sorteia entre missingIndexCandidates com RNG determinístico e mantém resposta válida", () => {
  const level = {
    type: "rotation",
    sequence: [0, 45, 90, 135],
    answerOptions: [0, 45, 90, 135, 180, 270],
    correctOptionIndex: 4, // 180°
    missingIndexCandidates: [1, 2, 3, 4],
  };

  // rng() = 0 -> escolhe o primeiro candidato (índice 1 -> valor 45°)
  const prepared = prepareLevelConfig(level, () => 0);
  assert.equal(prepared.missingIndex, 1);
  assert.equal(prepared.answerOptions[prepared.correctOptionIndex], 45);
});

test("resolveMissingSlot: regra 50% último / 25% início / 25% meio com allowSplitMissingSlot", () => {
  const splitLevel = {
    type: "rotation",
    sequence: [0, 90, 180, 270],
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 0, // 0° no final (fullSequence: [0, 90, 180, 270, 0])
    allowSplitMissingSlot: true,
  };

  // < 0.5 -> última posição (índice 4, valor 0°)
  const lastPick = resolveMissingSlot(splitLevel, () => 0.25);
  assert.equal(lastPick.missingIndex, 4);
  assert.equal(lastPick.answerOptions[lastPick.correctOptionIndex], 0);

  // [0.5, 0.75) -> início (índice 0, valor 0°)
  const startPick = resolveMissingSlot(splitLevel, () => 0.6);
  assert.equal(startPick.missingIndex, 0);
  assert.equal(startPick.answerOptions[startPick.correctOptionIndex], 0);

  // [0.75, 1.0) -> meio (índice 2, valor 180°)
  const middlePick = resolveMissingSlot(splitLevel, () => 0.85);
  assert.equal(middlePick.missingIndex, 2);
  assert.equal(middlePick.answerOptions[middlePick.correctOptionIndex], 180);
});

test("LEVEL_CONFIGS: stage1 tem mínimo de 4 quadros (máx 5) e exatamente 4 opções consistentes", () => {
  LEVEL_CONFIGS.filter((lvl) => lvl.stageGroup === "stage1").forEach(
    (level, index) => {
      const fullLen = level.sequence.length + 1;
      assert.ok(
        fullLen >= 4 && fullLen <= 5,
        `Fase ${index + 1} (stage1) fora da faixa de 4 a 5 quadros (${fullLen})`,
      );
      assert.equal(
        level.answerOptions.length,
        4,
        `Fase ${index + 1} (stage1) deve ter exatamente 4 opções (${level.answerOptions.length})`,
      );
    },
  );

  assert.equal(resolveStageStartIndex("stage1"), 1);
  assert.equal(resolveStageStartIndex("stage2_day"), 11);
  assert.equal(resolveStageStartIndex("stage2_night"), 16);
  assert.equal(resolveStageStartIndex("stage3"), 21);
});
