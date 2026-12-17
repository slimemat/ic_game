/**
 * Configuração declarativa dos tutoriais interativos Just-in-Time e da Cola Visual do Rardi.
 *
 * Princípios SOLID e DRY:
 * - Fonte única da verdade para os conceitos espaciais (usada tanto pelo Modal de Tutorial
 *   quanto pelo Post-it de Dica in-game).
 * - Divisão Just-in-Time alinhada à progressão real das fases:
 *   1) `spatial_orientation` (Fase 1 - Etapa 1): Foco exclusivo em Rotação (Horário e Anti-horário)
 *      usando projeção mental + escolha entre alternativas (sem dissonância mecânica).
 *   2) `spatial_reflection` (Fase 11/16 - Etapa 2): Foco em Espelhamento (Horizontal e Vertical)
 *      vs. Rotação, exatamente quando as fases de transformação estreiam.
 */

import { resolveStageStartIndex } from "./PatternRecognitionLevels.js";

const baseClockImg = new URL(
  "../../assets/images/base_clock.png",
  import.meta.url,
).href;
const oneQuarterClockImg = new URL(
  "../../assets/images/one_quarter_clock.png",
  import.meta.url,
).href;
const arrowQuarterClockImg = new URL(
  "../../assets/images/arrow_quarter_clock.png",
  import.meta.url,
).href;
const oneQuarterAnticlockImg = new URL(
  "../../assets/images/one_quarter_anticlock.png",
  import.meta.url,
).href;
const arrowQuarterAnticlockImg = new URL(
  "../../assets/images/arrow_quarter_anticlock.png",
  import.meta.url,
).href;

const CLOCK_SKETCH_CW = Object.freeze([
  {
    src: baseClockImg,
    labelKey: "tutorials.sketches.clock_cw_1",
    tilt: "-2.5deg",
  },
  {
    src: oneQuarterClockImg,
    labelKey: "tutorials.sketches.clock_quarter",
    tilt: "1.5deg",
  },
  {
    src: arrowQuarterClockImg,
    labelKey: "tutorials.sketches.clock_cw_dir",
    tilt: "-1.5deg",
  },
]);

const CLOCK_SKETCH_CCW = Object.freeze([
  {
    src: baseClockImg,
    labelKey: "tutorials.sketches.clock_ccw_1",
    tilt: "2deg",
  },
  {
    src: oneQuarterAnticlockImg,
    labelKey: "tutorials.sketches.clock_quarter",
    tilt: "-1.8deg",
  },
  {
    src: arrowQuarterAnticlockImg,
    labelKey: "tutorials.sketches.clock_ccw_dir",
    tilt: "1.5deg",
  },
]);

