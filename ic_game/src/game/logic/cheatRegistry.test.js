import test from "node:test";
import assert from "node:assert/strict";
import {
  getCheatByCode,
  getCheatById,
  listRegisteredCheats,
  normalizeCheatCode,
  registerCheat,
} from "./cheatRegistry.js";

test("normalizeCheatCode: normaliza caixa, espaços e nulos", () => {
  assert.equal(normalizeCheatCode("  unlock levels "), "UNLOCKLEVELS");
  assert.equal(normalizeCheatCode("devmode"), "DEVMODE");
  assert.equal(normalizeCheatCode(null), "");
});

test("cheatRegistry: códigos padrão UNLOCKLEVELS e DEVMODE estão registrados", () => {
  const unlock = getCheatByCode("unlocklevels");
  assert.ok(unlock);
  assert.equal(unlock.id, "unlock_levels");
  assert.equal(unlock.toggleable, true);

  const dev = getCheatByCode("  DevMode ");
  assert.ok(dev);
  assert.equal(dev.id, "dev_mode");
  assert.equal(getCheatById("dev_mode")?.code, "DEVMODE");

  assert.equal(getCheatByCode("UNKNOWN_CODE"), null);
  assert.ok(listRegisteredCheats().length >= 2);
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
