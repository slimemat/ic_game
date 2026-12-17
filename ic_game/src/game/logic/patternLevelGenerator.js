import { COLORS } from "../data/PatternRecognitionLevels.js";
import { prepareLevelConfig } from "./PatternRecognitionRules.js";

function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickRandom(items, rng = Math.random) {
  return items[randomInt(0, items.length - 1, rng)];
}

export function shuffleArray(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i, rng);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const normalizeAngle = (angle) => ((angle % 360) + 360) % 360;

// Formas com simetria de 4 estados (apenas onde o lado azul aponta),
// 8 estados (ponta + lado azul) e 12 estados (ponteiro de relógio a cada 30°).
const FOUR_STATE_SHAPES = new Set([
  "split_square",
  "split_circle",
  "split_diamond",
]);

const CLOCK_ANGLES = Object.freeze(
  Array.from({ length: 12 }, (_, i) => i * 30),
);

export function canonicalTransformState(shape, state = {}) {
  const angle = normalizeAngle(Number(state.angle) || 0);
  if (shape === "clock_hand") {
    return { angle, flipX: false, flipY: false };
  }

  const flipX = Boolean(state.flipX);
  const flipY = Boolean(state.flipY);

  if (FOUR_STATE_SHAPES.has(shape)) {
    const effectiveAngle = normalizeAngle(angle + (flipX ? 180 : 0));
    return { angle: effectiveAngle, flipX: false, flipY: false };
  }

  const effectiveAngle = normalizeAngle(angle + (flipY ? 180 : 0));
  const effectiveFlipX = flipY ? !flipX : flipX;
  return { angle: effectiveAngle, flipX: effectiveFlipX, flipY: false };
}

export function canonicalTransformKey(shape, state) {
  const c = canonicalTransformState(shape, state);
  return `${c.angle}|${c.flipX ? 1 : 0}`;
}

/**
 * Aplica uma transformação no espaço de TELA sobre o estado `{ angle, flipX, flipY }`.
 * Garante correspondência exata com `sprite.setFlip(flipX, flipY)` + `sprite.setAngle(angle)` do Phaser.
 */
export function applyScreenTransform(state, op) {
  const angle = normalizeAngle(Number(state?.angle) || 0);
  let flipX = Boolean(state?.flipX);
  let flipY = Boolean(state?.flipY);

  switch (op) {
    case "rotate_60_cw":
      return { angle: normalizeAngle(angle + 60), flipX, flipY: false };
    case "rotate_60_ccw":
      return { angle: normalizeAngle(angle + 300), flipX, flipY: false };
    case "rotate_120_cw":
      return { angle: normalizeAngle(angle + 120), flipX, flipY: false };
    case "rotate_120_ccw":
      return { angle: normalizeAngle(angle + 240), flipX, flipY: false };
    case "rotate_90_cw":
      return { angle: normalizeAngle(angle + 90), flipX, flipY: false };
    case "rotate_90_ccw":
      return { angle: normalizeAngle(angle + 270), flipX, flipY: false };
    case "rotate_180":
      return { angle: normalizeAngle(angle + 180), flipX, flipY: false };
    case "flip_h": {
      // Espelho horizontal em tela:
      // Matriz de tela: R(angle) * diag(sx, sy), queremos diag(-1, 1) * R(angle) * diag(sx, sy).
      // Se angle = 0 ou 180: espelho horizontal de tela = flipX local (mantendo angle).
      // Se angle = 90 ou 270: espelho horizontal de tela = flipY local = rotaciona 180° + inverte flipX!
      if (angle === 0 || angle === 180) {
        return { angle, flipX: !flipX, flipY: false };
      }
      return {
        angle: normalizeAngle(angle + 180),
        flipX: !flipX,
        flipY: false,
      };
    }
    case "flip_v": {
      // Espelho vertical em tela:
      // Se angle = 0 ou 180: espelho vertical de tela = flipY local = rotaciona 180° + inverte flipX.
      // Se angle = 90 ou 270: espelho vertical de tela = flipX local (mantendo angle).
      if (angle === 0 || angle === 180) {
        return {
          angle: normalizeAngle(angle + 180),
          flipX: !flipX,
          flipY: false,
        };
      }
      return { angle, flipX: !flipX, flipY: false };
    }
    default:
      return { angle, flipX, flipY };
  }
}

