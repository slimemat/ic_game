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

  // Operadores de relógio (múltiplos de 30° com clock_hand)
  const clock0 = { angle: 30, flipX: false, flipY: false };
  const plus60 = applyScreenTransform(clock0, "rotate_60_cw");
  assert.equal(plus60.angle, 90);
  const back60 = applyScreenTransform(plus60, "rotate_60_ccw");
  assert.equal(back60.angle, 30);
  const plus120 = applyScreenTransform(clock0, "rotate_120_cw");
  assert.equal(plus120.angle, 150);
  assert.equal(applyScreenTransform(plus120, "rotate_120_ccw").angle, 30);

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
  const level3 = LEVEL_CONFIGS[2];
  const a1 = resolvePatternLevel(level3, createSeededRng(42));
  const a2 = resolvePatternLevel(level3, createSeededRng(42));
  assert.deepEqual(a1, a2);

  // Coleta variantes ao longo de várias seeds
  const signatures = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const res = resolvePatternLevel(level3, createSeededRng(seed));
    signatures.add(`${res.shape}|${res.sequence.join(",")}`);
  }
  assert.ok(
    signatures.size > 3,
    "Deve gerar múltiplas variações de forma/sequência",
  );
});

test("resolvePatternLevel: todas as 30 fases geram instâncias válidas ao longo de 30 seeds", () => {
  assert.equal(LEVEL_CONFIGS.length, 30);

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
        const optionSignatures = resolved.answerOptions.map((opt) =>
          opt && typeof opt === "object"
            ? `${opt.color}:${opt.angle}`
            : String(opt),
        );
        assert.equal(
          new Set(optionSignatures).size,
          resolved.answerOptions.length,
          `Opções duplicadas na fase ${levelIdx + 1}`,
        );

        if (Array.isArray(resolved.steps)) {
          assert.ok(Array.isArray(resolved.fullSequence));
          resolved.steps.forEach((step, sIdx) => {
            assert.ok(
              Number.isInteger(step.missingIndex) &&
                step.missingIndex >= 0 &&
                step.missingIndex < resolved.fullSequence.length,
              `missingIndex inválido no step ${sIdx} da fase ${levelIdx + 1}`,
            );
            assert.deepEqual(
              resolved.fullSequence[step.missingIndex],
              resolved.answerOptions[step.correctOptionIndex],
            );
            assert.equal(
              typeof resolveI18nPath(ptBR, step.promptKey),
              "string",
            );
            assert.equal(typeof resolveI18nPath(ptBR, step.hintKey), "string");
          });
        } else if (Array.isArray(resolved.fullSequence)) {
          assert.deepEqual(
            resolved.fullSequence[resolved.missingIndex],
            resolved.answerOptions[resolved.correctOptionIndex],
          );
        }

        if (resolved.type === "rotation") {
          assert.equal(
            Boolean(resolved.preserveColors),
            resolved.shape === "pointer" || resolved.shape === "clock_hand",
            `preserveColors inválido na fase ${levelIdx + 1} (shape=${resolved.shape})`,
          );
          if (levelIdx < 2) {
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

test("clock progression e hybrid: fases novas preservam matemática angular e combinação cor+ângulo", () => {
  // Fase 9 (progressive: +30, +60, +90, +120)
  const prog = resolvePatternLevel(LEVEL_CONFIGS[8], createSeededRng(7));
  assert.equal(prog.shape, "clock_hand");
  assert.equal(prog.fullSequence.length, 5);
  assert.equal((prog.fullSequence[0] + 30) % 360, prog.fullSequence[1]);
  assert.equal((prog.fullSequence[1] + 60) % 360, prog.fullSequence[2]);
  assert.equal((prog.fullSequence[2] + 90) % 360, prog.fullSequence[3]);
  assert.equal((prog.fullSequence[3] + 120) % 360, prog.fullSequence[4]);

  // Fase 30 (color_rotation_hybrid)
  const hybrid = resolvePatternLevel(LEVEL_CONFIGS[29], createSeededRng(11));
  assert.equal(hybrid.hybridRotation, true);
  assert.equal(hybrid.fullSequence.length, 5);
  assert.equal(hybrid.fullSequence[0].color, hybrid.fullSequence[3].color);
  assert.equal(hybrid.fullSequence[1].color, hybrid.fullSequence[4].color);
});
