import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DUSK_DELAY_MS,
  DUSK_RAMP_MS,
  DUSK_TOTAL_MS,
  computeDuskProgress,
  computeSkyStateForMinutes,
  interpolateHexColor,
} from "./duskSky.js";
import {
  isStageLateShift,
  resolveStageStartMinutes,
} from "../logic/workdayClock.js";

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

describe("resolveStageStartMinutes", () => {
  it("resolve nightStartMinutes (11:30) apenas na Etapa 2 com stage2TimeOfDay=night", () => {
    const stage2 = {
      stageNumber: 2,
      workday: {
        startMinutes: 510,
        nightStartMinutes: 690,
        durationMinutes: 180,
      },
    };
    assert.equal(resolveStageStartMinutes(null, {}), null);
    assert.equal(
      resolveStageStartMinutes(stage2, { stage2TimeOfDay: "day" }),
      510,
    );
    assert.equal(
      resolveStageStartMinutes(stage2, { stage2TimeOfDay: "night" }),
      690,
    );
    assert.equal(
      resolveStageStartMinutes(
        { stageNumber: 4, workday: { startMinutes: 780, durationMinutes: 90 } },
        {},
      ),
      780,
    );
  });
});

describe("isStageLateShift", () => {
  it("retorna false quando não há etapa ou horário", () => {
    assert.equal(isStageLateShift(null, {}), false);
    assert.equal(isStageLateShift({ stageNumber: 1 }, {}), false);
  });

  it("retorna false para todo o turno do estagiário (08:30–14:30) e true apenas se terminar >= 16:00", () => {
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 1,
          workday: { startMinutes: 510, durationMinutes: 180 },
        },
        {},
      ),
      false,
    );
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 2,
          workday: {
            startMinutes: 510,
            nightStartMinutes: 690,
            durationMinutes: 180,
          },
        },
        { stage2TimeOfDay: "day" },
      ),
      false,
    );
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 2,
          workday: {
            startMinutes: 510,
            nightStartMinutes: 690,
            durationMinutes: 180,
          },
        },
        { stage2TimeOfDay: "night" },
      ),
      false,
    );
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 3,
          workday: { startMinutes: 510, durationMinutes: 180 },
        },
        {},
      ),
      false,
    );
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 4,
          workday: {
            startMinutes: 780,
            durationMinutes: 90,
            endsDay: "always",
          },
        },
        {},
      ),
      false,
    );
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 5,
          workday: {
            startMinutes: 510,
            durationMinutes: 180,
            endsDay: "always",
          },
        },
        {},
      ),
      false,
    );
    // Etapa futura ou evento especial que realmente termina >= 16:00
    assert.equal(
      isStageLateShift(
        {
          stageNumber: 9,
          workday: { startMinutes: 900, durationMinutes: 120 },
        },
        {},
      ),
      true,
    );
  });
});

describe("computeSkyStateForMinutes", () => {
  it("mantém céu azul com sol em arco e sem lua às 11:30 e 14:30", () => {
    const mid = computeSkyStateForMinutes(11 * 60 + 30);
    const end = computeSkyStateForMinutes(14 * 60 + 30);

    for (const sky of [mid, end]) {
      assert.equal(sky.dia, 1);
      assert.equal(sky.noite, 0);
      assert.equal(sky.estrelas, 0);
      assert.equal(sky.luaOpacity, 0);
      assert.equal(sky.solOpacity, 1);
    }
    assert.ok(
      end.solX > mid.solX,
      "sol deve avançar no arco da esquerda para a direita",
    );
  });

  it("mostra entardecer às 17:00 sem lua e noite com lua às 19:00 ou overtime", () => {
    const sunset = computeSkyStateForMinutes(17 * 60);
    assert.ok(sunset.entardecer > 0);
    assert.equal(sunset.luaOpacity, 0);

    const night = computeSkyStateForMinutes(19 * 60);
    assert.equal(night.noite, 1);
    assert.equal(night.luaOpacity, 1);

    const overtime = computeSkyStateForMinutes(14 * 60 + 30, {
      isOvertime: true,
    });
    assert.equal(overtime.noite, 1);
    assert.equal(overtime.luaOpacity, 1);
  });
});