const OP_METADATA = {
  rotate_60_cw: {
    promptKey: "pattern.prompts.transform_rotate_60_cw",
    hintKey: "pattern.hints.transform_rotate_60_cw",
    step1PromptKey: "pattern.prompts.step_1_rotate_60_cw",
    step1HintKey: "pattern.hints.step_1_rotate_60_cw",
    step2PromptKey: "pattern.prompts.step_2_rotate_60_cw_result",
    step2HintKey: "pattern.hints.step_2_rotate_60_cw_result",
  },
  rotate_60_ccw: {
    promptKey: "pattern.prompts.transform_rotate_60_ccw",
    hintKey: "pattern.hints.transform_rotate_60_ccw",
    step1PromptKey: "pattern.prompts.step_1_rotate_60_ccw",
    step1HintKey: "pattern.hints.step_1_rotate_60_ccw",
    step2PromptKey: "pattern.prompts.step_2_rotate_60_ccw_result",
    step2HintKey: "pattern.hints.step_2_rotate_60_ccw_result",
  },
  rotate_120_cw: {
    promptKey: "pattern.prompts.transform_rotate_120_cw",
    hintKey: "pattern.hints.transform_rotate_120_cw",
    step1PromptKey: "pattern.prompts.step_1_rotate_120_cw",
    step1HintKey: "pattern.hints.step_1_rotate_120_cw",
    step2PromptKey: "pattern.prompts.step_2_rotate_120_cw_result",
    step2HintKey: "pattern.hints.step_2_rotate_120_cw_result",
  },
  rotate_120_ccw: {
    promptKey: "pattern.prompts.transform_rotate_120_ccw",
    hintKey: "pattern.hints.transform_rotate_120_ccw",
    step1PromptKey: "pattern.prompts.step_1_rotate_120_ccw",
    step1HintKey: "pattern.hints.step_1_rotate_120_ccw",
    step2PromptKey: "pattern.prompts.step_2_rotate_120_ccw_result",
    step2HintKey: "pattern.hints.step_2_rotate_120_ccw_result",
  },
  rotate_90_cw: {
    promptKey: "pattern.prompts.transform_rotate_90_cw",
    hintKey: "pattern.hints.transform_rotate_90_cw",
    step1PromptKey: "pattern.prompts.step_1_rotate_90_cw",
    step1HintKey: "pattern.hints.step_1_rotate_90_cw",
    step2PromptKey: "pattern.prompts.step_2_rotate_90_cw_result",
    step2HintKey: "pattern.hints.step_2_rotate_90_cw_result",
  },
  rotate_90_ccw: {
    promptKey: "pattern.prompts.transform_rotate_90_ccw",
    hintKey: "pattern.hints.transform_rotate_90_ccw",
    step1PromptKey: "pattern.prompts.step_1_rotate_90_ccw",
    step1HintKey: "pattern.hints.step_1_rotate_90_ccw",
    step2PromptKey: "pattern.prompts.step_2_rotate_90_ccw_result",
    step2HintKey: "pattern.hints.step_2_rotate_90_ccw_result",
  },
  rotate_180: {
    promptKey: "pattern.prompts.transform_rotate_180",
    hintKey: "pattern.hints.transform_rotate_180",
    step1PromptKey: "pattern.prompts.step_1_rotate_180",
    step1HintKey: "pattern.hints.step_1_rotate_180",
    step2PromptKey: "pattern.prompts.step_2_rotate_180_result",
    step2HintKey: "pattern.hints.step_2_rotate_180_result",
  },
  flip_h: {
    promptKey: "pattern.prompts.transform_flip_h",
    hintKey: "pattern.hints.transform_flip_h",
    step1PromptKey: "pattern.prompts.step_1_flip_h",
    step1HintKey: "pattern.hints.step_1_flip_h",
    step2PromptKey: "pattern.prompts.step_2_flip_h_result",
    step2HintKey: "pattern.hints.step_2_flip_h_result",
  },
  flip_v: {
    promptKey: "pattern.prompts.transform_flip_v",
    hintKey: "pattern.hints.transform_flip_v",
    step1PromptKey: "pattern.prompts.step_1_flip_v",
    step1HintKey: "pattern.hints.step_1_flip_v",
    step2PromptKey: "pattern.prompts.step_2_flip_v_result",
    step2HintKey: "pattern.hints.step_2_flip_v_result",
  },
};

