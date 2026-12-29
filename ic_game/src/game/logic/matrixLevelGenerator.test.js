import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEVELS, resolveLevelConfig } from "../data/MatrixMirrorLevels.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ptBr = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../locales/pt-BR.json"), "utf8"),
);

function getByPath(obj, dottedPath) {
  return dottedPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function interpolate(template, params = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}

test("resolveLevelConfig: gera 20 fases válidas em 50 seeds sem matriz vazia, cheia ou simétrica", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const rng = createSeededRng(seed);
    for (let levelNum = 1; levelNum <= LEVELS.length; levelNum++) {
      const resolved = resolveLevelConfig(levelNum, rng);
      const { rows, cols } = resolved.dimensions;
      const total = rows * cols;

      assert.equal(resolved.expected.length, rows);
      assert.equal(resolved.expected[0].length, cols);

      const active = resolved.expected.flat().filter((c) => c === 1).length;
      assert.ok(
        active >= 1 && active < total,
        `Fase ${levelNum} (seed ${seed}) gerou contagem inválida: ${active}/${total}`,
      );

      if ((resolved.mode || "mirror") === "mirror") {
        if (resolved.axis === "horizontal") {
          assert.deepEqual(
            resolved.expected,
            resolved.input.map((row) => [...row].reverse()),
          );
          if (cols >= 2) {
            assert.notDeepEqual(
              resolved.input,
              resolved.expected,
              `Fase mirror horizontal ${levelNum} (seed ${seed}) gerou matriz simétrica`,
            );
          }
        } else {
          assert.deepEqual(resolved.expected, [...resolved.input].reverse());
          if (rows >= 2) {
            assert.notDeepEqual(
              resolved.input,
              resolved.expected,
              `Fase mirror vertical ${levelNum} (seed ${seed}) gerou matriz simétrica`,
            );
          }
        }
      }

      const desc = interpolate(
        getByPath(ptBr, `${resolved.i18nKey}.description`),
        resolved.promptParams,
      );
      const hint = interpolate(
        getByPath(ptBr, resolved.hintKey),
        resolved.promptParams,
      );
      assert.ok(
        !/\{\w+\}/.test(desc),
        `Placeholder não substituído na descrição da fase ${levelNum}: ${desc}`,
      );
      assert.ok(
        !/\{\w+\}/.test(hint),
        `Placeholder não substituído na dica da fase ${levelNum}: ${hint}`,
      );
    }
  }
});