export const VISUAL_CONCEPT_CARDS = Object.freeze({
  rotate_30: {
    concept: "rotate_30",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_30_title",
    badgeKey: "tutorials.diagram.badges.rotate_30",
    tutorialId: "spatial_orientation",
  },
  rotate_60: {
    concept: "rotate_60",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_60_title",
    badgeKey: "tutorials.diagram.badges.rotate_60",
    tutorialId: "spatial_orientation",
  },
  rotate_ccw_60: {
    concept: "rotate_ccw_60",
    color: "#bfdbfe",
    titleKey: "tutorials.rardi_notes.note_ccw_60_title",
    badgeKey: "tutorials.diagram.badges.rotate_ccw_60",
    tutorialId: "spatial_orientation",
  },
  rotate_cw: {
    concept: "rotate_cw",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_1_title",
    badgeKey: "tutorials.diagram.badges.rotate_cw",
    sketchImages: CLOCK_SKETCH_CW,
    tutorialId: "spatial_orientation",
  },
  rotate_ccw: {
    concept: "rotate_ccw",
    color: "#bfdbfe",
    titleKey: "tutorials.rardi_notes.note_2_title",
    badgeKey: "tutorials.diagram.badges.rotate_ccw",
    sketchImages: CLOCK_SKETCH_CCW,
    tutorialId: "spatial_orientation",
  },
  rotate_120: {
    concept: "rotate_120",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_120_title",
    badgeKey: "tutorials.diagram.badges.rotate_120",
    tutorialId: "spatial_orientation",
  },
  rotate_ccw_120: {
    concept: "rotate_ccw_120",
    color: "#bfdbfe",
    titleKey: "tutorials.rardi_notes.note_ccw_120_title",
    badgeKey: "tutorials.diagram.badges.rotate_ccw_120",
    tutorialId: "spatial_orientation",
  },
  rotate_135: {
    concept: "rotate_135",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_135_title",
    badgeKey: "tutorials.diagram.badges.rotate_135",
    tutorialId: "spatial_orientation",
  },
  rotate_clock_pattern: {
    concept: "rotate_clock_pattern",
    color: "#bae6fd",
    titleKey: "tutorials.rardi_notes.note_clock_pattern_title",
    badgeKey: "tutorials.diagram.badges.rotate_clock_pattern",
    tutorialId: "spatial_orientation",
  },
  rotate_180: {
    concept: "rotate_180",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_180_title",
    badgeKey: "tutorials.diagram.badges.rotate_180",
    tutorialId: "spatial_orientation",
  },
  rotate_45: {
    concept: "rotate_45",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_45_title",
    badgeKey: "tutorials.diagram.badges.rotate_45",
    tutorialId: "spatial_orientation",
  },
  rotate_ccw_45: {
    concept: "rotate_ccw_45",
    color: "#bfdbfe",
    titleKey: "tutorials.rardi_notes.note_ccw_45_title",
    badgeKey: "tutorials.diagram.badges.rotate_ccw_45",
    tutorialId: "spatial_orientation",
  },
  flip_h: {
    concept: "flip_h",
    color: "#fbcfe8",
    titleKey: "tutorials.rardi_notes.note_3_title",
    badgeKey: "tutorials.diagram.badges.flip_h",
    tutorialId: "spatial_reflection",
  },
  flip_v: {
    concept: "flip_v",
    color: "#bbf7d0",
    titleKey: "tutorials.rardi_notes.note_4_title",
    badgeKey: "tutorials.diagram.badges.flip_v",
    tutorialId: "spatial_reflection",
  },
  matrix_mirror: {
    concept: "matrix_mirror",
    color: "#bae6fd",
    titleKey: "tutorials.rardi_notes.note_matrix_mirror_title",
    badgeKey: "tutorials.rardi_notes.note_matrix_mirror_tag",
    tutorialId: "matrix_basics",
  },
  matrix_coords: {
    concept: "matrix_coords",
    color: "#fef08a",
    titleKey: "tutorials.rardi_notes.note_matrix_coords_title",
    badgeKey: "tutorials.rardi_notes.note_matrix_coords_tag",
    tutorialId: "matrix_basics",
  },
});