function getAllCanonicalStatesForShape(shape) {
  if (shape === "clock_hand") {
    return CLOCK_ANGLES.map((angle) => ({ angle, flipX: false, flipY: false }));
  }
  const angles = [0, 90, 180, 270];
  if (FOUR_STATE_SHAPES.has(shape)) {
    return angles.map((angle) => ({ angle, flipX: false, flipY: false }));
  }
  const states = [];
  for (const flipX of [false, true]) {
    for (const angle of angles) {
      states.push({ angle, flipX, flipY: false });
    }
  }
  return states;
}

const STEP_HINT_MAP = {
  30: "pattern.hints.rotate_cw_30",
  [-30]: "pattern.hints.rotate_ccw_30",
  45: "pattern.hints.rotate_cw_45",
  [-45]: "pattern.hints.rotate_ccw_45",
  60: "pattern.hints.rotate_cw_60",
  [-60]: "pattern.hints.rotate_ccw_60",
  90: "pattern.hints.rotate_cw_90",
  [-90]: "pattern.hints.rotate_ccw_90",
  120: "pattern.hints.rotate_cw_120",
  [-120]: "pattern.hints.rotate_ccw_120",
  135: "pattern.hints.rotate_cw_135",
  [-135]: "pattern.hints.rotate_ccw_135",
};

function buildDistinctAngleOptions(targetAngle, unitStep, extraRequired = []) {
  const options = [targetAngle];
  const pushUnique = (angle) => {
    const norm = normalizeAngle(angle);
    if (!options.includes(norm) && options.length < 4) {
      options.push(norm);
    }
  };

  for (const extra of extraRequired) {
    pushUnique(extra);
  }

  const unit = Math.abs(unitStep) || 30;
  const candidateOffsets = [
    unit,
    -unit,
    unit * 2,
    -unit * 2,
    180,
    90,
    -90,
    60,
    -60,
    30,
    -30,
    45,
    -45,
  ];
  for (const off of candidateOffsets) {
    if (options.length >= 4) break;
    pushUnique(targetAngle + off);
  }
  return options;
}

/**
 * Resolve fases do tipo "rotation" variando forma, ângulo inicial, direção (quando permitido)
 * e posição do slot faltante ("?").
 */
