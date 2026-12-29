/**
 * Regras puras do Pattern Recognition (sem Phaser).
 * Tudo aqui é determinístico e testável isoladamente.
 */

export const NO_ANSWER = -1;

export const AnswerStatus = Object.freeze({
  EMPTY: "empty",
  CORRECT: "correct",
  INCORRECT: "incorrect",
});

export function valuesEqual(a, b) {
  if (a === b) return true;
  if (a && b && typeof a === "object" && typeof b === "object") {
    return a.color === b.color && a.angle === b.angle;
  }
  return false;
}

function findOptionIndex(answerOptions, target) {
  return answerOptions.findIndex((opt) => valuesEqual(opt, target));
}

/**
 * Guarda qual opção (índice em answerOptions) ocupa o slot de resposta.
 */
export class AnswerSlot {
  constructor() {
    this.occupant = NO_ANSWER;
  }

  get isEmpty() {
    return this.occupant === NO_ANSWER;
  }

  /**
   * Coloca uma opção no slot.
   * @returns {number} índice da opção que foi deslocada (ou NO_ANSWER).
   */
  place(optionIndex) {
    const displaced = this.occupant;
    this.occupant = optionIndex;
    return displaced === optionIndex ? NO_ANSWER : displaced;
  }

  /** Remove a opção do slot, mas só se ela for a ocupante atual. */
  release(optionIndex) {
    if (this.occupant === optionIndex) this.occupant = NO_ANSWER;
  }

  clear() {
    this.occupant = NO_ANSWER;
  }
}

/**
 * Gerencia a organização visual dos post-its brancos nos slots da bandeja.
 * Mantém o mapeamento `slotIndex -> optionIndex`, permitindo reorganizar as
 * opções sem alterar a identidade (`optionIndex`) usada na validação da resposta.
 */
export class TrayArrangement {
  constructor(count = 0) {
    this.slots = [];
    this.reset(count);
  }

  reset(count = 0) {
    const safeCount = Math.max(0, Number(count) || 0);
    this.slots = Array.from({ length: safeCount }, (_, i) => i);
  }

  get length() {
    return this.slots.length;
  }

  getSlotOf(optionIndex) {
    return this.slots.indexOf(optionIndex);
  }

  getOptionAt(slotIndex) {
    if (slotIndex < 0 || slotIndex >= this.slots.length) return NO_ANSWER;
    return this.slots[slotIndex];
  }

  /**
   * Troca os donos de dois slots da bandeja.
   * @param {number} fromSlot
   * @param {number} toSlot
   * @returns {number} Índice da opção que ocupava `toSlot` e foi movida para `fromSlot`, ou NO_ANSWER.
   */
  moveOrSwap(fromSlot, toSlot) {
    if (
      fromSlot === toSlot ||
      fromSlot < 0 ||
      toSlot < 0 ||
      fromSlot >= this.slots.length ||
      toSlot >= this.slots.length
    ) {
      return NO_ANSWER;
    }

    const displacedOption = this.slots[toSlot];
    this.slots[toSlot] = this.slots[fromSlot];
    this.slots[fromSlot] = displacedOption;
    return displacedOption;
  }
}

export function evaluateAnswer(occupantIndex, correctOptionIndex) {
  if (occupantIndex === NO_ANSWER) return AnswerStatus.EMPTY;
  return occupantIndex === correctOptionIndex
    ? AnswerStatus.CORRECT
    : AnswerStatus.INCORRECT;
}

/**
 * Verifica se o centro de uma peça está sobre o slot.
 * `tolerance` é uma fração do tamanho do slot (generosa de propósito, para toque).
 */
export function isOverSlot(px, py, slotX, slotY, slotSize, tolerance = 0.7) {
  const limit = slotSize * tolerance;
  return Math.abs(px - slotX) <= limit && Math.abs(py - slotY) <= limit;
}

/**
 * Encontra o índice do slot da bandeja mais próximo sob a posição (px, py).
 * @param {number} px
 * @param {number} py
 * @param {Array<{x: number, y: number, size: number}>} traySlots
 * @param {number} [tolerance=0.65]
 * @returns {number} Índice do slot ou NO_ANSWER (-1).
 */
export function findTraySlotAt(px, py, traySlots, tolerance = 0.65) {
  if (!Array.isArray(traySlots) || traySlots.length === 0) return NO_ANSWER;

  let bestIndex = NO_ANSWER;
  let bestDistSq = Infinity;

  for (let i = 0; i < traySlots.length; i++) {
    const slot = traySlots[i];
    if (!slot || !isOverSlot(px, py, slot.x, slot.y, slot.size, tolerance)) {
      continue;
    }
    const dx = px - slot.x;
    const dy = py - slot.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIndex = i;
    }
  }

  return bestIndex;
}

/**
 * Clona a configuração de uma fase e embaralha as opções de resposta,
 * recalculando o correctOptionIndex (inclusive em fases multi-etapas `steps`)
 * para apontar para a nova posição de cada resposta correta.
 * @param {object} levelConfig
 * @param {() => number} [rng=Math.random]
 * @returns {object}
 */
