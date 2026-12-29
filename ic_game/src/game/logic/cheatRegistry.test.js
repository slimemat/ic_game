import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  getCheatByCode,
  getCheatById,
  listRegisteredCheats,
  normalizeCheatCode,
  registerCheat,
} from "./cheatRegistry.js";

const ptBr = JSON.parse(
  fs.readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);

test("normalizeCheatCode: normaliza caixa, espaços e nulos", () => {
  assert.equal(normalizeCheatCode("  unlock levels "), "UNLOCKLEVELS");
  assert.equal(normalizeCheatCode("devmode"), "DEVMODE");
  assert.equal(normalizeCheatCode(null), "");
});

test("cheatRegistry: códigos padrão UNLOCKLEVELS, DEVMODE e ALWAYSRIGHT estão registrados", () => {
  const unlock = getCheatByCode("unlocklevels");
  assert.ok(unlock);
  assert.equal(unlock.id, "unlock_levels");
  assert.equal(unlock.toggleable, true);

  const dev = getCheatByCode("  DevMode ");
  assert.ok(dev);
  assert.equal(dev.id, "dev_mode");
  assert.equal(getCheatById("dev_mode")?.code, "DEVMODE");

  const alwaysRight = getCheatByCode(" always right ");
  assert.ok(alwaysRight);
  assert.equal(alwaysRight.id, "always_right");
  assert.equal(alwaysRight.toggleable, true);
  assert.equal(getCheatById("always_right")?.code, "ALWAYSRIGHT");

  assert.ok(ptBr.hub?.cheats?.codes?.always_right?.label);
  assert.ok(ptBr.hub?.cheats?.codes?.always_right?.desc);
  assert.ok(ptBr.hub?.cheats?.codes?.always_right?.enabled);
  assert.ok(ptBr.hub?.cheats?.codes?.always_right?.disabled);

  assert.equal(getCheatByCode("UNKNOWN_CODE"), null);
  assert.ok(listRegisteredCheats().length >= 3);
});

test("registerCheat: permite estender com novos códigos sem alterar núcleo", () => {
  registerCheat("test_extra", {
    id: "test_extra_id",
    labelKey: "hub.cheats.codes.unlock_levels.label",
    descriptionKey: "hub.cheats.codes.unlock_levels.desc",
    feedbackOnKey: "hub.cheats.codes.unlock_levels.enabled",
  });

  const found = getCheatByCode("TEST_EXTRA");
  assert.ok(found);
  assert.equal(found.id, "test_extra_id");
});
