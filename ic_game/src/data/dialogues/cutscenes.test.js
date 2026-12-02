import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scenes } from "./index.js";
import { getColorSwatches } from "../../game/data/PatternRecognitionLevels.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ptBr = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../locales/pt-BR.json"), "utf8"),
);

test("pre-pattern-recognition-3: possui escolhas de acessibilidade e chaves i18n válidas", () => {
  const scene = scenes["pre-pattern-recognition-3"];
  assert.ok(scene);
  const intro = scene.nodes[scene.start];
  assert.equal(intro.next, "intro_chromatic_attachment");

  const attachmentNode = scene.nodes.intro_chromatic_attachment;
  assert.ok(attachmentNode);
  assert.equal(attachmentNode.choices.length, 2);
  assert.equal(attachmentNode.widget, "color_symbols_preview");

  const swatches = getColorSwatches();
  assert.equal(swatches.length, 3);
  for (const swatch of swatches) {
    assert.match(swatch.colorHex, /^#[0-9a-f]{6}$/i);
    assert.match(swatch.symbolHex, /^#[0-9a-f]{6}$/i);
    assert.ok(swatch.symbolId);
  }
  for (const colorName of Object.values(ptBr.pattern?.colors || {})) {
    assert.ok(!colorName.includes("("), `Legenda redundante: ${colorName}`);
  }
  assert.ok(ptBr.story?.chat?.color_preview?.attachment_title);
  assert.ok(ptBr.story?.chat?.color_preview?.colors_only);
  assert.ok(ptBr.story?.chat?.color_preview?.with_symbols);

  let savedFlag = null;
  const mockSettings = {
    setColorSymbolsEnabled: (val) => {
      savedFlag = val;
    },
  };

  attachmentNode.choices[0].onSelect({ settings: mockSettings });
  assert.equal(savedFlag, true);

  attachmentNode.choices[1].onSelect({ settings: mockSettings });
  assert.equal(savedFlag, false);

  const localeScene = ptBr.story?.scenes?.["pre-pattern-recognition-3"];
  assert.ok(localeScene?.intro_chromatic);
  assert.ok(localeScene?.intro_chromatic_attachment);
  for (const choice of attachmentNode.choices) {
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

  const recorded = [];
  const mockStory = {
    recordDecision: (k, v) => recorded.push([k, v]),
  };
  root.choices[0].onSelect({ story: mockStory });
  root.choices[1].onSelect({ story: mockStory });
  assert.deepEqual(recorded, [
    ["acceptedMatrixHard", true],
    ["acceptedMatrixHard", false],
  ]);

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
