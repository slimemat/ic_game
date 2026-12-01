import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import {
  ALL_LEVELS,
  DAYS,
  HARD_LEVELS,
  NORMAL_LEVELS,
  TOTAL_NORMAL,
} from "../data/pythonBlocks/index.js";
import { BLOCK_TYPES } from "../data/pythonBlocks/constants.js";
import {
  calculateSceneLayout,
  formatDuration,
  formatRemaining,
  isLevelUnlocked,
  lineToCode,
  validateLineBlocks,
} from "./pythonBlocksRules.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ptBRPath = resolve(__dirname, "../../locales/pythonBlocks/pt-BR.json");
const ptBR = JSON.parse(readFileSync(ptBRPath, "utf-8"));

test("ALL_LEVELS: possui 19 fases normais em 3 dias e 3 desafios hard sem IDs duplicados", () => {
  assert.equal(DAYS.length, 3);
  assert.equal(NORMAL_LEVELS.length, 19);
  assert.equal(HARD_LEVELS.length, 3);
  assert.equal(ALL_LEVELS.length, 22);
  assert.equal(TOTAL_NORMAL, 19);

  const ids = new Set(ALL_LEVELS.map((l) => l.id));
  assert.equal(ids.size, ALL_LEVELS.length);

  ALL_LEVELS.forEach((level) => {
    assert.ok(level.linhas.length > 0, `${level.id} deve ter linhas`);
    if (level.tipo === "bug") {
      assert.ok(level.defeito, `${level.id} bug deve ter defeito`);
      assert.ok(
        level.defeito.linha >= 0 && level.defeito.linha < level.linhas.length,
        `${level.id} linha do defeito válida`,
      );
    }
  });
});

test("i18n pythonBlocks/pt-BR.json: cobre todos os dias, fases e tipos de bloco sem chaves ausentes", () => {
  Object.keys(BLOCK_TYPES).forEach((typeKey) => {
    assert.ok(ptBR.types[typeKey]?.name, `Falta tipo ${typeKey}.name`);
    assert.ok(ptBR.types[typeKey]?.help, `Falta tipo ${typeKey}.help`);
  });

  DAYS.forEach((day) => {
    const dayLocale = ptBR.days[String(day.numero)];
    assert.ok(dayLocale, `Falta dia ${day.numero} no locale`);
    assert.ok(dayLocale.weekday);
    assert.ok(dayLocale.title);
    assert.ok(Array.isArray(dayLocale.opening) && dayLocale.opening.length > 0);
    assert.ok(dayLocale.lunch?.text);
    assert.ok(Array.isArray(dayLocale.closing) && dayLocale.closing.length > 0);
    if (day.perguntaDia) {
      assert.ok(dayLocale.question?.text);
      assert.equal(dayLocale.question.options.length, 3);
    }
  });

  ALL_LEVELS.forEach((level) => {
    const loc = ptBR.levels[level.id];
    assert.ok(loc, `Falta locale para nível ${level.id}`);
    assert.ok(loc.title);
    assert.ok(loc.summary);
    assert.ok(loc.client?.empresa && loc.client?.contato);
    assert.ok(loc.email?.assunto);
    assert.ok(
      Array.isArray(loc.email?.paragrafos) && loc.email.paragrafos.length > 0,
    );
    assert.ok(loc.thanks);
    assert.ok(loc.learning);
    assert.equal(
      loc.lineHints.length,
      level.linhas.length,
      `${level.id}: lineHints deve ter mesmo tamanho de linhas`,
    );
    if (level.tipo === "bug") {
      assert.ok(loc.searchHint, `${level.id} deve ter searchHint`);
    }
  });
});

test("lineToCode: formata indentação, chamadas de função, listas e pontuação corretamente", () => {
  assert.equal(
    lineToCode({
      indent: 0,
      blocos: [
        { texto: "print(", tipo: "func" },
        { texto: "cargo", tipo: "var" },
        { texto: ")", tipo: "pont" },
      ],
    }),
    "print(cargo)",
  );

  assert.equal(
    lineToCode({
      indent: 1,
      blocos: [
        { texto: "if", tipo: "ctrl" },
        { texto: "n", tipo: "var" },
        { texto: ">=", tipo: "op" },
        { texto: "6", tipo: "valor" },
        { texto: ":", tipo: "pont" },
      ],
    }),
    "    if n >= 6:",
  );

  assert.equal(
    lineToCode({
      indent: 0,
      blocos: [
        { texto: "gastos", tipo: "var" },
        { texto: "=", tipo: "op" },
        { texto: "[", tipo: "pont" },
        { texto: "120", tipo: "valor" },
        { texto: ",", tipo: "pont" },
        { texto: "80", tipo: "valor" },
        { texto: "]", tipo: "pont" },
      ],
    }),
    "gastos = [120, 80]",
  );
});

test("validateLineBlocks: distingue linha vazia, erro de ordem/tamanho e acerto exato", () => {
  const expected = [{ texto: "x" }, { texto: "=" }, { texto: "1" }];

  assert.deepEqual(validateLineBlocks([], expected), {
    empty: true,
    valid: false,
  });
  assert.deepEqual(validateLineBlocks(["1", "=", "x"], expected), {
    empty: false,
    valid: false,
  });
  assert.deepEqual(validateLineBlocks(["x", "="], expected), {
    empty: false,
    valid: false,
  });
  assert.deepEqual(validateLineBlocks(["x", "=", "1"], expected), {
    empty: false,
    valid: true,
  });
});

test("isLevelUnlocked: respeita sequência, bloqueio do Hard até Dia 1 e modo livre", () => {
  const ctx = {
    levels: ALL_LEVELS,
    days: DAYS,
    totalNormal: TOTAL_NORMAL,
  };

  assert.equal(isLevelUnlocked({ ...ctx, index: 0, completedIds: [] }), true);
  assert.equal(isLevelUnlocked({ ...ctx, index: 1, completedIds: [] }), false);
  assert.equal(
    isLevelUnlocked({ ...ctx, index: 1, completedIds: ["cadastro"] }),
    true,
  );
  assert.equal(
    isLevelUnlocked({
      ...ctx,
      index: TOTAL_NORMAL,
      completedIds: ["cadastro"],
    }),
    false,
  );

  const day1Ids = DAYS[0].servicos.map((s) => s.id);
  assert.equal(
    isLevelUnlocked({ ...ctx, index: TOTAL_NORMAL, completedIds: day1Ids }),
    true,
  );
  assert.equal(
    isLevelUnlocked({ ...ctx, index: TOTAL_NORMAL + 1, completedIds: day1Ids }),
    false,
  );
  assert.equal(
    isLevelUnlocked({
      ...ctx,
      index: TOTAL_NORMAL + 1,
      completedIds: [],
      freeMode: true,
    }),
    true,
  );
});

test("calculateSceneLayout e formatters: calculam layout e tempo corretamente", () => {
  assert.deepEqual(calculateSceneLayout(3), {
    passo: 54,
    alturaSlot: 48,
    paletaY: 340,
  });
  assert.deepEqual(calculateSceneLayout(6), {
    passo: 50,
    alturaSlot: 44,
    paletaY: 370,
  });

  assert.equal(formatDuration(65000), "01:05");
  assert.equal(formatRemaining(1200), "00:02");
  assert.equal(formatRemaining(-5000), "-00:05");
});
