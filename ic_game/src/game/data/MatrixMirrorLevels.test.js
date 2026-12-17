import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEVELS, toGrid } from "./MatrixMirrorLevels.js";
import {
  TUTORIALS_CONFIG,
  VISUAL_CONCEPT_CARDS,
  getTutorialForLevel,
} from "./tutorialsConfig.js";

const ptBr = JSON.parse(
  readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf-8"),
);

function getByPath(obj, path) {
  return path.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("MatrixMirror LEVELS: dimensões, grades e chaves i18n são válidas", () => {
  assert.equal(LEVELS.length, 20);
  assert.ok(ptBr.canvas?.matrix?.select, "Rótulo canvas.matrix.select ausente");

  for (const level of LEVELS) {
    const mode = level.mode || "mirror";
    const expected = toGrid(level.expected);

    assert.ok(
      mode === "mirror" || mode === "select",
      `Modo inválido em ${level.i18nKey}: ${mode}`,
    );
    assert.equal(expected.length, level.dimensions.rows);
    assert.equal(expected[0].length, level.dimensions.cols);

    if (mode === "mirror") {
      const input = toGrid(level.input);
      assert.equal(input.length, level.dimensions.rows);
      assert.equal(input[0].length, level.dimensions.cols);

      assert.equal(
        level.axis,
        "vertical",
        `Fase mirror ${level.i18nKey} deve usar apenas eixo vertical (foco mobile)`,
      );

      assert.deepEqual(
        expected,
        [...input].reverse(),
        `Espelhamento vertical incorreto em ${level.i18nKey}`,
      );
    } else {
      const activeCount = expected.flat().filter((cell) => cell === 1).length;
      assert.ok(
        activeCount > 0,
        `Fase select ${level.i18nKey} deve ter ao menos 1 célula marcada`,
      );
    }

    assert.ok(
      getByPath(ptBr, `${level.i18nKey}.title`),
      `Título ausente para ${level.i18nKey}`,
    );
    assert.ok(
      getByPath(ptBr, `${level.i18nKey}.description`),
      `Descrição ausente para ${level.i18nKey}`,
    );
    assert.ok(
      getByPath(ptBr, level.hintKey),
      `Dica ausente para ${level.hintKey}`,
    );
    assert.ok(
      VISUAL_CONCEPT_CARDS[level.visualHintConcept],
      `Concept card ausente: ${level.visualHintConcept}`,
    );

    if (mode === "mirror") {
      assert.notEqual(
        level.visualHintConcept,
        "matrix_coords",
        `Fase mirror ${level.i18nKey} não deve usar visualHintConcept 'matrix_coords'`,
      );
    }

    const levelTexts = [
      getByPath(ptBr, `${level.i18nKey}.title`),
      getByPath(ptBr, `${level.i18nKey}.description`),
      getByPath(ptBr, level.hintKey),
    ];
    for (const txt of levelTexts) {
      assert.ok(
        !/[⇅⇄]/.test(txt) && !/desliz/i.test(txt),
        `Texto da fase ${level.i18nKey} contém seta ou menção a deslizar: "${txt}"`,
      );
    }
  }
});

test("MatrixMirror tutorial: matrix_basics dispara no nível 1 com 4 etapas (Leitura e Prática)", () => {
  const tutorial = getTutorialForLevel("matrix-mirror", 1, () => false);
  assert.equal(tutorial?.id, "matrix_basics");
  assert.equal(TUTORIALS_CONFIG.matrix_basics.rardiNotes.length, 4);
  assert.deepEqual(
    TUTORIALS_CONFIG.matrix_basics.rardiNotes.map((n) => n.phase),
    ["read", "practice", "read", "practice"],
  );
  assert.equal(
    TUTORIALS_CONFIG.matrix_basics.rardiNotes[1].arenaMode,
    "mirror",
  );
  assert.equal(
    TUTORIALS_CONFIG.matrix_basics.rardiNotes[3].arenaMode,
    "coordinate",
  );
});
