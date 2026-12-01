import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scenes } from "./index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ptBr = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../locales/pt-BR.json"), "utf8"),
);

test("pre-pattern-recognition-3: possui escolhas de acessibilidade e chaves i18n válidas", () => {
  const scene = scenes["pre-pattern-recognition-3"];
  assert.ok(scene);
  const intro = scene.nodes[scene.start];
  assert.equal(intro.choices.length, 2);

  let savedFlag = null;
  const mockSettings = {
    setColorSymbolsEnabled: (val) => {
      savedFlag = val;
    },
  };

  intro.choices[0].onSelect({ settings: mockSettings });
  assert.equal(savedFlag, true);

  intro.choices[1].onSelect({ settings: mockSettings });
  assert.equal(savedFlag, false);

  const localeScene = ptBr.story?.scenes?.["pre-pattern-recognition-3"];
  assert.ok(localeScene?.intro_chromatic);
  for (const choice of intro.choices) {
    assert.ok(localeScene?.[choice.id]);
    assert.ok(localeScene?.[choice.replyId]);
    assert.ok(localeScene?.[choice.next]);
  }
});

test("post-matrix-mirror-1: possui cena placeholder pós-Etapa 4 e chaves i18n válidas", () => {
  const scene = scenes["post-matrix-mirror-1"];
  assert.ok(scene);
  const root = scene.nodes[scene.start];
  assert.equal(root.choices.length, 2);

  const localeScene = ptBr.story?.scenes?.["post-matrix-mirror-1"];
  assert.ok(localeScene?.matrix_batch_done);
  for (const choice of root.choices) {
    assert.ok(localeScene?.[choice.id]);
    assert.ok(localeScene?.[choice.replyId]);
    assert.ok(localeScene?.[choice.next]);
  }

  assert.ok(ptBr.hub?.settings?.title);
  assert.ok(ptBr.hub?.settings?.color_symbols_label);
  assert.ok(ptBr.hub?.settings?.color_symbols_desc);
});
