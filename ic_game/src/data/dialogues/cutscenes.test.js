import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scenes } from "./index.js";
import { characters } from "../characters.js";
import { getColorSwatches } from "../../game/data/PatternRecognitionLevels.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ptBr = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../locales/pt-BR.json"), "utf8"),
);
const pythonBlocksPtBrRaw = fs.readFileSync(
  path.resolve(__dirname, "../../locales/pythonBlocks/pt-BR.json"),
  "utf8",
);
const pythonBlocksPtBr = JSON.parse(pythonBlocksPtBrRaw);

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

function resolveDotPath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("Etapa 3: 6 cutscenes de Blocos Python e Charadas possuem headers, nós e protagonismo neutro", () => {
  const newSceneIds = [
    "pre-python-blocks",
    "python-blocks-day-2",
    "python-blocks-day-3",
    "post-python-blocks",
    "pre-charade-game",
    "post-charade-game",
  ];

  for (const sceneId of newSceneIds) {
    const scene = scenes[sceneId];
    assert.ok(scene, `Cena ausente: ${sceneId}`);
    const startNode = scene.nodes[scene.start];
    assert.ok(startNode, `Nó inicial ausente em ${sceneId}`);
    assert.ok(
      startNode.header?.eyebrowKey,
      `header.eyebrowKey ausente em ${sceneId}`,
    );
    assert.ok(
      startNode.header?.titleKey,
      `header.titleKey ausente em ${sceneId}`,
    );
    assert.ok(
      resolveDotPath(ptBr, startNode.header.eyebrowKey),
      `Chave i18n ausente: ${startNode.header.eyebrowKey}`,
    );
    assert.ok(
      resolveDotPath(ptBr, startNode.header.titleKey),
      `Chave i18n ausente: ${startNode.header.titleKey}`,
    );

    const localeScene = ptBr.story?.scenes?.[sceneId];
    assert.ok(localeScene, `pt-BR story.scenes.${sceneId} ausente`);

    for (const [nodeId, node] of Object.entries(scene.nodes)) {
      if (node.speaker) {
        assert.ok(
          characters[node.speaker],
          `Speaker inválido "${node.speaker}" em ${sceneId}.${nodeId}`,
        );
      }
      if (node.next !== null && node.next !== undefined) {
        assert.ok(
          scene.nodes[node.next],
          `Transição inválida "${node.next}" em ${sceneId}.${nodeId}`,
        );
      }
      const line = localeScene[nodeId];
      assert.ok(
        line,
        `Texto ausente em pt-BR story.scenes.${sceneId}.${nodeId}`,
      );
      assert.equal(
        /\(a\)/i.test(line),
        false,
        `Marcação de gênero "(a)" encontrada em ${sceneId}.${nodeId}`,
      );
    }
  }

  assert.equal(ptBr.story?.variables?.partnerCompanyName, "Tech No Logic");
  assert.ok(ptBr.story?.career_offer?.accept_btn);
  assert.equal(pythonBlocksPtBr.company, "Tech No Logic");
  assert.equal(
    /\(a\)/i.test(pythonBlocksPtBrRaw),
    false,
    'Marcação de gênero "(a)" encontrada em pythonBlocks/pt-BR.json',
  );
  assert.ok(pythonBlocksPtBr.hud?.pauseTrackBtn);
  assert.ok(pythonBlocksPtBr.transition?.finishTrackBtn);
});
