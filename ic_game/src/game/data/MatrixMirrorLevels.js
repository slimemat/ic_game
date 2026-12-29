import {
  pickRandom,
  resolveMatrixLevel,
  toGrid,
} from "../logic/matrixLevelGenerator.js";

export { toGrid };

/**
 * Paleta do Matrix Mirror (valores numéricos para uso direto no Phaser).
 * Cada post-it "ligado" usa uma paleta: ciano = original, amarelo = jogador.
 */
export const COLORS = {
  ORIGINAL: { bg: 0x67e8f9, tape: 0x22d3ee, border: 0x0891b2 }, // ciano
  PLAYER: { bg: 0xfde047, tape: 0xfacc15, border: 0xca8a04 }, // amarelo
  PANEL: 0x0f172a,
  PANEL_ALPHA: 0.45,
  SLOT_ALPHA: 0.22,
  TEXT_OFF: "#cbd5e1",
  TEXT_ON: "#0f172a",
};

const randInt = (min, max, rng) => Math.floor(rng() * (max - min + 1)) + min;

/**
 * `mode`:
 *   - "mirror" (padrão): exibe Matriz Original + Espelho Vertical + Matriz do Jogador.
 *   - "select": exibe apenas uma matriz centralizada para análise/seleção por (Linha, Coluna).
 *
 * Cada fase também define `density` (no modo mirror) ou `generateParams` + `predicate`
 * (no modo select) para geração procedural válida e variada.
 */