export const TUTORIALS_CONFIG = Object.freeze({
  // ── ETAPA 1 (Fase 1): ROTAÇÃO MENTAL (Horário e Anti-Horário) ────────────
  spatial_orientation: {
    id: "spatial_orientation",
    concept: "rotation",
    gameId: "pattern-recognition",
    triggerLevel: 1,
    interactionType: "choice",
    bundledTutorialIds: ["rotation_cw", "rotation_ccw"],
    shape: "spritepaint",
    titleKey: "tutorials.desk.desk_title",
    subtitleKey: "tutorials.desk.desk_badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.deg_90",
    explanationKey: "tutorials.unified.tip_mental",
    rardiNotes: [
      {
        id: "note_1_read",
        phase: "read",
        demoMode: "rotation_frames",
        actionKey: "rotate_cw",
        color: "#fef08a",
        shortTagKey: "tutorials.rardi_notes.tag_read_1",
        titleKey: "tutorials.rardi_notes.note_1_title",
        textKey: "tutorials.rardi_notes.note_1_frames_text",
        promptKey: "tutorials.desk.read_prompt_frames",
      },
      {
        id: "note_1_dial",
        phase: "practice",
        arenaMode: "touch_dial",
        targetAngle: 180,
        actionKey: "rotate_cw",
        color: "#fef08a",
        shortTagKey: "tutorials.rardi_notes.tag_practice_1",
        titleKey: "tutorials.rardi_notes.note_1_title",
        textKey: "tutorials.rardi_notes.note_1_text",
        promptKey: "tutorials.rotation_dial.prompt_180",
      },
      {
        id: "note_2_read",
        phase: "read",
        demoMode: "sequence_intro",
        actionKey: "rotate_cw",
        color: "#bfdbfe",
        shortTagKey: "tutorials.rardi_notes.tag_read_2",
        titleKey: "tutorials.rardi_notes.note_seq_title",
        textKey: "tutorials.rardi_notes.note_seq_text",
        promptKey: "tutorials.desk.read_prompt_sequence",
      },
      {
        id: "note_2",
        phase: "practice",
        actionKey: "rotate_cw",
        color: "#fef08a",
        shortTagKey: "tutorials.rardi_notes.tag_practice_2",
        titleKey: "tutorials.rardi_notes.note_1_title",
        textKey: "tutorials.rardi_notes.note_1_text",
        promptKey: "tutorials.desk.step_prompt_cw",
        options: [
          {
            id: "cw_opt_270",
            angle: 270,
            flipX: false,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_cw_picked_ccw",
          },
          {
            id: "cw_opt_90",
            angle: 90,
            flipX: false,
            flipY: false,
            isCorrect: true,
          },
          {
            id: "cw_opt_180",
            angle: 180,
            flipX: false,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_cw_picked_180",
          },
        ],
      },
    ],
  },

  // ── ETAPA 2 (Fase 11 Diurno / Fase 16 Noturno): ESPELHO VS. GIRO ─────────
  spatial_reflection: {
    id: "spatial_reflection",
    concept: "flip",
    gameId: "pattern-recognition",
    triggerLevel: resolveStageStartIndex("stage2_day", 11),
    alternateTriggerLevels: [resolveStageStartIndex("stage2_night", 16)],
    interactionType: "choice",
    bundledTutorialIds: ["flip_h", "flip_v"],
    shape: "spritepaint",
    titleKey: "tutorials.desk.reflection_title",
    subtitleKey: "tutorials.desk.reflection_badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.flip_h_done",
    explanationKey: "tutorials.unified.tip_mental",
    rardiNotes: [
      {
        id: "note_3_read",
        phase: "read",
        demoMode: "diagram",
        actionKey: "flip_h",
        color: "#fbcfe8",
        shortTagKey: "tutorials.rardi_notes.tag_read_1",
        titleKey: "tutorials.rardi_notes.note_3_title",
        textKey: "tutorials.rardi_notes.note_3_text",
        promptKey: "tutorials.desk.read_prompt_flip_h",
      },
      {
        id: "note_3",
        phase: "practice",
        actionKey: "flip_h",
        color: "#fbcfe8",
        tilt: "-1.5deg",
        icon: "⇄",
        titleKey: "tutorials.rardi_notes.note_3_title",
        shortTagKey: "tutorials.rardi_notes.tag_practice_1",
        goldenRuleKey: "tutorials.rardi_notes.note_3_golden_rule",
        textKey: "tutorials.rardi_notes.note_3_text",
        promptKey: "tutorials.desk.step_prompt_flip_h",
        options: [
          {
            id: "fliph_opt_rot90",
            angle: 90,
            flipX: false,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_fliph_picked_rot90",
          },
          {
            id: "fliph_opt_correct",
            angle: 0,
            flipX: true,
            flipY: false,
            isCorrect: true,
          },
          {
            id: "fliph_opt_rot180",
            angle: 180,
            flipX: false,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_fliph_picked_rot180",
          },
        ],
      },
      {
        id: "note_4_read",
        phase: "read",
        demoMode: "diagram",
        actionKey: "flip_v",
        color: "#bbf7d0",
        shortTagKey: "tutorials.rardi_notes.tag_read_2",
        titleKey: "tutorials.rardi_notes.note_4_title",
        textKey: "tutorials.rardi_notes.note_4_text",
        promptKey: "tutorials.desk.read_prompt_flip_v",
      },
      {
        id: "note_4",
        phase: "practice",
        actionKey: "flip_v",
        color: "#bbf7d0",
        tilt: "1.5deg",
        icon: "⇅",
        titleKey: "tutorials.rardi_notes.note_4_title",
        shortTagKey: "tutorials.rardi_notes.tag_practice_2",
        goldenRuleKey: "tutorials.rardi_notes.note_4_golden_rule",
        textKey: "tutorials.rardi_notes.note_4_text",
        promptKey: "tutorials.desk.step_prompt_flip_v",
        options: [
          {
            id: "flipv_opt_fliph",
            angle: 0,
            flipX: true,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_flipv_picked_fliph",
          },
          {
            id: "flipv_opt_rot90",
            angle: 90,
            flipX: false,
            flipY: false,
            isCorrect: false,
            errorTipKey: "tutorials.desk.wrong_flipv_picked_rot90",
          },
          {
            id: "flipv_opt_correct",
            angle: 0,
            flipX: false,
            flipY: true,
            isCorrect: true,
          },
        ],
      },
    ],
  },

  // ── JOGO 2 (Fase 1 - Matrix Mirror): ESPELHAMENTO + COORDENADAS ───────────
  matrix_basics: {
    id: "matrix_basics",
    concept: "matrix",
    gameId: "matrix-mirror",
    triggerLevel: 1,
    interactionType: "matrix",
    windowTitleKey: "tutorials.matrix.window_title",
    shape: "matrix",
    titleKey: "tutorials.matrix.title",
    subtitleKey: "tutorials.matrix.badge",
    instructionKey: "tutorials.matrix.instruction",
    feedbackKey: "tutorials.matrix.feedback_ok",
    explanationKey: "tutorials.matrix.tip_mental",
    rardiNotes: [
      {
        id: "note_matrix_mirror_read",
        phase: "read",
        demoMode: "diagram",
        actionKey: "matrix_mirror",
        color: "#bae6fd",
        shortTagKey: "tutorials.rardi_notes.tag_read_1",
        titleKey: "tutorials.rardi_notes.note_matrix_mirror_title",
        textKey: "tutorials.rardi_notes.note_matrix_mirror_text",
        promptKey: "tutorials.matrix.read_prompt_mirror",
      },
      {
        id: "note_matrix_mirror",
        phase: "practice",
        actionKey: "matrix_mirror",
        arenaMode: "mirror",
        targetCoord: "2,1",
        color: "#bae6fd",
        tilt: "-1.5deg",
        icon: "⇅",
        titleKey: "tutorials.rardi_notes.note_matrix_mirror_title",
        shortTagKey: "tutorials.rardi_notes.tag_practice_1",
        goldenRuleKey: "tutorials.rardi_notes.note_matrix_mirror_rule",
        textKey: "tutorials.rardi_notes.note_matrix_mirror_text",
        promptKey: "tutorials.matrix.step_prompt_mirror",
        errorTipKey: "tutorials.matrix.wrong_mirror_cell",
      },
      {
        id: "note_matrix_coords_read",
        phase: "read",
        demoMode: "diagram",
        actionKey: "matrix_coords",
        color: "#fef08a",
        shortTagKey: "tutorials.rardi_notes.tag_read_2",
        titleKey: "tutorials.rardi_notes.note_matrix_coords_title",
        textKey: "tutorials.rardi_notes.note_matrix_coords_text",
        promptKey: "tutorials.matrix.read_prompt_coords",
      },
      {
        id: "note_matrix_coords",
        phase: "practice",
        actionKey: "matrix_coords",
        arenaMode: "coordinate",
        targetCoord: "2,1",
        swappedCoord: "1,2",
        color: "#fef08a",
        tilt: "1.5deg",
        icon: "⊞",
        titleKey: "tutorials.rardi_notes.note_matrix_coords_title",
        shortTagKey: "tutorials.rardi_notes.tag_practice_2",
        goldenRuleKey: "tutorials.rardi_notes.note_matrix_coords_rule",
        textKey: "tutorials.rardi_notes.note_matrix_coords_text",
        promptKey: "tutorials.matrix.step_prompt_coords",
        errorTipKey: "tutorials.matrix.wrong_coord_cell",
        swappedErrorTipKey: "tutorials.matrix.wrong_coord_swapped",
      },
    ],
  },

  rotation_cw: {
    id: "rotation_cw",
    concept: "rotation",
    gameId: "pattern-recognition",
    triggerLevel: null,
    interactionType: "rotate_cw",
    shape: "spritepaint",
    titleKey: "tutorials.unified.title",
    subtitleKey: "tutorials.unified.badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.deg_90",
    explanationKey: "tutorials.unified.tip_mental",
  },
  rotation_ccw: {
    id: "rotation_ccw",
    concept: "rotation",
    gameId: "pattern-recognition",
    triggerLevel: null,
    interactionType: "rotate_ccw",
    shape: "spritepaint",
    titleKey: "tutorials.unified.title",
    subtitleKey: "tutorials.unified.badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.deg_ccw_90",
    explanationKey: "tutorials.unified.tip_mental",
  },
  flip_h: {
    id: "flip_h",
    concept: "flip",
    gameId: "pattern-recognition",
    triggerLevel: null,
    interactionType: "flip_h",
    axis: "vertical",
    shape: "spritepaint",
    titleKey: "tutorials.unified.title",
    subtitleKey: "tutorials.unified.badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.flip_h_done",
    explanationKey: "tutorials.unified.tip_mental",
  },
  flip_v: {
    id: "flip_v",
    concept: "flip",
    gameId: "pattern-recognition",
    triggerLevel: null,
    interactionType: "flip_v",
    axis: "horizontal",
    shape: "spritepaint",
    titleKey: "tutorials.unified.title",
    subtitleKey: "tutorials.unified.badge",
    instructionKey: "tutorials.unified.instruction",
    feedbackKey: "tutorials.degree_steps.flip_v_done",
    explanationKey: "tutorials.unified.tip_mental",
  },
});

