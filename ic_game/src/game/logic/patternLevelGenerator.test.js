import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  applyScreenTransform,
  canonicalTransformKey,
  canonicalTransformState,
  resolvePatternLevel,
} from "./patternLevelGenerator.js";
import { LEVEL_CONFIGS } from "../data/PatternRecognitionLevels.js";
import { resolveVisualHintForLevel } from "../data/tutorialsConfig.js";

const ptBR = JSON.parse(
  fs.readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);

function resolveI18nPath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

function createSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test("canonicalTransformState: formas de 4 estados vs 8 estados", () => {
  // 4 estados (split_square): flipX equivale a +180°
  assert.equal(
    canonicalTransformKey("split_square", { angle: 0, flipX: true }),
    canonicalTransformKey("split_square", { angle: 180, flipX: false }),
  );
  // 8 estados (split_triangle): flipX mantém estado distinto de 180°
  assert.notEqual(
    canonicalTransformKey("split_triangle", { angle: 0, flipX: true }),
    canonicalTransformKey("split_triangle", { angle: 180, flipX: false }),
  );
  // Para split_triangle, flipY equivale a +180° + !flipX
  assert.equal(
    canonicalTransformKey("split_triangle", {
      angle: 90,
      flipX: false,
      flipY: true,
    }),
    canonicalTransformKey("split_triangle", {
      angle: 270,
      flipX: true,
      flipY: false,
    }),
  );
});

test("applyScreenTransform: involuções (flip_h, flip_v, rotate_180) e inversas (90_cw / 90_ccw)", () => {
  const shapes = ["split_square", "split_triangle"];
  const bases = [
    { angle: 0, flipX: false, flipY: false },
    { angle: 90, flipX: false, flipY: false },
    { angle: 180, flipX: true, flipY: false },
    { angle: 270, flipX: true, flipY: false },
  ];

  for (const shape of shapes) {
    for (const base of bases) {
      const baseKey = canonicalTransformKey(shape, base);

      for (const op of ["flip_h", "flip_v", "rotate_180"]) {
        const once = applyScreenTransform(base, op);
        const twice = applyScreenTransform(once, op);
        assert.equal(
          canonicalTransformKey(shape, twice),
          baseKey,
          `${op} aplicado duas vezes deve retornar à base em ${shape}`,
        );
      }

      const cw = applyScreenTransform(base, "rotate_90_cw");
      const back = applyScreenTransform(cw, "rotate_90_ccw");
      assert.equal(canonicalTransformKey(shape, back), baseKey);
    }
  }

  // Caso específico: split_triangle em 90° (ponta p/ direita), flip_h deve apontar p/ esquerda (270°)
  const triRight = { angle: 90, flipX: false, flipY: false };
  const triFlippedH = canonicalTransformState(
    "split_triangle",
    applyScreenTransform(triRight, "flip_h"),
  );
  assert.equal(triFlippedH.angle, 270);
  assert.equal(triFlippedH.flipX, true);
});

test("resolvePatternLevel: determinístico com mesma seed e variado entre seeds diferentes", () => {
  const level2 = LEVEL_CONFIGS[1];
  const a1 = resolvePatternLevel(level2, createSeededRng(42));
  const a2 = resolvePatternLevel(level2, createSeededRng(42));
  assert.deepEqual(a1, a2);

  // Coleta variantes ao longo de várias seeds
  const signatures = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const res = resolvePatternLevel(level2, createSeededRng(seed));
    signatures.add(`${res.shape}|${res.sequence.join(",")}`);
  }
  assert.ok(
    signatures.size > 3,
    "Deve gerar múltiplas variações de forma/sequência",
  );
});

test("resolvePatternLevel: todas as 25 fases geram instâncias válidas ao longo de 30 seeds", () => {
  LEVEL_CONFIGS.forEach((template, levelIdx) => {
    for (let seed = 1; seed <= 30; seed++) {
      const resolved = resolvePatternLevel(
        template,
        createSeededRng(seed * 97 + levelIdx),
      );

      assert.ok(resolved, `Fase ${levelIdx + 1} retornou null`);
      assert.ok(
        typeof resolveI18nPath(ptBR, resolved.promptKey) === "string",
        `promptKey ausente na fase ${levelIdx + 1}: ${resolved.promptKey}`,
      );
      assert.ok(
        typeof resolveI18nPath(ptBR, resolved.hintKey) === "string",
        `hintKey ausente na fase ${levelIdx + 1}: ${resolved.hintKey}`,
      );

      assert.ok(
        Array.isArray(resolved.answerOptions) &&
          resolved.answerOptions.length >= 4,
        `Fase ${levelIdx + 1} deve ter ao menos 4 opções`,
      );
      assert.ok(
        resolved.correctOptionIndex >= 0 &&
          resolved.correctOptionIndex < resolved.answerOptions.length,
        `correctOptionIndex inválido na fase ${levelIdx + 1}`,
      );

      if (resolved.stageGroup === "stage1") {
        const fullLen =
          resolved.fullSequence?.length ?? resolved.sequence.length + 1;
        assert.ok(fullLen >= 4 && fullLen <= 5);
        assert.equal(resolved.answerOptions.length, 4);
      }

      if (resolved.type === "transformation") {
        const keys = resolved.answerOptions.map((opt) =>
          canonicalTransformKey(resolved.shape, opt),
        );
        assert.equal(
          new Set(keys).size,
          resolved.answerOptions.length,
          `Opções visualmente duplicadas na fase ${levelIdx + 1} (seed ${seed})`,
        );

        if (Array.isArray(resolved.steps)) {
          resolved.steps.forEach((step, sIdx) => {
            assert.ok(
              step.correctOptionIndex >= 0 &&
                step.correctOptionIndex < resolved.answerOptions.length,
              `step ${sIdx} inválido na fase ${levelIdx + 1}`,
            );
            assert.equal(
              typeof resolveI18nPath(ptBR, step.promptKey),
              "string",
            );
            assert.equal(typeof resolveI18nPath(ptBR, step.hintKey), "string");
            assert.ok(
              resolveVisualHintForLevel(resolved, sIdx),
              `Cola visual ausente para step ${sIdx} na fase ${levelIdx + 1}`,
            );
          });
        } else {
          assert.ok(
            resolveVisualHintForLevel(resolved, 0),
            `Cola visual ausente na fase ${levelIdx + 1}`,
          );
        }
      } else {
        // rotation ou color: opções únicas e resposta dentro da sequência completa
        assert.equal(
          new Set(resolved.answerOptions).size,
          resolved.answerOptions.length,
          `Opções duplicadas na fase ${levelIdx + 1}`,
        );
        if (Array.isArray(resolved.fullSequence)) {
          assert.equal(
            resolved.fullSequence[resolved.missingIndex],
            resolved.answerOptions[resolved.correctOptionIndex],
          );
        }

        if (resolved.type === "rotation") {
          assert.equal(
            Boolean(resolved.preserveColors),
            resolved.shape === "pointer",
            `preserveColors só pode ser true quando shape === 'pointer' (fase ${levelIdx + 1}, shape=${resolved.shape})`,
          );
          if (levelIdx < 4) {
            assert.equal(resolved.missingIndex, 3);
            assert.ok(
              [90, 180, 270].includes(resolved.fullSequence[0]),
              `Fase ${levelIdx + 1} deve iniciar rotacionada (90/180/270), obteve ${resolved.fullSequence[0]}`,
            );
          }
        }
      }
    }
  });
});
