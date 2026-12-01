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

/**
 * Normaliza uma matriz 1D ([1,0,0]) ou 2D ([[1,0],[0,1]]) para sempre ser 2D.
 * Assim a Scene não precisa de `if (is2D)` espalhado pelo código.
 */
export const toGrid = (matrix) =>
  Array.isArray(matrix[0]) ? matrix : [matrix];

/**
 * `mode`:
 *   - "mirror" (padrão): exibe Matriz Original + Espelho Vertical + Matriz do Jogador.
 *   - "select": exibe apenas uma matriz centralizada para análise/seleção por (Linha, Coluna).
 *
 * `i18nKey` aponta para `matrix.levels.<id>` no pt-BR.json (title e description).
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
    // Fase 3: Desafio 3x3 (Linha 1 ⇄ Linha 3, Linha 2 fixa no centro)
    mode: "mirror",
    i18nKey: "matrix.levels.lock3",
    hintKey: "matrix.hints.lock3",
    visualHintConcept: "matrix_coords",
    axis: "vertical",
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
    // Fase 4: Padrão 3x3 mais denso (espelhamento vertical completo)
    mode: "mirror",
    i18nKey: "matrix.levels.cross3",
    hintKey: "matrix.hints.cross3",
    visualHintConcept: "matrix_mirror",
    axis: "vertical",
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
    // Fase 5: Coordenada única (Linha 2, Coluna 3)
    mode: "select",
    i18nKey: "matrix.levels.coord_single",
    hintKey: "matrix.hints.coord_single",
    visualHintConcept: "matrix_coords",
    expected: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 0, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 6: Sequência posicional por linha (diagonal secundária: 1,3 / 2,2 / 3,1)
    mode: "select",
    i18nKey: "matrix.levels.coord_sequence",
    hintKey: "matrix.hints.coord_sequence",
    visualHintConcept: "matrix_coords",
    expected: [
      [0, 0, 1],
      [0, 1, 0],
      [1, 0, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 7: Apenas as linhas pares (L = 2 e L = 4) em 4x3
    mode: "select",
    i18nKey: "matrix.levels.even_rows",
    hintKey: "matrix.hints.even_rows",
    visualHintConcept: "matrix_coords",
    expected: [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
      [1, 1, 1],
    ],
    dimensions: { rows: 4, cols: 3 },
  },
  {
    // Fase 8: Apenas as colunas ímpares (C = 1 e C = 3) em 3x4
    mode: "select",
    i18nKey: "matrix.levels.odd_cols",
    hintKey: "matrix.hints.odd_cols",
    visualHintConcept: "matrix_coords",
    expected: [
      [1, 0, 1, 0],
      [1, 0, 1, 0],
      [1, 0, 1, 0],
    ],
    dimensions: { rows: 3, cols: 4 },
  },
  {
    // Fase 9: Diagonal principal (L = C) em 3x3
    mode: "select",
    i18nKey: "matrix.levels.main_diagonal",
    hintKey: "matrix.hints.main_diagonal",
    visualHintConcept: "matrix_coords",
    expected: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
  {
    // Fase 10: Coluna maior que a linha (C > L) em 3x3
    mode: "select",
    i18nKey: "matrix.levels.col_gt_row",
    hintKey: "matrix.hints.col_gt_row",
    visualHintConcept: "matrix_coords",
    expected: [
      [0, 1, 1],
      [0, 0, 1],
      [0, 0, 0],
    ],
    dimensions: { rows: 3, cols: 3 },
  },
];