export const LEVELS = [
  // ── Fases 1–4: Espelhamento Vertical (mobile portrait) ──────────────────
  {
    // Fase 1: Coluna 3x1 (Espelhamento Vertical / Lago: topo ⇄ base)
    mode: "mirror",
    i18nKey: "matrix.levels.line",
    hintKey: "matrix.hints.line",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 1, maxOn: 2 },
    input: [[1], [0], [0]],
    expected: [[0], [0], [1]],
    dimensions: { rows: 3, cols: 1 },
  },
  {
    // Fase 2: Bloco 2x2 (assimétrico na vertical)
    mode: "mirror",
    i18nKey: "matrix.levels.block2",
    hintKey: "matrix.hints.block2",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 1, maxOn: 2 },
    input: [
      [1, 0],
      [0, 0],
    ],
    expected: [
      [0, 0],
      [1, 0],
    ],
    dimensions: { rows: 2, cols: 2 },
  },
  {
    // Fase 3: Espelhamento Vertical 3x3
    mode: "mirror",
    i18nKey: "matrix.levels.lock3",
    hintKey: "matrix.hints.lock3",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 3, maxOn: 5 },
    input: [
      [1, 1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ],
    expected: [
      [0, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 4: Espelhamento Vertical 3x3 mais denso
    mode: "mirror",
    i18nKey: "matrix.levels.cross3",
    hintKey: "matrix.hints.cross3",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 4, maxOn: 6 },
    input: [
      [1, 0, 1],
      [0, 1, 0],
      [0, 1, 1],
    ],
    expected: [
      [0, 1, 1],
      [0, 1, 0],
      [1, 0, 1],
    ],
    dimensions: { rows: 3, cols: 3 },
  },

  // ── Fases 5–10: Análise e Seleção em Matriz Única (L, C) ────────────────
  {
    // Fase 5: Coordenada única aleatória dentro de 3x3
    mode: "select",
    i18nKey: "matrix.levels.coord_single",
    hintKey: "matrix.hints.coord_single",
    visualHintConcept: "matrix_coords",
    defaultParams: { row: 2, col: 3 },
    generateParams: (rows, cols, rng) => ({
      row: randInt(1, rows, rng),
      col: randInt(1, cols, rng),
    }),
    predicate: (r, c, { row, col }) => r === row && c === col,
    expected: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 0, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 6: Sequência posicional por linha (1 célula por linha)
    mode: "select",
    i18nKey: "matrix.levels.coord_sequence",
    hintKey: "matrix.hints.coord_sequence",
    visualHintConcept: "matrix_coords",
    defaultParams: { c1: 3, c2: 2, c3: 1 },
    generateParams: (_rows, cols, rng) => {
      const pool = Array.from({ length: cols }, (_, i) => i + 1);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = randInt(0, i, rng);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return { c1: pool[0], c2: pool[1], c3: pool[2] };
    },
    predicate: (r, c, { c1, c2, c3 }) =>
      (r === 1 && c === c1) || (r === 2 && c === c2) || (r === 3 && c === c3),
    expected: [
      [0, 0, 1],
      [0, 1, 0],
      [1, 0, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 7: Apenas as linhas pares em 4x3
    mode: "select",
    i18nKey: "matrix.levels.even_rows",
    hintKey: "matrix.hints.even_rows",
    visualHintConcept: "matrix_coords",
    predicate: (r) => r % 2 === 0,
    expected: [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      [1, 1, 1],
    ],
    dimensions: { rows: 4, cols: 3 },
  },
  {
    // Fase 8: Apenas as colunas ímpares em 3x4
    mode: "select",
    i18nKey: "matrix.levels.odd_cols",
    hintKey: "matrix.hints.odd_cols",
    visualHintConcept: "matrix_coords",
    predicate: (_r, c) => c % 2 === 1,
    expected: [
      [1, 0, 1, 0],
      [1, 0, 1, 0],
      [1, 0, 1, 0],
    ],
    dimensions: { rows: 3, cols: 4 },
  },
  {
    // Fase 9: Desafio de fechamento — Diagonal principal (L = C) em 4x4
    mode: "select",
    i18nKey: "matrix.levels.main_diagonal",
    hintKey: "matrix.hints.main_diagonal",
    visualHintConcept: "matrix_coords",
    predicate: (r, c) => r === c,
    expected: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 10: Desafio de fechamento — Coluna maior que a linha (C > L) em 4x4
    mode: "select",
    i18nKey: "matrix.levels.col_gt_row",
    hintKey: "matrix.hints.col_gt_row",
    visualHintConcept: "matrix_coords",
    predicate: (r, c) => c > r,
    expected: [
      [0, 1, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 0, 1],
      [0, 0, 0, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },

  // ── Fases 11–20 (Etapa 5 / Hard): Curva Alternada + Desafios no Fim do Bloco ──
  {
    // Fase 11: Espelhamento vertical 4x4 assimétrico
    mode: "mirror",
    i18nKey: "matrix.levels.mirror_4x4",
    hintKey: "matrix.hints.mirror_4x4",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 6, maxOn: 9 },
    input: [
      [1, 0, 1, 0],
      [0, 1, 1, 0],
      [1, 0, 0, 1],
      [0, 0, 1, 1],
    ],
    expected: [
      [0, 0, 1, 1],
      [1, 0, 0, 1],
      [0, 1, 1, 0],
      [1, 0, 1, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 12: L + C = target em 4x4
    mode: "select",
    i18nKey: "matrix.levels.sum_equals_5",
    hintKey: "matrix.hints.sum_equals_5",
    visualHintConcept: "matrix_coords",
    defaultParams: { target: 5 },
    generateParams: (_rows, _cols, rng) => ({
      target: pickRandom([3, 4, 5, 6], rng),
    }),
    predicate: (r, c, { target }) => r + c === target,
    expected: [
      [0, 0, 0, 1],
      [0, 0, 1, 0],
      [0, 1, 0, 0],
      [1, 0, 0, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 13: C - L = diff em 4x4
    mode: "select",
    i18nKey: "matrix.levels.col_minus_row_1",
    hintKey: "matrix.hints.col_minus_row_1",
    visualHintConcept: "matrix_coords",
    defaultParams: { diff: 1 },
    generateParams: (_rows, _cols, rng) => ({
      diff: pickRandom([1, 2], rng),
    }),
    predicate: (r, c, { diff }) => c - r === diff,
    expected: [
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [0, 0, 0, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 14: Espelhamento vertical 4x5
    mode: "mirror",
    i18nKey: "matrix.levels.mirror_4x5",
    hintKey: "matrix.hints.mirror_4x5",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 8, maxOn: 11 },
    input: [
      [1, 0, 0, 1, 0],
      [0, 1, 1, 0, 1],
      [1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1],
    ],
    expected: [
      [0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0],
      [0, 1, 1, 0, 1],
      [1, 0, 0, 1, 0],
    ],
    dimensions: { rows: 4, cols: 5 },
  },
  {
    // Fase 15: C = 2 * L em 4x4
    mode: "select",
    i18nKey: "matrix.levels.double_row_eq_col",
    hintKey: "matrix.hints.double_row_eq_col",
    visualHintConcept: "matrix_coords",
    predicate: (r, c) => c === 2 * r,
    expected: [
      [0, 1, 0, 0],
      [0, 0, 0, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 16: L * C >= minProduct em 4x4
    mode: "select",
    i18nKey: "matrix.levels.product_ge_9",
    hintKey: "matrix.hints.product_ge_9",
    visualHintConcept: "matrix_coords",
    defaultParams: { minProduct: 9 },
    generateParams: (_rows, _cols, rng) => ({
      minProduct: pickRandom([8, 9, 10, 12], rng),
    }),
    predicate: (r, c, { minProduct }) => r * c >= minProduct,
    expected: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 17: L + C múltiplo de 3 ou 4 em 4x4
    mode: "select",
    i18nKey: "matrix.levels.sum_mult_4",
    hintKey: "matrix.hints.sum_mult_4",
    visualHintConcept: "matrix_coords",
    defaultParams: { m1: 4, m2: 8 },
    generateParams: (_rows, _cols, rng) => {
      const base = pickRandom([3, 4], rng);
      return { m1: base, m2: base * 2 };
    },
    predicate: (r, c, { m1, m2 }) => r + c === m1 || r + c === m2,
    expected: [
      [0, 0, 1, 0],
      [0, 1, 0, 0],
      [1, 0, 0, 0],
      [0, 0, 0, 1],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 18: Desafio de lógica — |L - C| = diff em 4x4
    mode: "select",
    i18nKey: "matrix.levels.diff_equals_2",
    hintKey: "matrix.hints.diff_equals_2",
    visualHintConcept: "matrix_coords",
    defaultParams: { diff: 2 },
    generateParams: (_rows, _cols, rng) => ({
      diff: pickRandom([1, 2], rng),
    }),
    predicate: (r, c, { diff }) => Math.abs(r - c) === diff,
    expected: [
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ],
    dimensions: { rows: 4, cols: 4 },
  },
  {
    // Fase 19: Desafio final — Espelhamento vertical 4x5 denso
    mode: "mirror",
    i18nKey: "matrix.levels.mirror_5x4",
    hintKey: "matrix.hints.mirror_5x4",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 9, maxOn: 12 },
    input: [
      [0, 1, 1, 0, 1],
      [1, 0, 0, 1, 0],
      [0, 0, 1, 1, 0],
      [1, 1, 0, 0, 1],
    ],
    expected: [
      [1, 1, 0, 0, 1],
      [0, 0, 1, 1, 0],
      [1, 0, 0, 1, 0],
      [0, 1, 1, 0, 1],
    ],
    dimensions: { rows: 4, cols: 5 },
  },
  {
    // Fase 20: Desafio final — Espelhamento vertical 4x5 denso
    mode: "mirror",
    i18nKey: "matrix.levels.mirror_5x5",
    hintKey: "matrix.hints.mirror_5x5",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
    density: { minOn: 10, maxOn: 13 },
    input: [
      [1, 1, 0, 1, 0],
      [0, 1, 1, 0, 1],
      [1, 0, 1, 1, 0],
      [0, 0, 1, 0, 1],
    ],
    expected: [
      [0, 0, 1, 0, 1],
      [1, 0, 1, 1, 0],
      [0, 1, 1, 0, 1],
      [1, 1, 0, 1, 0],
    ],
    dimensions: { rows: 4, cols: 5 },
  },
];

/**
 * Resolve uma fase pelo número (1-based), gerando variação procedural válida.
 */
export function resolveLevelConfig(levelNumber = 1, rng = Math.random) {
  const index = Math.max(0, levelNumber - 1) % LEVELS.length;
  return resolveMatrixLevel(LEVELS[index], rng);
}
