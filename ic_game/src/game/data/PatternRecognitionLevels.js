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
  // ── ETAPA 1: ROTAÇÃO GEOMÉTRICA E RELÓGIO ANALÓGICO (Fases 1 a 10) ──────
  // Começa com onboarding rápido (±90°), resgata '?' variável (Backward Fading)
  // e evolui para múltiplos de 30° no mostrador de relógio e passos progressivos.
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
    generator: {
      patternKind: "linear",
      step: 90,
      allowDirectionFlip: false, // Fase 1: sempre +90° horário após tutorial
      sequenceLength: 4,
      anglePool: [90, 180, 270],
      shapePool: ["triangle", "arrow", "l_shape", "semicircle", "wedge"],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "arrow",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_ccw_90",
    sequence: [180, 90, 0], // Sentido anti-horário -> 270°
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 3, // 270°
    generator: {
      patternKind: "linear",
      step: -90,
      allowDirectionFlip: false, // Fase 2: contraste imediato com giro anti-horário
      sequenceLength: 4,
      anglePool: [90, 180, 270],
      shapePool: ["arrow", "l_shape", "semicircle", "wedge", "triangle"],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "l_shape",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_90",
    sequence: [90, 270, 0], // Backward Fading: lacuna no meio da sequência
    answerOptions: [0, 90, 180, 270],
    correctOptionIndex: 2, // 180°
    missingIndex: 1,
    generator: {
      patternKind: "linear",
      step: 90,
      allowDirectionFlip: true,
      sequenceLength: 4,
      anglePool: [0, 90, 180, 270],
      shapePool: ["l_shape", "semicircle", "wedge", "t_shape", "arrow"],
      missingIndexCandidates: [1, 2],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_step_1h",
    hintKey: "pattern.hints.rotate_cw_30",
    sequence: [0, 30, 60, 90], // +1h (+30°) no relógio -> 120° (4h)
    answerOptions: [60, 90, 120, 150],
    correctOptionIndex: 2,
    generator: {
      patternKind: "linear",
      step: 30,
      allowDirectionFlip: false,
      sequenceLength: 5,
      shapePool: ["clock_hand"],
      anglePool: [0, 30, 60, 90, 120, 180, 270],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_step_2h",
    hintKey: "pattern.hints.rotate_cw_60",
    sequence: [0, 60, 120, 180], // +2h (+60°) -> 240° (8h)
    answerOptions: [120, 180, 240, 300],
    correctOptionIndex: 2,
    generator: {
      patternKind: "linear",
      step: 60,
      allowDirectionFlip: true,
      sequenceLength: 5,
      shapePool: ["clock_hand"],
      missingIndexCandidates: [2, 3, 4],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "chevron",
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_45",
    sequence: [0, 45, 90, 135], // Passos diagonais de 45° -> 180°
    answerOptions: [90, 135, 180, 225],
    correctOptionIndex: 2, // 180°
    generator: {
      patternKind: "linear",
      step: 45,
      allowDirectionFlip: true,
      sequenceLength: 5,
      anglePool: [0, 45, 90, 135, 180, 225, 270, 315],
      shapePool: ["chevron", "arrow", "wedge", "triangle", "l_shape"],
      missingIndexCandidates: [3, 4],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "pointer",
    preserveColors: true,
    promptKey: "pattern.prompts.rotation_sequence",
    hintKey: "pattern.hints.rotate_cw_135",
    sequence: [0, 135, 270, 45], // Salto amplo de 135° -> 180°
    answerOptions: [180, 315, 45, 90],
    correctOptionIndex: 0, // 180°
    generator: {
      patternKind: "linear",
      step: 135,
      allowDirectionFlip: true,
      sequenceLength: 5,
      anglePool: [0, 45, 90, 135, 180, 225, 270, 315],
      shapePool: ["pointer", "chevron", "arrow", "wedge"],
      missingIndexCandidates: [3, 4],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_step_4h",
    hintKey: "pattern.hints.rotate_cw_120",
    sequence: [0, 120, 240, 0], // +4h (+120°) -> 120°
    answerOptions: [0, 120, 240, 60],
    correctOptionIndex: 1,
    generator: {
      patternKind: "linear",
      step: 120,
      allowDirectionFlip: true,
      sequenceLength: 5,
      shapePool: ["clock_hand"],
      missingIndexCandidates: [2, 3, 4],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_progressive",
    hintKey: "pattern.hints.rotate_progressive_clock",
    sequence: [0, 30, 90, 180], // +30° (+1h), +60° (+2h), +90° (+3h) -> +120° (+4h) = 300°
    answerOptions: [240, 270, 300, 330],
    correctOptionIndex: 2,
    generator: {
      patternKind: "progressive",
      initialStep: 30,
      deltaStep: 30,
      sequenceLength: 5,
      shapePool: ["clock_hand"],
      missingIndexCandidates: [3, 4],
    },
  },
  {
    stageGroup: "stage1",
    difficulty: 1,
    type: "rotation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_compound_cycle",
    hintKey: "pattern.hints.rotate_compound_clock",
    sequence: [0, 90, 60, 150], // +3h (+90°), -1h (-30°), +3h (+90°) -> -1h (-30°) = 120°
    answerOptions: [90, 120, 180, 240],
    correctOptionIndex: 1,
    generator: {
      patternKind: "compound_cycle",
      stepPattern: [90, -30],
      sequenceLength: 5,
      shapePool: ["clock_hand"],
      missingIndexCandidates: [3, 4],
    },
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
    generator: {
      mode: "one_step",
      opPool: ["rotate_90_cw"],
      optionCount: 4,
      shapePool: [
        "split_square",
        "split_circle",
        "split_diamond",
        "split_shield",
        "split_triangle",
      ],
    },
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
    generator: {
      mode: "one_step",
      opPool: ["flip_h"],
      optionCount: 4,
      shapePool: [
        "split_triangle",
        "split_shield",
        "split_square",
        "split_circle",
        "split_diamond",
      ],
    },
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
    generator: {
      mode: "one_step",
      opPool: ["rotate_180"],
      optionCount: 4,
      shapePool: [
        "split_shield",
        "split_triangle",
        "split_square",
        "split_circle",
        "split_diamond",
      ],
    },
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
    generator: {
      mode: "one_step",
      opPool: ["flip_v"],
      optionCount: 4,
      shapePool: [
        "split_circle",
        "split_square",
        "split_diamond",
        "split_shield",
        "split_triangle",
      ],
    },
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
    generator: {
      mode: "two_step",
      optionCount: 4,
      shapePool: ["split_diamond", "split_square", "split_circle"],
      opPairs: [
        ["rotate_90_cw", "flip_h"],
        ["rotate_90_ccw", "flip_h"],
        ["rotate_90_cw", "flip_v"],
        ["rotate_90_ccw", "flip_v"],
      ],
    },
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
    generator: {
      mode: "one_step",
      opPool: ["rotate_90_ccw", "rotate_90_cw", "flip_h", "flip_v"],
      optionCount: 6,
      shapePool: ["split_triangle", "split_shield"],
    },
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
    generator: {
      mode: "two_step",
      optionCount: 6,
      shapePool: ["split_shield", "split_triangle"],
      opPairs: [
        ["rotate_180", "flip_h"],
        ["rotate_180", "flip_v"],
        ["flip_h", "rotate_90_cw"],
        ["flip_v", "rotate_90_ccw"],
      ],
    },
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
    generator: {
      mode: "two_step",
      optionCount: 4,
      shapePool: ["split_square", "split_circle", "split_diamond"],
      opPairs: [
        ["rotate_90_ccw", "flip_v"],
        ["rotate_90_cw", "flip_v"],
        ["rotate_90_ccw", "flip_h"],
        ["rotate_90_cw", "flip_h"],
      ],
    },
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_transform_calibrate",
    hintKey: "pattern.hints.transform_clock_two_step",
    baseShape: { angle: 0, flipX: false, flipY: false },
    answerOptions: [
      { angle: 0, flipX: false, flipY: false },
      { angle: 60, flipX: false, flipY: false },
      { angle: 120, flipX: false, flipY: false },
      { angle: 180, flipX: false, flipY: false },
      { angle: 240, flipX: false, flipY: false },
      { angle: 300, flipX: false, flipY: false },
    ],
    correctOptionIndex: 4, // +60° -> +180° = 240° (8h)
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_60_cw",
        hintKey: "pattern.hints.step_1_rotate_60_cw",
        baseShape: { angle: 0, flipX: false, flipY: false },
        correctOptionIndex: 1, // 60° (2h)
      },
      {
        promptKey: "pattern.prompts.step_2_rotate_180_result",
        hintKey: "pattern.hints.step_2_rotate_180_result",
        baseShape: { angle: 60, flipX: false, flipY: false },
        correctOptionIndex: 4, // 240° (8h)
      },
    ],
    generator: {
      mode: "two_step",
      optionCount: 6,
      shapePool: ["clock_hand"],
      opPairs: [
        ["rotate_60_cw", "rotate_180"],
        ["rotate_60_ccw", "rotate_180"],
        ["rotate_120_cw", "rotate_60_cw"],
      ],
    },
  },
  {
    difficulty: 3,
    type: "transformation",
    shape: "clock_hand",
    preserveColors: true,
    promptKey: "pattern.prompts.clock_transform_sync",
    hintKey: "pattern.hints.transform_clock_two_step",
    baseShape: { angle: 30, flipX: false, flipY: false },
    answerOptions: [
      { angle: 30, flipX: false, flipY: false },
      { angle: 90, flipX: false, flipY: false },
      { angle: 150, flipX: false, flipY: false },
      { angle: 210, flipX: false, flipY: false },
      { angle: 270, flipX: false, flipY: false },
      { angle: 330, flipX: false, flipY: false },
    ],
    correctOptionIndex: 1, // 30° + 120° = 150° -> -60° = 90° (3h)
    steps: [
      {
        promptKey: "pattern.prompts.step_1_rotate_120_cw",
        hintKey: "pattern.hints.step_1_rotate_120_cw",
        baseShape: { angle: 30, flipX: false, flipY: false },
        correctOptionIndex: 2, // 150° (5h)
      },
      {
        promptKey: "pattern.prompts.step_2_rotate_60_ccw_result",
        hintKey: "pattern.hints.step_2_rotate_60_ccw_result",
        baseShape: { angle: 150, flipX: false, flipY: false },
        correctOptionIndex: 1, // 90° (3h)
      },
    ],
    generator: {
      mode: "two_step",
      optionCount: 6,
      shapePool: ["clock_hand"],
      opPairs: [
        ["rotate_120_cw", "rotate_60_ccw"],
        ["rotate_120_ccw", "rotate_60_cw"],
        ["rotate_120_cw", "rotate_180"],
      ],
    },
  },
  // ── ETAPA 3: CORES, DUAS ETAPAS E HÍBRIDA (Fases 21 a 30) ────────────────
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
    generator: {
      colorRule: "alternate_2",
      missingIndexCandidates: [0, 2, 4],
    },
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
    generator: {
      colorRule: "cycle_3",
      missingIndexCandidates: [3, 4, 5],
    },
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
    generator: {
      colorRule: "palindrome",
      missingIndexCandidates: [0, 1, 3, 4],
    },
  },
  {
    difficulty: 2,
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
    generator: {
      colorRule: "pairs",
      missingIndexCandidates: [1, 3, 5],
    },
  },
  {
    difficulty: 2,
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
    generator: {
      colorRule: "intercalated",
      missingIndexCandidates: [2, 4, 5],
    },
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_growing_run",
    hintKey: "pattern.hints.color_growing_run",
    sequence: [
      COLORS.RED,
      COLORS.BLUE,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.GREEN,
    ],
    answerOptions: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.YELLOW],
    correctOptionIndex: 2, // Verde (1×A, 2×B, 3×C)
    generator: {
      colorRule: "growing_run",
      missingIndexCandidates: [2, 4, 5],
    },
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_cycle_4",
    hintKey: "pattern.hints.color_cycle_4",
    sequence: [
      COLORS.RED,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.YELLOW,
      COLORS.RED,
    ],
    answerOptions: [
      COLORS.RED,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.YELLOW,
      COLORS.PURPLE,
    ],
    correctOptionIndex: 1, // Azul
    generator: {
      colorRule: "cycle_4",
      missingIndexCandidates: [4, 5],
    },
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_double_interleave",
    hintKey: "pattern.hints.color_double_interleave",
    sequence: [
      COLORS.RED,
      COLORS.GREEN,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.RED,
      COLORS.GREEN,
    ],
    answerOptions: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.YELLOW],
    correctOptionIndex: 1, // Azul (trilha ímpar alterna RED/BLUE, par fixa GREEN)
    generator: {
      colorRule: "double_interleave",
      missingIndexCandidates: [4, 5, 6],
    },
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    promptKey: "pattern.prompts.color_two_step",
    hintKey: "pattern.hints.color_two_step",
    fullSequence: [
      COLORS.RED,
      COLORS.BLUE,
      COLORS.GREEN,
      COLORS.RED,
      COLORS.BLUE,
      COLORS.GREEN,
    ],
    sequence: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.RED, COLORS.BLUE],
    answerOptions: [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.YELLOW],
    correctOptionIndex: 2,
    steps: [
      {
        promptKey: "pattern.prompts.color_step_1",
        hintKey: "pattern.hints.color_cycle_3",
        missingIndex: 4,
        correctOptionIndex: 1,
      },
      {
        promptKey: "pattern.prompts.color_step_2",
        hintKey: "pattern.hints.color_cycle_3",
        missingIndex: 5,
        correctOptionIndex: 2,
      },
    ],
    generator: {
      colorRule: "color_two_step",
    },
  },
  {
    difficulty: 3,
    type: "color",
    shape: "circle",
    hybridRotation: true,
    promptKey: "pattern.prompts.color_rotation_hybrid",
    hintKey: "pattern.hints.color_rotation_hybrid_cw",
    sequence: [
      { color: COLORS.RED, angle: 0 },
      { color: COLORS.BLUE, angle: 90 },
      { color: COLORS.GREEN, angle: 180 },
      { color: COLORS.RED, angle: 270 },
    ],
    answerOptions: [
      { color: COLORS.BLUE, angle: 0 },
      { color: COLORS.BLUE, angle: 90 },
      { color: COLORS.GREEN, angle: 0 },
      { color: COLORS.RED, angle: 180 },
    ],
    correctOptionIndex: 0,
    generator: {
      colorRule: "color_rotation_hybrid",
    },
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