/**
 * Busca um tutorial elegível para o nível atual do jogo.
 * @param {string} gameId
 * @param {number} level
 * @param {((tutorialId: string) => boolean)|null} [isCompletedFn]
 * @returns {typeof TUTORIALS_CONFIG[keyof typeof TUTORIALS_CONFIG]|null}
 */
export function getTutorialForLevel(gameId, level, isCompletedFn = null) {
  if (!gameId || !level) return null;

  for (const tutorial of Object.values(TUTORIALS_CONFIG)) {
    if (tutorial.gameId !== gameId) continue;

    const matchesPrimary = tutorial.triggerLevel === level;
    const matchesAlternate =
      Array.isArray(tutorial.alternateTriggerLevels) &&
      tutorial.alternateTriggerLevels.includes(level);

    if (matchesPrimary || matchesAlternate) {
      if (isCompletedFn && isCompletedFn(tutorial.id)) {
        continue;
      }
      return tutorial;
    }
  }

  return null;
}

/**
 * Resolve os metadados da "Cola Visual do Rardi" para uma fase (ou sub-etapa) do jogo.
 * Retorna `null` para fases não-espaciais (ex.: padrões de cores ou outros jogos),
 * mantendo o desacoplamento (OCP / DIP).
 *
 * @param {Object|null} levelConfig Configuração da fase atual
 * @param {number} [activeStepIndex=0] Índice da sub-etapa ativa (em fases de 2 passos)
 * @returns {typeof VISUAL_CONCEPT_CARDS[keyof typeof VISUAL_CONCEPT_CARDS]|null}
 */
