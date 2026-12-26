import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DUSK_DELAY_MS,
  DUSK_RAMP_MS,
  DUSK_TOTAL_MS,
  computeDuskProgress,
  interpolateHexColor,
} from "./duskSky.js";
import { isStageLateShift } from "../logic/workdayClock.js";

describe("computeDuskProgress", () => {
  it("permanece em 0 até o fim do delay inicial (10s)", () => {
    assert.equal(computeDuskProgress(0), 0);
    assert.equal(computeDuskProgress(5_000), 0);
    assert.equal(computeDuskProgress(DUSK_DELAY_MS), 0);
    assert.equal(computeDuskProgress(-500), 0);
  });

  it("cresce suavemente entre 10s e 60s com smoothstep", () => {
    const mid = DUSK_DELAY_MS + DUSK_RAMP_MS / 2;
    assert.equal(computeDuskProgress(mid), 0.5);

    const early = computeDuskProgress(DUSK_DELAY_MS + DUSK_RAMP_MS * 0.25);
    const late = computeDuskProgress(DUSK_DELAY_MS + DUSK_RAMP_MS * 0.75);
    assert.ok(early > 0 && early < 0.25, `expected ${early} in (0, 0.25)`);
    assert.ok(late > 0.75 && late < 1, `expected ${late} in (0.75, 1)`);
  });

  it("limita o progresso em 1.0 após o tempo total (60s)", () => {
    assert.equal(computeDuskProgress(DUSK_TOTAL_MS), 1);
    assert.equal(computeDuskProgress(DUSK_TOTAL_MS + 120_000), 1);
  });
});

describe("interpolateHexColor", () => {
  it("retorna extremos corretos em t=0 e t=1", () => {
    assert.equal(interpolateHexColor(0x000000, 0xffffff, 0), 0x000000);
    assert.equal(interpolateHexColor(0x000000, 0xffffff, 1), 0xffffff);
  });

  it("interpola o ponto médio em t=0.5", () => {
    assert.equal(interpolateHexColor(0x000000, 0xfe8040, 0.5), 0x7f4020);
  });
});

describe("isStageLateShift", () => {
  it("retorna false quando não há etapa", () => {
    assert.equal(isStageLateShift(null, {}), false);
  });

  it("retorna true apenas para Etapa 2 no turno night e etapas endsDay=always", () => {
    assert.equal(isStageLateShift({ stageNumber: 1 }, {}), false);
    assert.equal(
      isStageLateShift({ stageNumber: 2 }, { stage2TimeOfDay: "morning" }),
      false,
    );
    assert.equal(
      isStageLateShift({ stageNumber: 2 }, { stage2TimeOfDay: "night" }),
      true,
    );
    assert.equal(isStageLateShift({ stageNumber: 3 }, {}), false);
    assert.equal(
      isStageLateShift({ stageNumber: 4, workday: { endsDay: "always" } }, {}),
      true,
    );
    assert.equal(isStageLateShift({ stageNumber: 5 }, {}), false);
  });
});
