export const COLORS = {
  // Gameplay Colors (Paleta Universal Acessível Okabe-Ito / Alto Contraste)
  RED: 0xd55e00, // Vermillion / Laranja-avermelhado escuro (#D55E00)
  BLUE: 0x56b4e9, // Sky Blue / Azul claro (#56B4E9)
  GREEN: 0x009e73, // Bluish Green / Verde-azulado (#009E73)
  YELLOW: 0xf0e442, // Yellow / Amarelo puro (#F0E442)
  PURPLE: 0xcc79a7, // Reddish Purple / Magenta (#CC79A7),

  // UI and Shape Theme Colors
  SHAPE_DEFAULT: 0x63b3ed,
  SLOT_BG: 0x2d3748,
  SLOT_BORDER: 0xa0aec0,
  OPTION_BG: 0x1a202c,
  OPTION_BORDER: 0x4a5568,
  OPTION_BORDER_ACTIVE: 0x63b3ed,
};

export const COLOR_SYMBOLS = Object.freeze({
  [COLORS.RED]: {
    id: "triangle_up",
    symbol: "▲",
    labelKey: "pattern.colors.red",
    symbolColor: 0x5a1f00, // Tom sombra vinho/marrom escuro profundo (WCAG ~4.8:1)
  },
  [COLORS.BLUE]: {
    id: "cross",
    symbol: "+",
    labelKey: "pattern.colors.blue",
    symbolColor: 0x0f4366, // Tom sombra azul marinho profundo (WCAG ~4.5:1)
  },
  [COLORS.GREEN]: {
    id: "square",
    symbol: "■",
    labelKey: "pattern.colors.green",
    symbolColor: 0x003829, // Tom sombra verde floresta profundo (WCAG ~4.2:1)
  },
  [COLORS.YELLOW]: {
    id: "triangle_down",
    symbol: "▼",
    labelKey: "pattern.colors.yellow",
    symbolColor: 0x574f00, // Tom sombra âmbar/oliva escuro profundo (WCAG ~5.1:1)
  },
  [COLORS.PURPLE]: {
    id: "diamond",
    symbol: "◆",
    labelKey: "pattern.colors.purple",
    symbolColor: 0x4a1d37, // Tom sombra berinjela/vinho escuro profundo (WCAG ~4.3:1)
  },
});

const toCssHex = (num) => `#${Number(num).toString(16).padStart(6, "0")}`;

/**
 * Converte uma lista de cores numéricas do jogo em descritores prontos para UI Vue,
 * garantindo fonte única de verdade entre o Canvas (Phaser) e o chat.
 *
 * @param {number[]} [colorKeys]
 * @returns {Array<{ color: number, colorHex: string, symbolHex: string, symbolId: string, labelKey: string }>}
 */
export function getColorSwatches(
  colorKeys = [COLORS.RED, COLORS.BLUE, COLORS.GREEN],
) {
  return colorKeys
    .filter((color) => COLOR_SYMBOLS[color])
    .map((color) => {
      const sym = COLOR_SYMBOLS[color];
      return {
        color,
        colorHex: toCssHex(color),
        symbolHex: toCssHex(sym.symbolColor),
        symbolId: sym.id,
        labelKey: sym.labelKey,
      };
    });
}

/**
 * Cada objeto representa uma fase do jogo.
 *
 * Em todas as fases o jogador ARRASTA uma das `answerOptions` até o slot "?".
 * `promptKey` define o enunciado curto exibido no topo da tela.
 * `hintKey` define a orientação da regra exibida no botão de dica ("?").
 *
 * correctOptionIndex: índice (em answerOptions) da opção correta.
 */