export function resolveVisualHintForLevel(levelConfig, activeStepIndex = 0) {
  if (!levelConfig) return null;
  if (levelConfig.type === "color" && !levelConfig.hybridRotation) return null;

  let activeHintKey = levelConfig.hintKey || "";
  if (Array.isArray(levelConfig.steps) && levelConfig.steps.length > 0) {
    const safeIdx = Math.min(activeStepIndex, levelConfig.steps.length - 1);
    activeHintKey = levelConfig.steps[safeIdx]?.hintKey || activeHintKey;
  }

  if (!activeHintKey) return null;

  if (activeHintKey.includes("flip_h")) {
    return VISUAL_CONCEPT_CARDS.flip_h;
  }
  if (activeHintKey.includes("flip_v")) {
    return VISUAL_CONCEPT_CARDS.flip_v;
  }
  if (activeHintKey.includes("180")) {
    return VISUAL_CONCEPT_CARDS.rotate_180;
  }
  if (activeHintKey.includes("135")) {
    return activeHintKey.includes("ccw")
      ? VISUAL_CONCEPT_CARDS.rotate_ccw_45
      : VISUAL_CONCEPT_CARDS.rotate_135;
  }
  if (activeHintKey.includes("120")) {
    return activeHintKey.includes("ccw")
      ? VISUAL_CONCEPT_CARDS.rotate_ccw_120
      : VISUAL_CONCEPT_CARDS.rotate_120;
  }
  if (activeHintKey.includes("60")) {
    return activeHintKey.includes("ccw")
      ? VISUAL_CONCEPT_CARDS.rotate_ccw_60
      : VISUAL_CONCEPT_CARDS.rotate_60;
  }
  if (activeHintKey.includes("30")) {
    return VISUAL_CONCEPT_CARDS.rotate_30;
  }
  if (
    activeHintKey.includes("progressive_clock") ||
    activeHintKey.includes("compound_clock") ||
    activeHintKey.includes("clock_two_step")
  ) {
    return VISUAL_CONCEPT_CARDS.rotate_clock_pattern;
  }
  if (activeHintKey.includes("45") && activeHintKey.includes("ccw")) {
    return VISUAL_CONCEPT_CARDS.rotate_ccw_45;
  }
  if (activeHintKey.includes("45")) {
    return VISUAL_CONCEPT_CARDS.rotate_45;
  }
  if (activeHintKey.includes("ccw")) {
    return VISUAL_CONCEPT_CARDS.rotate_ccw;
  }
  if (
    activeHintKey.includes("cw") ||
    activeHintKey.includes("pingpong") ||
    levelConfig.type === "rotation"
  ) {
    return VISUAL_CONCEPT_CARDS.rotate_cw;
  }

  return null;
}