export function resolveRotationLevel(levelTemplate, rng = Math.random) {
  const gen = levelTemplate.generator;
  if (!gen) return levelTemplate;

  const shape =
    Array.isArray(gen.shapePool) && gen.shapePool.length > 0
      ? pickRandom(gen.shapePool, rng)
      : levelTemplate.shape;

  const anglePool =
    Array.isArray(gen.anglePool) && gen.anglePool.length > 0
      ? gen.anglePool
      : shape === "clock_hand"
        ? CLOCK_ANGLES
        : [0, 90, 180, 270];
  const startAngle = pickRandom(anglePool, rng);

  let step = gen.step ?? 90;
  let hintKey = levelTemplate.hintKey;
  if (gen.allowDirectionFlip && rng() >= 0.5) {
    step = -step;
  }
  if (gen.patternKind === "linear" && STEP_HINT_MAP[step]) {
    hintKey = STEP_HINT_MAP[step];
  }

  const totalLen =
    gen.sequenceLength || (levelTemplate.sequence?.length ?? 3) + 1;
  let fullSeq = [];

  if (gen.patternKind === "alternate") {
    const altDelta = gen.altDelta ?? 180;
    const secondAngle = normalizeAngle(startAngle + altDelta);
    for (let i = 0; i < totalLen; i++) {
      fullSeq.push(i % 2 === 0 ? startAngle : secondAngle);
    }
  } else if (gen.patternKind === "progressive") {
    const initialStep = gen.initialStep ?? 30;
    const deltaStep = gen.deltaStep ?? 30;
    let cur = startAngle;
    fullSeq.push(cur);
    for (let i = 1; i < totalLen; i++) {
      cur = normalizeAngle(cur + initialStep + (i - 1) * deltaStep);
      fullSeq.push(cur);
    }
  } else if (gen.patternKind === "compound_cycle") {
    const pattern =
      Array.isArray(gen.stepPattern) && gen.stepPattern.length > 0
        ? gen.stepPattern
        : [90, -30];
    let cur = startAngle;
    fullSeq.push(cur);
    for (let i = 1; i < totalLen; i++) {
      cur = normalizeAngle(cur + pattern[(i - 1) % pattern.length]);
      fullSeq.push(cur);
    }
  } else {
    for (let i = 0; i < totalLen; i++) {
      fullSeq.push(normalizeAngle(startAngle + i * step));
    }
  }

  const sequence = fullSeq.slice(0, totalLen - 1);
  const targetAngle = fullSeq[totalLen - 1];

  const extraRequired = Array.isArray(gen.missingIndexCandidates)
    ? gen.missingIndexCandidates
        .filter((idx) => idx >= 0 && idx < fullSeq.length)
        .map((idx) => fullSeq[idx])
    : [];

  let answerOptions;
  if (
    gen.patternKind === "progressive" ||
    gen.patternKind === "compound_cycle"
  ) {
    const unit = shape === "clock_hand" ? 30 : 45;
    answerOptions = buildDistinctAngleOptions(targetAngle, unit, extraRequired);
  } else if (Math.abs(step) === 45 || Math.abs(step) === 135) {
    const dir = step > 0 ? 1 : -1;
    const stepAbs = Math.abs(step);
    const windowAngles = [
      normalizeAngle(targetAngle - 3 * stepAbs * dir),
      normalizeAngle(targetAngle - 2 * stepAbs * dir),
      normalizeAngle(targetAngle - stepAbs * dir),
      targetAngle,
    ];
    answerOptions =
      new Set(windowAngles).size === 4
        ? windowAngles
        : buildDistinctAngleOptions(targetAngle, 45, extraRequired);
  } else if (
    shape === "clock_hand" ||
    Math.abs(step) === 30 ||
    Math.abs(step) === 60 ||
    Math.abs(step) === 120
  ) {
    const dir = step >= 0 ? 1 : -1;
    const absStep = Math.abs(step) || 30;
    const stepWindow = [
      normalizeAngle(targetAngle - 2 * absStep * dir),
      normalizeAngle(targetAngle - absStep * dir),
      targetAngle,
      normalizeAngle(targetAngle + absStep * dir),
    ];
    answerOptions =
      new Set(stepWindow).size === 4 &&
      extraRequired.every((a) => stepWindow.includes(a))
        ? stepWindow
        : buildDistinctAngleOptions(targetAngle, 30, extraRequired);
  } else if (
    gen.patternKind === "alternate" &&
    Math.abs(gen.altDelta ?? 180) === 90
  ) {
    const altAngle = normalizeAngle(startAngle + (gen.altDelta ?? 90));
    const distractor1 = normalizeAngle(startAngle + 45);
    const distractor2 = normalizeAngle(startAngle + 180);
    answerOptions = Array.from(
      new Set([startAngle, altAngle, distractor1, distractor2]),
    );
    const fallbackPool = [0, 45, 90, 135, 180, 225, 270, 315];
    for (const a of fallbackPool) {
      if (answerOptions.length >= 4) break;
      if (!answerOptions.includes(a)) answerOptions.push(a);
    }
    answerOptions = answerOptions.slice(0, 4);
  } else {
    answerOptions = [0, 90, 180, 270];
  }

  const correctOptionIndex = answerOptions.indexOf(targetAngle);

  let missingIndexCandidates = levelTemplate.missingIndexCandidates;
  if (Array.isArray(gen.missingIndexCandidates)) {
    const valid = gen.missingIndexCandidates.filter(
      (idx) =>
        idx >= 0 &&
        idx < fullSeq.length &&
        answerOptions.includes(fullSeq[idx]),
    );
    if (valid.length > 0) {
      missingIndexCandidates = valid;
    }
  }

  return {
    ...levelTemplate,
    shape,
    preserveColors: shape === "pointer" || shape === "clock_hand",
    hintKey,
    sequence,
    answerOptions,
    correctOptionIndex,
    ...(missingIndexCandidates ? { missingIndexCandidates } : {}),
  };
}