export const LEVEL_CONFIGS = [
  // ── ETAPA 1: ROTAÇÃO GEOMÉTRICA (Fases 1 a 10) ───────────────────────────
  // Degrau 1 (Fases 1-4): 4 quadros em cima (3 amarelos + '?'), 4 opções consistentes
  // Começa com 2 fases seguidas no sentido horário (+90°) e depois 2 anti-horárias (-90°)
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "triangle",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_90",
    sequence: [0, 90, 180], // Sentido horário -> 270°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 3, // 270°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "arrow",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_90",
    sequence: [180, 270, 0], // Sentido horário -> 90°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 1, // 90°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "l_shape",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_ccw_90",
    sequence: [0, 270, 180], // Sentido anti-horário -> 90°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 1, // 90°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "semicircle",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_ccw_90",
    sequence: [180, 90, 0], // Sentido anti-horário -> 270°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 3, // 270°
  },
  // Degrau 2 (Fases 5-7): Alternâncias e variações sem voltar ao ponto inicial
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "t_shape",
    promptKey: "pattern.prompts.rotation_cycle",
    hintKey: "pattern.hints.alternate_180",
    sequence: [0, 180, 0], // Alternância 180° -> 180°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 2, // 180°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "wedge",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_90",
    sequence: [270, 0, 90], // Sentido horário -> 180° (sem voltar ao inicial)
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 2, // 180°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "l_shape",
    promptKey: "pattern.prompts.rotation_cycle",
    hintKey: "pattern.hints.alternate_pingpong",
    sequence: [0, 90, 0], // Alternância ping-pong -> 90° (sem voltar ao inicial)
    answerOptions: [0, 45, 90, 180],
    correctOptionIndex: 2, // 90°
  },
  // Degrau 3 (Fases 8-10): Passos de 45° com 5 quadros e 4 opções consistentes
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "chevron",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_45",
    sequence: [0, 45, 90, 135], // Rotação de 45° -> 180°
    answerOptions: [90, 135, 180, 225],
    correctOptionIndex: 2, // 180°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "pointer",
    preserveColors: true,
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_45",
    sequence: [45, 90, 135, 180], // Passos diagonais de 45° -> 225°
    answerOptions: [135, 180, 225, 270],
    correctOptionIndex: 2, // 225°
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "arrow",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_ccw_45",
    sequence: [0, 315, 270, 225], // Passos de -45° anti-horário -> 180°
    answerOptions: [135, 180, 225, 270],
    correctOptionIndex: 1, // 180°
  },
  // ── ETAPA 2 (DIURNO): TRANSFORMAÇÃO ESPACIAL E DIRETIVAS (Fases 11 a 15) ─
  {
    stageGroup: "stage2_day",
    difficulty: 2,
    type: "transformation",
    shape: "split_square",
    promptKey: "pattern.prompts.transform_rotate_90_cw",
    hintKey: "pattern.hints.transform_rotate_90_cw",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // 90° horário
  },
  {
    difficulty: 2,
    type: "transformation",
    shape: "split_triangle",
    promptKey: "pattern.prompts.transform_flip_h",
    hintKey: "pattern.hints.transform_flip_h",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 0, flipX: true, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // Espelhado horizontal
  },
  {
    difficulty: 2,
    type: "transformation",
    shape: "split_shield",
    promptKey: "pattern.prompts.transform_rotate_180",
    hintKey: "pattern.hints.transform_rotate_180",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: true, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 2, // 180°
  },
  {
    difficulty: 2,
    type: "transformation",
    shape: "split_circle",
    promptKey: "pattern.prompts.transform_flip_v",
    hintKey: "pattern.hints.transform_flip_v",
    baseShape: { angle: 90, flipX: false, flipY: false },
    answerOptions: [
      { angle: 90, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
      { angle: 0, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // Invertido topo e base
  },
  {
    difficulty: 2,
    type: "transformation",
    shape: "split_diamond",
    promptKey: "pattern.prompts.transform_rotate_90_flip_h",
    hintKey: "pattern.hints.transform_rotate_90_flip_h",
    baseShape: { angle: 90, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 0, // Resultado final após os 2 passos (0°: Esq Azul / Dir Laranja)
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_90_cw",
        hintKey: "pattern.hints.step_1_rotate_90_cw",
        baseShape: { angle: 90, flipX: false, flipY: false }, // Topo Azul / Base Laranja
        correctOptionIndex: 2, // 180° (Esq Laranja / Dir Azul)
      },
      {
        promptKey: "pattern.prompts.step_2_flip_h_result",
        hintKey: "pattern.hints.step_2_flip_h_result",
        baseShape: { angle: 180, flipX: false, flipY: false }, // Usa o Resultado 1 como nova base
        correctOptionIndex: 0, // 0° (Esq Azul / Dir Laranja)
      },
    ],
  },
  // ── ETAPA 2 (TURNO NOTURNO): TRANSFORMAÇÕES AVANÇADAS (Fases 16 a 20) ────
  {
    stageGroup: "stage2_night",
    difficulty: 3,
    type: "transformation",
    shape: "split_triangle",
    promptKey: "pattern.prompts.transform_rotate_90_ccw",
    hintKey: "pattern.hints.transform_rotate_90_ccw",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
      { angle: 0, flipX: true, flipY: false },
      { angle: 270, flipX: true, flipY: false },
    ],
    correctOptionIndex: 3, // 90° anti-horário (270°)
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "split_shield",
    promptKey: "pattern.prompts.transform_rotate_90_flip_h",
    hintKey: "pattern.hints.transform_rotate_90_flip_h",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
      { angle: 180, flipX: true, flipY: false },
      { angle: 0, flipX: true, flipY: false },
    ],
    correctOptionIndex: 4, // Meia-volta + espelho horizontal
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_180",
        hintKey: "pattern.hints.step_1_rotate_180",
        baseShape: { angle: 0, flipX: false, flipY: false },
        correctOptionIndex: 2, // 180° (Ponta p/ cima, Azul na direita)
      },
      {
        promptKey: "pattern.prompts.step_2_flip_h_result",
        hintKey: "pattern.hints.step_2_flip_h_result",
        baseShape: { angle: 180, flipX: false, flipY: false },
        correctOptionIndex: 4, // 180° + flipX (Ponta p/ cima, Azul na esquerda)
      },
    ],
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "split_square",
    promptKey: "pattern.prompts.transform_rotate_90_flip_h",
    hintKey: "pattern.hints.transform_rotate_90_flip_h",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // 90° (Topo Azul / Base Laranja)
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_90_ccw",
        hintKey: "pattern.hints.step_1_rotate_90_ccw",
        baseShape: { angle: 0, flipX: false, flipY: false },
        correctOptionIndex: 3, // 270° (Base Azul / Topo Laranja)
      },
      {
        promptKey: "pattern.prompts.step_2_flip_v_result",
        hintKey: "pattern.hints.step_2_flip_v_result",
        baseShape: { angle: 270, flipX: false, flipY: false },
        correctOptionIndex: 1, // 90° (Topo Azul / Base Laranja)
      },
    ],
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "split_triangle",
    promptKey: "pattern.prompts.transform_rotate_90_flip_h",
    hintKey: "pattern.hints.transform_rotate_90_flip_h",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
      { angle: 0, flipX: true, flipY: false },
      { angle: 90, flipX: true, flipY: false },
    ],
    correctOptionIndex: 5, // Espelho horizontal + giro 90° horário
    steps: [
      {
        promptKey: "pattern.prompts.step_1_flip_h",
        hintKey: "pattern.hints.step_1_flip_h",
        baseShape: { angle: 0, flipX: false, flipY: false },
        correctOptionIndex: 4, // 0° + flipX (Topo p/ cima, Azul na direita)
      },
      {
        promptKey: "pattern.prompts.step_2_rotate_90_cw_result",
        hintKey: "pattern.hints.step_2_rotate_90_cw_result",
        baseShape: { angle: 0, flipX: true, flipY: false },
        correctOptionIndex: 5, // 90° + flipX (Ponta p/ direita, Azul na base)
      },
    ],
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "split_circle",
    promptKey: "pattern.prompts.transform_rotate_90_flip_h",
    hintKey: "pattern.hints.transform_rotate_90_flip_h",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // Meia-volta + 90° anti-horário = 90° horário
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_180",
        hintKey: "pattern.hints.step_1_rotate_180",
        baseShape: { angle: 0, flipX: false, flipY: false },
        correctOptionIndex: 2, // 180° (Azul na direita)
      },
      {
        promptKey: "pattern.prompts.step_2_rotate_90_ccw_result",
        hintKey: "pattern.hints.step_2_rotate_90_ccw_result",
        baseShape: { angle: 180, flipX: false, flipY: false },
        correctOptionIndex: 1, // 90° (Azul no topo)
      },
    ],
  },
  // ── ETAPA 3+: CORES E COMPLEXIDADE ESTENDIDA (Fases 21+) ─────────────────
  {
    stageGroup: "stage3",
    difficulty: 2,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_sequence",
    hintKey: "pattern.hints.color_alternate_2",
    sequence: [COLORS.RED, COLORS.BLUE, COLORS.RED, COLORS.BLUE],
    answerOptions: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.YELLOW],
    correctOptionIndex: 0, // Vermelho
  },
  {
    difficulty: 2,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_sequence",
    hintKey: "pattern.hints.color_cycle_3",
    sequence: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.RED, COLORS.BLUE],
    answerOptions: [
      COLORS.RED,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.YELLOW,
      COLORS.PURPLE,
    ],
    correctOptionIndex: 2, // Verde
  },
  {
    difficulty: 2,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_palindrome",
    hintKey: "pattern.hints.color_palindrome",
    sequence: [COLORS.YELLOW, COLORS.PURPLE, COLORS.BLUE, COLORS.PURPLE],
    answerOptions: [COLORS.YELLOW, COLORS.PURPLE, COLORS.BLUE, COLORS.GREEN],
    correctOptionIndex: 0, // Amarelo (espelho do início)
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_pairs",
    hintKey: "pattern.hints.color_pairs",
    sequence: [
      COLORS.GREEN,
      COLORS.GREEN,
      COLORS.RED,
      COLORS.RED,
      COLORS.YELLOW,
    ],
    answerOptions: [COLORS.GREEN, COLORS.RED, COLORS.YELLOW, COLORS.BLUE],
    correctOptionIndex: 2, // Amarelo (completa o par)
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_intercalated",
    hintKey: "pattern.hints.color_intercalated",
    sequence: [
      COLORS.BLUE,
      COLORS.PURPLE,
      COLORS.BLUE,
      COLORS.YELLOW,
      COLORS.BLUE,
    ],
    answerOptions: [COLORS.RED, COLORS.PURPLE, COLORS.YELLOW, COLORS.BLUE],
    correctOptionIndex: 0, // Vermelho (nova cor que alterna com azul)
  },
];

/**
 * Filter level configurations by difficulty tier or pattern type.
 * Prepared for dynamic level generator and stage balancing.
 * @param {{ difficultyTier?: number, type?: string }} [filters]
 * @returns {typeof LEVEL_CONFIGS}
 */
export function getLevelsForConfig(filters = {}) {
  return LEVEL_CONFIGS.filter((lvl) => {
    if (filters.difficultyTier && lvl.difficulty !== filters.difficultyTier) {
      return false;
    }
    if (filters.type && lvl.type !== filters.type) {
      return false;
    }
    return true;
  });
}

/**
 * Resolve o número da fase (base 1) onde inicia um grupo de etapa (`stageGroup`),
 * evitando acoplamento por índices numéricos fixos entre etapas e tutoriais.
 * @param {string} stageGroup
 * @param {number} [fallback=1]
 * @returns {number}
 */
export function resolveStageStartIndex(stageGroup, fallback = 1) {
  const idx = LEVEL_CONFIGS.findIndex((lvl) => lvl.stageGroup === stageGroup);
  return idx >= 0 ? idx + 1 : fallback;
}
