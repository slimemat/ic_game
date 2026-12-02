import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOBBY_TUTORIAL_STEPS } from "./lobbyTutorialSteps.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ptBr = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../locales/pt-BR.json"), "utf8"),
);

function getByPath(obj, dottedPath) {
  return dottedPath.split(".").reduce((acc, key) => acc?.[key], obj);
}

test("LOBBY_TUTORIAL_STEPS: posições, emoções e chaves i18n são válidas", () => {
  const validPositions = new Set(["top", "center", "bottom"]);
  const validEmotions = new Set(["neutral", "explaining"]);

  assert.ok(LOBBY_TUTORIAL_STEPS.length >= 3);

  for (const step of LOBBY_TUTORIAL_STEPS) {
    assert.ok(step.id, "Cada passo deve ter id");
    assert.ok(
      validPositions.has(step.position),
      `Posição inválida em ${step.id}: ${step.position}`,
    );
    assert.ok(
      validEmotions.has(step.emotion),
      `Emoção inválida em ${step.id}: ${step.emotion}`,
    );
    assert.equal(typeof step.highlightNav, "boolean");

    const title = getByPath(ptBr, step.titleKey);
    const body = getByPath(ptBr, step.bodyKey);
    assert.ok(
      typeof title === "string" && title.trim().length > 0,
      `Chave i18n ausente: ${step.titleKey}`,
    );
    assert.ok(
      typeof body === "string" && body.trim().length > 0,
      `Chave i18n ausente: ${step.bodyKey}`,
    );
  }
});
