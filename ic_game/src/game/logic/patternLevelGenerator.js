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

// Formas com simetria de 4 estados (apenas onde o lado azul aponta) vs 8 estados (ponta + lado azul)
const FOUR_STATE_SHAPES = new Set([
  "split_square",
  "split_circle",
  "split_diamond",
]);

/**
 * Converte um estado `{ angle, flipX, flipY }` na forma canônica visualmente
 * equivalente para a forma informada.
 *
 * No Phaser, `setFlip(flipX, flipY)` atua no espaço local da textura antes da
 * rotação horária `setAngle(angle)`.
 * - Para formas simétricas nos 2 eixos (`split_square`, `split_circle`, `split_diamond`),
 *   apenas a direção do lado azul importa (4 estados: 0, 90, 180, 270).
 * - Para formas com eixo vertical único (`split_shield`, `split_triangle`),
 *   `flipY` equivale a rotacionar 180° e inverter `flipX` (8 estados).
 */
export function canonicalTransformState(shape, state = {}) {
  const angle = normalizeAngle(Number(state.angle) || 0);
  const flipX = Boolean(state.flipX);
  const flipY = Boolean(state.flipY);

  if (FOUR_STATE_SHAPES.has(shape)) {
    // Em angle=0: flipX troca esquerda<->direita (+180°); flipY não muda esquerda/direita.
    // Como flip ocorre antes da rotação, flipX adiciona 180° ao ângulo final em qualquer rotação.
    const effectiveAngle = normalizeAngle(angle + (flipX ? 180 : 0));
    return { angle: effectiveAngle, flipX: false, flipY: false };
  }

  // Para split_shield e split_triangle (simetria apenas esquerda/direita na silhueta):
  // local flipY equivale a rotacionar 180° e inverter flipX.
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
      : [0, 90, 180, 270];
  const startAngle = pickRandom(anglePool, rng);

  let step = gen.step ?? 90;
  let hintKey = levelTemplate.hintKey;
  if (gen.allowDirectionFlip && rng() >= 0.5) {
    step = -step;
    if (Math.abs(step) === 90) {
      hintKey =
        step > 0 ? "pattern.hints.rotate_cw_90" : "pattern.hints.rotate_ccw_90";
    } else if (Math.abs(step) === 45) {
      hintKey =
        step > 0 ? "pattern.hints.rotate_cw_45" : "pattern.hints.rotate_ccw_45";
    }
  } else if (gen.patternKind === "linear") {
    if (Math.abs(step) === 90) {
      hintKey =
        step > 0 ? "pattern.hints.rotate_cw_90" : "pattern.hints.rotate_ccw_90";
    } else if (Math.abs(step) === 45) {
      hintKey =
        step > 0 ? "pattern.hints.rotate_cw_45" : "pattern.hints.rotate_ccw_45";
    }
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
  } else {
    for (let i = 0; i < totalLen; i++) {
      fullSeq.push(normalizeAngle(startAngle + i * step));
    }
  }

  const sequence = fullSeq.slice(0, totalLen - 1);
  const targetAngle = fullSeq[totalLen - 1];

  // Garante exatamente 4 opções distintas contendo targetAngle
  let answerOptions;
  if (Math.abs(step) === 45) {
    // Janela de 4 ângulos em passos de 45° contendo targetAngle e os últimos quadros
    const dir = step > 0 ? 1 : -1;
    const windowAngles = [
      normalizeAngle(targetAngle - 3 * 45 * dir),
      normalizeAngle(targetAngle - 2 * 45 * dir),
      normalizeAngle(targetAngle - 45 * dir),
      targetAngle,
    ];
    answerOptions = windowAngles;
  } else if (
    gen.patternKind === "alternate" &&
    Math.abs(gen.altDelta ?? 180) === 90
  ) {
    // Ping-pong 90°: inclui os 2 ângulos da alternância + 2 distratores plausíveis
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

  // Filtra missingIndexCandidates para garantir que o valor sorteado exista em answerOptions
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
    preserveColors: shape === "pointer",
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