export function shuffleLevelOptions(levelConfig, rng = Math.random) {
  if (!levelConfig || !Array.isArray(levelConfig.answerOptions)) {
    return levelConfig;
  }

  const { answerOptions, correctOptionIndex } = levelConfig;

  // Se correctOptionIndex não for válido, retorna o config original
  if (
    typeof correctOptionIndex !== "number" ||
    correctOptionIndex < 0 ||
    correctOptionIndex >= answerOptions.length
  ) {
    return levelConfig;
  }

  // Mapeia os itens preservando o índice original e quem é a resposta correta
  const items = answerOptions.map((val, idx) => ({
    val,
    origIdx: idx,
    isCorrect: idx === correctOptionIndex,
  }));

  // Fisher-Yates shuffle
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = items[i];
    items[i] = items[j];
    items[j] = temp;
  }

  const newOptions = items.map((item) => item.val);
  const newCorrectIndex = items.findIndex((item) => item.isCorrect);

  const result = {
    ...levelConfig,
    answerOptions: newOptions,
    correctOptionIndex:
      newCorrectIndex !== -1 ? newCorrectIndex : correctOptionIndex,
  };

  if (Array.isArray(levelConfig.steps)) {
    result.steps = levelConfig.steps.map((step) => {
      const mappedStepIdx = items.findIndex(
        (item) => item.origIdx === step.correctOptionIndex,
      );
      return {
        ...step,
        correctOptionIndex:
          mappedStepIdx !== -1 ? mappedStepIdx : step.correctOptionIndex,
      };
    });
  }

  return result;
}

/**
 * Resolve qual quadro da sequência será substituído pelo slot "?".
 * - Por padrão, mantém o "?" na última posição.
 * - Quando `allowSplitMissingSlot: true` (em sequências ímpares), mantém 50% de
 *   chance na última casa e 50% alternando entre o início (índice 0) e o meio.
 * - Também suporta `missingIndex` explícito ou `missingIndexCandidates`.
 * Garante que o valor do quadro escolhido exista em `answerOptions`.
 *
 * @param {object} levelConfig
 * @param {() => number} [rng=Math.random]
 * @returns {object}
 */
export function resolveMissingSlot(levelConfig, rng = Math.random) {
  if (
    !levelConfig ||
    (Array.isArray(levelConfig.steps) &&
      Array.isArray(levelConfig.fullSequence))
  ) {
    return levelConfig;
  }
  if (!Array.isArray(levelConfig.sequence)) {
    return levelConfig;
  }

  const { sequence, answerOptions, correctOptionIndex } = levelConfig;
  if (
    !Array.isArray(answerOptions) ||
    typeof correctOptionIndex !== "number" ||
    correctOptionIndex < 0 ||
    correctOptionIndex >= answerOptions.length
  ) {
    return levelConfig;
  }

  const fullSequence = [...sequence, answerOptions[correctOptionIndex]];
  const defaultMissingIndex = fullSequence.length - 1;
  let missingIndex = defaultMissingIndex;

  if (levelConfig.allowSplitMissingSlot && fullSequence.length >= 3) {
    const middleIndex = Math.floor(fullSequence.length / 2);
    const splitCandidates = [0, middleIndex].filter(
      (idx, pos, arr) =>
        arr.indexOf(idx) === pos &&
        idx !== defaultMissingIndex &&
        findOptionIndex(answerOptions, fullSequence[idx]) !== -1,
    );

    const roll = rng();
    if (roll >= 0.5 && splitCandidates.length > 0) {
      const subPick = Math.floor(((roll - 0.5) / 0.5) * splitCandidates.length);
      missingIndex =
        splitCandidates[Math.min(subPick, splitCandidates.length - 1)];
    }
  } else if (
    Array.isArray(levelConfig.missingIndexCandidates) &&
    levelConfig.missingIndexCandidates.length > 0
  ) {
    const validCandidates = levelConfig.missingIndexCandidates.filter(
      (idx) =>
        Number.isInteger(idx) &&
        idx >= 0 &&
        idx < fullSequence.length &&
        findOptionIndex(answerOptions, fullSequence[idx]) !== -1,
    );
    if (validCandidates.length > 0) {
      const pick = Math.floor(rng() * validCandidates.length);
      missingIndex = validCandidates[pick];
    }
  } else if (
    Number.isInteger(levelConfig.missingIndex) &&
    levelConfig.missingIndex >= 0 &&
    levelConfig.missingIndex < fullSequence.length &&
    findOptionIndex(answerOptions, fullSequence[levelConfig.missingIndex]) !==
      -1
  ) {
    missingIndex = levelConfig.missingIndex;
  }

  const targetValue = fullSequence[missingIndex];
  const resolvedCorrectIndex = findOptionIndex(answerOptions, targetValue);
  if (resolvedCorrectIndex === -1) {
    return {
      ...levelConfig,
      fullSequence,
      missingIndex: defaultMissingIndex,
    };
  }

  return {
    ...levelConfig,
    fullSequence,
    missingIndex,
    sequence: fullSequence.filter((_, idx) => idx !== missingIndex),
    correctOptionIndex: resolvedCorrectIndex,
  };
}

/**
 * Prepara a configuração da fase para execução: resolve o slot faltante e
 * embaralha as opções de resposta preservando `correctOptionIndex`.
 *
 * @param {object} levelConfig
 * @param {() => number} [rng=Math.random]
 * @returns {object}
 */
export function prepareLevelConfig(levelConfig, rng = Math.random) {
  const withSlot = resolveMissingSlot(levelConfig, rng);
  return shuffleLevelOptions(withSlot, rng);
}