/**
 * Resolve fases do tipo "transformation" (1 ou 2 etapas), sorteando forma,
 * orientação base válida e garantindo opções visualmente únicas.
 */
export function resolveTransformationLevel(levelTemplate, rng = Math.random) {
  const gen = levelTemplate.generator;
  if (!gen) return levelTemplate;

  const optionCount =
    gen.optionCount || levelTemplate.answerOptions?.length || 4;
  const eligibleShapes = (
    gen.shapePool || [
      "split_square",
      "split_circle",
      "split_diamond",
      "split_shield",
      "split_triangle",
    ]
  ).filter((s) => optionCount <= 4 || !FOUR_STATE_SHAPES.has(s));

  const shape = pickRandom(
    eligibleShapes.length > 0
      ? eligibleShapes
      : ["split_triangle", "split_shield"],
    rng,
  );
  const allStates = getAllCanonicalStatesForShape(shape);

  if (gen.mode === "two_step") {
    const opPairs =
      Array.isArray(gen.opPairs) && gen.opPairs.length > 0
        ? gen.opPairs
        : [
            ["rotate_90_cw", "flip_h"],
            ["rotate_180", "flip_h"],
            ["rotate_90_ccw", "flip_v"],
            ["flip_h", "rotate_90_cw"],
            ["rotate_180", "rotate_90_ccw"],
            ["flip_v", "rotate_90_cw"],
          ];

    const shuffledPairs = shuffleArray(opPairs, rng);
    const shuffledBases = shuffleArray(allStates, rng);

    for (const [op1, op2] of shuffledPairs) {
      for (const baseCandidate of shuffledBases) {
        const baseShape = canonicalTransformState(shape, baseCandidate);
        const step1State = canonicalTransformState(
          shape,
          applyScreenTransform(baseShape, op1),
        );
        const step2State = canonicalTransformState(
          shape,
          applyScreenTransform(step1State, op2),
        );

        const kBase = canonicalTransformKey(shape, baseShape);
        const k1 = canonicalTransformKey(shape, step1State);
        const k2 = canonicalTransformKey(shape, step2State);

        // Garante que ambos os passos mudem o visual e não voltem imediatamente ao estado anterior
        if (k1 === kBase || k2 === k1 || k2 === kBase) {
          continue;
        }

        const required = [step1State, step2State];
        const usedKeys = new Set(
          required.map((s) => canonicalTransformKey(shape, s)),
        );
        const distractors = shuffleArray(allStates, rng).filter((s) => {
          const k = canonicalTransformKey(shape, s);
          if (usedKeys.has(k)) return false;
          usedKeys.add(k);
          return true;
        });

        const answerOptions = [
          ...required,
          ...distractors.slice(0, Math.max(0, optionCount - required.length)),
        ];

        const op1Meta = OP_METADATA[op1];
        const op2Meta = OP_METADATA[op2];

        return {
          ...levelTemplate,
          shape,
          baseShape,
          answerOptions,
          correctOptionIndex: 1, // step2State está no índice 1 antes do shuffle
          steps: [
            {
              promptKey: op1Meta.step1PromptKey,
              hintKey: op1Meta.step1HintKey,
              baseShape,
              correctOptionIndex: 0, // step1State
            },
            {
              promptKey: op2Meta.step2PromptKey,
              hintKey: op2Meta.step2HintKey,
              baseShape: step1State,
              correctOptionIndex: 1, // step2State
            },
          ],
        };
      }
    }

    return levelTemplate;
  }

  // Modo 1 etapa
  const opPool =
    Array.isArray(gen.opPool) && gen.opPool.length > 0
      ? gen.opPool
      : ["rotate_90_cw"];
  const op = pickRandom(opPool, rng);
  const opMeta = OP_METADATA[op];

  // Filtra bases onde a operação realmente muda a aparência da forma
  const validBases = allStates.filter((candidate) => {
    const base = canonicalTransformState(shape, candidate);
    const result = canonicalTransformState(
      shape,
      applyScreenTransform(base, op),
    );
    return (
      canonicalTransformKey(shape, base) !==
      canonicalTransformKey(shape, result)
    );
  });

  const baseShape = canonicalTransformState(
    shape,
    validBases.length > 0 ? pickRandom(validBases, rng) : allStates[0],
  );
  const targetState = canonicalTransformState(
    shape,
    applyScreenTransform(baseShape, op),
  );

  const usedKeys = new Set([canonicalTransformKey(shape, targetState)]);
  const distractors = shuffleArray(allStates, rng).filter((s) => {
    const k = canonicalTransformKey(shape, s);
    if (usedKeys.has(k)) return false;
    usedKeys.add(k);
    return true;
  });

  const answerOptions = [
    targetState,
    ...distractors.slice(0, Math.max(0, optionCount - 1)),
  ];

  return {
    ...levelTemplate,
    shape,
    promptKey: opMeta.promptKey,
    hintKey: opMeta.hintKey,
    baseShape,
    answerOptions,
    correctOptionIndex: 0,
  };
}

const COLOR_PALETTE = [
  COLORS.RED,
  COLORS.BLUE,
  COLORS.GREEN,
  COLORS.YELLOW,
  COLORS.PURPLE,
];

/**
 * Resolve fases do tipo "color" permutando a paleta de 5 cores acessíveis
 * e gerando a sequência conforme a regra do nível.
 */
export function resolveColorLevel(levelTemplate, rng = Math.random) {
  const gen = levelTemplate.generator;
  if (!gen) return levelTemplate;

  const palette = shuffleArray(COLOR_PALETTE, rng);
  const [A, B, C, D, E] = palette;

  let fullSeq;
  let answerOptions;
  let missingIndexCandidates = levelTemplate.missingIndexCandidates;

  switch (gen.colorRule) {
    case "alternate_2":
      fullSeq = [A, B, A, B, A];
      answerOptions = [A, B, C, D];
      break;
    case "cycle_3":
      fullSeq = [A, B, C, A, B, C];
      answerOptions = [A, B, C, D, E];
      break;
    case "palindrome":
      fullSeq = [A, B, C, B, A];
      answerOptions = [A, B, C, D];
      break;
    case "pairs":
      fullSeq = [A, A, B, B, C, C];
      answerOptions = [A, B, C, D];
      break;
    case "intercalated":
      fullSeq = [A, B, A, C, A, D];
      answerOptions = [D, B, C, A];
      break;
    case "growing_run":
      fullSeq = [A, B, B, C, C, C];
      answerOptions = [A, B, C, D];
      missingIndexCandidates = gen.missingIndexCandidates || [2, 4, 5];
      break;
    case "cycle_4":
      fullSeq = [A, B, C, D, A, B];
      answerOptions = [A, B, C, D, E];
      missingIndexCandidates = gen.missingIndexCandidates || [4, 5];
      break;
    case "double_interleave":
      fullSeq = [A, C, B, C, A, C, B];
      answerOptions = [A, B, C, D];
      missingIndexCandidates = gen.missingIndexCandidates || [4, 5, 6];
      break;
    case "color_two_step": {
      const variants = [
        {
          seq: [A, B, C, A, B, C],
          idx1: 4,
          idx2: 5,
          step1Hint: "pattern.hints.color_cycle_3",
          step2Hint: "pattern.hints.color_cycle_3",
        },
        {
          seq: [A, A, B, B, C, C],
          idx1: 3,
          idx2: 5,
          step1Hint: "pattern.hints.color_pairs",
          step2Hint: "pattern.hints.color_pairs",
        },
        {
          seq: [A, B, C, C, B, A],
          idx1: 4,
          idx2: 5,
          step1Hint: "pattern.hints.color_palindrome",
          step2Hint: "pattern.hints.color_palindrome",
        },
      ];
      const chosen = pickRandom(variants, rng);
      answerOptions = [A, B, C, D];
      const step1Correct = answerOptions.indexOf(chosen.seq[chosen.idx1]);
      const step2Correct = answerOptions.indexOf(chosen.seq[chosen.idx2]);
      return {
        ...levelTemplate,
        fullSequence: chosen.seq,
        sequence: chosen.seq.slice(0, -1),
        answerOptions,
        correctOptionIndex: step2Correct,
        steps: [
          {
            promptKey: "pattern.prompts.color_step_1",
            hintKey: chosen.step1Hint,
            missingIndex: chosen.idx1,
            correctOptionIndex: step1Correct,
          },
          {
            promptKey: "pattern.prompts.color_step_2",
            hintKey: chosen.step2Hint,
            missingIndex: chosen.idx2,
            correctOptionIndex: step2Correct,
          },
        ],
      };
    }
    case "color_rotation_hybrid": {
      const startAngle = pickRandom([0, 90, 180, 270], rng);
      const rotDir = rng() >= 0.5 ? 90 : -90;
      const hybridSeq = [
        { color: A, angle: normalizeAngle(startAngle) },
        { color: B, angle: normalizeAngle(startAngle + rotDir) },
        { color: C, angle: normalizeAngle(startAngle + 2 * rotDir) },
        { color: A, angle: normalizeAngle(startAngle + 3 * rotDir) },
        { color: B, angle: normalizeAngle(startAngle + 4 * rotDir) },
      ];
      const target = hybridSeq[4];
      const options = [
        target,
        { color: B, angle: normalizeAngle(target.angle + 90) },
        { color: C, angle: target.angle },
        { color: A, angle: normalizeAngle(target.angle + 180) },
      ];
      return {
        ...levelTemplate,
        hybridRotation: true,
        hintKey:
          rotDir > 0
            ? "pattern.hints.color_rotation_hybrid_cw"
            : "pattern.hints.color_rotation_hybrid_ccw",
        fullSequence: hybridSeq,
        sequence: hybridSeq.slice(0, 4),
        missingIndex: 4,
        answerOptions: options,
        correctOptionIndex: 0,
      };
    }
    default:
      return levelTemplate;
  }

  const sequence = fullSeq.slice(0, fullSeq.length - 1);
  const targetColor = fullSeq[fullSeq.length - 1];
  const correctOptionIndex = answerOptions.indexOf(targetColor);

  if (Array.isArray(gen.missingIndexCandidates)) {
    const valid = gen.missingIndexCandidates.filter(
      (idx) =>
        idx >= 0 &&
        idx < fullSeq.length &&
        answerOptions.includes(fullSeq[idx]),
    );
    if (valid.length > 0) {
      missingIndexCandidates = valid;
    }
  }

  return {
    ...levelTemplate,
    sequence,
    answerOptions,
    correctOptionIndex,
    ...(missingIndexCandidates ? { missingIndexCandidates } : {}),
  };
}

/**
 * Resolve um template de nível do PatternRecognition em uma instância concreta
 * e pronta para execução (com slot faltante resolvido e opções embaralhadas).
 */
export function resolvePatternLevel(levelTemplate, rng = Math.random) {
  if (!levelTemplate) return null;

  let resolved = levelTemplate;
  if (levelTemplate.generator) {
    if (levelTemplate.type === "rotation") {
      resolved = resolveRotationLevel(levelTemplate, rng);
    } else if (levelTemplate.type === "transformation") {
      resolved = resolveTransformationLevel(levelTemplate, rng);
    } else if (levelTemplate.type === "color") {
      resolved = resolveColorLevel(levelTemplate, rng);
    }
  }

  return prepareLevelConfig(resolved, rng);
}
