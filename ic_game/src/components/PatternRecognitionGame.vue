<script setup>
import {
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  computed,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import { storeToRefs } from "pinia";
import Phaser from "phaser";
import PatternRecognitionScene from "../game/scenes/PatternRecognitionScene";
import { LEVEL_CONFIGS } from "../game/data/PatternRecognitionLevels";
import { resolvePatternLevel } from "../game/logic/patternLevelGenerator";
import { getThemeIdForLevel } from "../game/utils/patternTheme";
import { useStoryStore } from "../stores/story";
import { useSettingsStore } from "../stores/settings";
import { useProgressionStore } from "../stores/progression";
import { useGameSessionStore } from "../stores/gameSession";
import { useCheatsStore } from "../stores/cheats";
import { getChallengeXpConfig } from "../game/data/challengesCatalog";
import { useStagePerformance } from "../composables/useStagePerformance";
import AudioManager from "../game/managers/AudioManager";
import PauseModal from "./ui/PauseModal.vue";
import GameHud from "./ui/GameHud.vue";
import VictoryModal from "./ui/VictoryModal.vue";
import WarningCard from "./ui/WarningCard.vue";
import { useTutorialTrigger } from "../composables/useTutorialTrigger";
import InteractiveTutorialModal from "./tutorials/InteractiveTutorialModal.vue";
import RardiHintPostIt from "./tutorials/RardiHintPostIt.vue";
import SpotlightTutorialOverlay from "./tutorials/SpotlightTutorialOverlay.vue";
import { PATTERN_SPOTLIGHT_STEPS } from "../data/patternSpotlightSteps";
import { resolveVisualHintForLevel } from "../game/data/tutorialsConfig";
import { isStageLateShift } from "../game/logic/workdayClock";
import {
  DUSK_REGISTRY_ELAPSED_KEY,
  DUSK_REGISTRY_ENABLED_KEY,
} from "../game/utils/duskSky";

const INACTIVITY_HINT_DELAY_MS = 8000;

const NORMAL_CHALLENGE_LEVELS = [1, 3, 4, 5, 6, 11, 12, 14, 21, 22];
const HARD_CHALLENGE_LEVELS = [8, 9, 10, 16, 17, 19, 20, 26, 29, 30];

const props = defineProps({
  /** true quando aberto pelo Modo História (progresso vem da story store). */
  storyMode: { type: Boolean, default: false },
  /** Dificuldade selecionada na aba Desafios ('normal' | 'hard'). */
  difficulty: { type: String, default: "normal" },
});
const emit = defineEmits(["back"]);

const story = useStoryStore();
const settings = useSettingsStore();
const progression = useProgressionStore();
const session = useGameSessionStore();
const cheats = useCheatsStore();
const { isPaused, currentPatternCount, targetPatternCount } =
  storeToRefs(story);

const challengePool = computed(() =>
  props.difficulty === "hard" ? HARD_CHALLENGE_LEVELS : NORMAL_CHALLENGE_LEVELS,
);
const challengeStepIndex = ref(0);
const challengeXpEarned = ref(0);

const performance = useStagePerformance({
  storyMode: () => props.storyMode,
  totalChallenges: () =>
    props.storyMode ? targetPatternCount.value : challengePool.value.length,
});

// --- VUE STATE ---
const gameRoot = ref(null);
const game = shallowRef(null);
const gameScene = shallowRef(null);

const hasWon = ref(false);
const showWarning = ref(false);
const warningMessage = ref("");
const warningType = ref("info");

// Estado de UX: Dica contextual, Sub-etapas e Microcopy mecânico de arrastar
const isHintOpen = ref(false);
const shouldPulseHint = ref(false);
const isSlotFilled = ref(false);
const isDraggingPiece = ref(false);
const showInactivityHint = ref(false);
const currentStepIndex = ref(0);
const isOverlayDismissCooldown = ref(false);
const showUiSpotlight = ref(false);
const spotlightBounds = ref(null);
const SPOTLIGHT_SEEN_KEY = "ic_pattern_ui_spotlight_seen";
let inactivityTimer = null;
let warningTimer = null;
let dismissCooldownTimer = null;
let dismissCooldownRaf = null;

const stageStartLevel = computed(() => {
  if (!props.storyMode) return 1;
  const stage = story.currentStage;
  if (
    story.storyDecisions?.stage2TimeOfDay === "night" &&
    stage?.nightLevelStartIndex
  ) {
    return stage.nightLevelStartIndex;
  }
  return stage?.levelStartIndex || 1;
});

/** Nível inicial: no Modo História retoma do checkpoint da etapa atual. */
function getStartLevel() {
  if (props.storyMode) {
    const offset = Math.min(
      currentPatternCount.value,
      Math.max(0, targetPatternCount.value - 1),
    );
    return stageStartLevel.value + offset;
  }
  return challengePool.value[0] || 1;
}

const { t } = useI18n();

const currentLevel = ref(getStartLevel());

const {
  activeTutorial,
  completeActiveTutorial,
  skipActiveTutorial,
  replayTutorial,
} = useTutorialTrigger({
  gameId: "pattern-recognition",
  currentLevel,
});

const totalLevels = computed(() =>
  props.storyMode ? targetPatternCount.value : challengePool.value.length,
);

const stageLevel = computed(() =>
  props.storyMode
    ? currentPatternCount.value + 1
    : challengeStepIndex.value + 1,
);

const progressPercent = computed(() =>
  Math.min(100, Math.round((stageLevel.value / totalLevels.value) * 100)),
);

function resolveLevelConfig(levelNumber) {
  const idx = Math.min(Math.max(0, levelNumber - 1), LEVEL_CONFIGS.length - 1);
  return resolvePatternLevel(LEVEL_CONFIGS[idx]);
}

const currentLevelConfig = ref(resolveLevelConfig(currentLevel.value));

const currentLevelSteps = computed(
  () => currentLevelConfig.value?.steps || null,
);

const currentPromptText = computed(() => {
  const key =
    currentLevelConfig.value?.promptKey || "pattern.prompts.rotation_sequence";
  return t(key);
});

const currentHintText = computed(() => {
  if (currentLevelSteps.value?.length) {
    const activeIdx = Math.min(
      currentStepIndex.value,
      currentLevelSteps.value.length - 1,
    );
    const stepHintKey = currentLevelSteps.value[activeIdx]?.hintKey;
    if (stepHintKey) return t(stepHintKey);
  }
  const key = currentLevelConfig.value?.hintKey;
  return key ? t(key) : "";
});

const currentVisualHint = computed(() =>
  resolveVisualHintForLevel(currentLevelConfig.value, currentStepIndex.value),
);

function handleReplayTutorial(tutorialId) {
  isHintOpen.value = false;
  const fallbackId =
    currentLevelConfig.value?.type === "transformation"
      ? "spatial_reflection"
      : "spatial_orientation";
  replayTutorial(tutorialId || fallbackId);
}

const currentTypeName = computed(() => {
  const type = currentLevelConfig.value?.type;
  if (type === "rotation") return t("pattern.type_rotation");
  if (type === "transformation") return t("pattern.type_transformation");
  return t("pattern.type_color");
});

const currentTheme = computed(() => getThemeIdForLevel(currentLevel.value));

/**
 * O microcopy mecânico ("Arraste uma peça até o espaço '?'") aparece:
 * - Automaticamente apenas na Fase 1 (onboarding) enquanto o slot estiver vazio;
 * - Nas demais fases apenas após inatividade (8s) ou quando a dica (?) está aberta.
 */
const showDragMicrocopy = computed(
  () =>
    !isSlotFilled.value &&
    !isDraggingPiece.value &&
    !hasWon.value &&
    (currentLevel.value === 1 || showInactivityHint.value || isHintOpen.value),
);

function clearInactivityTimer() {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

function scheduleInactivityTimer() {
  if (activeTutorial.value) return;
  clearInactivityTimer();
  if (isSlotFilled.value || isPaused.value || hasWon.value) return;

  inactivityTimer = setTimeout(() => {
    if (!isSlotFilled.value && !isPaused.value && !hasWon.value) {
      showInactivityHint.value = true;
    }
  }, INACTIVITY_HINT_DELAY_MS);
}

function resetLevelUxState() {
  isHintOpen.value = false;
  shouldPulseHint.value = false;
  isSlotFilled.value = false;
  isDraggingPiece.value = false;
  showInactivityHint.value = false;
  currentStepIndex.value = 0;
  scheduleInactivityTimer();
}

function toggleHint() {
  isHintOpen.value = !isHintOpen.value;
  if (isHintOpen.value) {
    shouldPulseHint.value = false;
  }
  AudioManager.play("reply_sfx", { volume: 0.45 });
}

const isGameInputLocked = computed(
  () =>
    Boolean(activeTutorial.value) ||
    showUiSpotlight.value ||
    isHintOpen.value ||
    isPaused.value ||
    isOverlayDismissCooldown.value,
);

function dismissOverlaySafely(dismissFn) {
  if (dismissCooldownRaf !== null) {
    cancelAnimationFrame(dismissCooldownRaf);
    dismissCooldownRaf = null;
  }
  if (dismissCooldownTimer) {
    clearTimeout(dismissCooldownTimer);
    dismissCooldownTimer = null;
  }

  isOverlayDismissCooldown.value = true;
  dismissFn();

  dismissCooldownRaf = requestAnimationFrame(() => {
    dismissCooldownRaf = null;
    dismissCooldownTimer = setTimeout(() => {
      dismissCooldownTimer = null;
      isOverlayDismissCooldown.value = false;
    }, 120);
  });
}

function hasSeenUiSpotlight() {
  if (props.storyMode) {
    return story.hasSeenFeatureIntro("pattern-ui-spotlight");
  }
  try {
    return localStorage.getItem(SPOTLIGHT_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markUiSpotlightSeen() {
  if (props.storyMode) {
    story.markFeatureIntroSeen("pattern-ui-spotlight");
  }
  try {
    localStorage.setItem(SPOTLIGHT_SEEN_KEY, "1");
  } catch {
    // Ignore storage quota errors
  }
}

function refreshSpotlightBounds() {
  spotlightBounds.value = gameScene.value?.getTutorialBounds?.() || null;
}

function maybeOpenUiSpotlight() {
  if (!hasSeenUiSpotlight()) {
    refreshSpotlightBounds();
    showUiSpotlight.value = true;
  }
}

function completeUiSpotlight() {
  markUiSpotlightSeen();
  dismissOverlaySafely(() => {
    showUiSpotlight.value = false;
    scheduleInactivityTimer();
  });
}

const handleTutorialComplete = () => {
  dismissOverlaySafely(completeActiveTutorial);
  maybeOpenUiSpotlight();
};
const handleTutorialSkip = () => {
  dismissOverlaySafely(skipActiveTutorial);
  maybeOpenUiSpotlight();
};

function closeHint() {
  dismissOverlaySafely(() => {
    isHintOpen.value = false;
  });
}

const isStageDuskEnabled = computed(
  () =>
    props.storyMode &&
    isStageLateShift(story.currentStage, story.storyDecisions),
);

const resolvedTimeOfDay = computed(() => {
  if (!props.storyMode) return "day";
  if (isStageDuskEnabled.value) return "day";
  if (story.workdayPeriod === "overtime") return "night";
  return "day";
});

/** Passa para a cena Phaser os dados que ela precisa (via registry). */
function syncRegistry() {
  game.value?.registry.set("level", currentLevel.value);
  game.value?.registry.set("levelData", currentLevelConfig.value);
  game.value?.registry.set("stageLevel", stageLevel.value);
  game.value?.registry.set("totalLevels", totalLevels.value);
  game.value?.registry.set("stage2TimeOfDay", resolvedTimeOfDay.value);
  game.value?.registry.set(DUSK_REGISTRY_ENABLED_KEY, isStageDuskEnabled.value);
  game.value?.registry.set("colorSymbolsEnabled", settings.colorSymbolsEnabled);
  game.value?.registry.set("alwaysRight", cheats.alwaysRight);
}

watch(
  () => [
    settings.colorSymbolsEnabled,
    cheats.alwaysRight,
    isStageDuskEnabled.value,
  ],
  syncRegistry,
);

watch(currentLevel, () => {
  resetLevelUxState();
});

watch(
  isGameInputLocked,
  (locked) => {
    game.value?.registry.set("inputLocked", locked);
    gameScene.value?.setInputLocked(locked);
  },
  { immediate: true },
);

watch(activeTutorial, (tutorial) => {
  if (!tutorial) {
    scheduleInactivityTimer();
  }
});

// --- PAUSE: store (Vue) -> Phaser ---
watch(isPaused, (paused) => {
  if (paused) {
    clearInactivityTimer();
    gameScene.value?.scene.pause();
  } else {
    scheduleInactivityTimer();
    gameScene.value?.scene.resume();
  }
});

// --- PHASER INITIALIZATION ---
onMounted(() => {
  window.addEventListener("resize", refreshSpotlightBounds);
  story.setPaused(false);
  scheduleInactivityTimer();

  const handleWin = ({ isGroupComplete = false } = {}) => {
    if (isGameInputLocked.value) return;
    clearInactivityTimer();
    let reachedGoal = false;
    if (props.storyMode) {
      // Registra o acerto e XP na store
      reachedGoal = story.registerCorrectPattern();
    } else {
      const xpCfg = getChallengeXpConfig(
        "pattern-recognition",
        props.difficulty,
      );
      if (!session.challengeUnlockedByCheat && xpCfg.perLevel > 0) {
        progression.addXp(xpCfg.perLevel, "challenge_grind");
        challengeXpEarned.value += xpCfg.perLevel;
      }
      reachedGoal =
        isGroupComplete ||
        challengeStepIndex.value >= challengePool.value.length - 1;
      if (reachedGoal && !session.challengeUnlockedByCheat) {
        const bonus = xpCfg.completionBonus || 0;
        if (bonus > 0) {
          progression.addXp(bonus, "challenge_batch_bonus");
          challengeXpEarned.value += bonus;
        }
      }
    }

    if (reachedGoal || isGroupComplete) {
      // Concluiu o grupo de tarefas da etapa! Exibe o componente de vitória
      hasWon.value = true;
    } else {
      // Tarefa intermediária: atualiza o nível da etapa e transiciona
      if (props.storyMode) {
        currentLevel.value = stageStartLevel.value + currentPatternCount.value;
      } else {
        challengeStepIndex.value += 1;
        currentLevel.value = challengePool.value[challengeStepIndex.value] || 1;
      }
      currentLevelConfig.value = resolveLevelConfig(currentLevel.value);
      syncRegistry();
      gameScene.value?.resetLevel({ animateIn: true });
    }
  };

  const handleError = (msg, { isMistake = true } = {}) => {
    if (isGameInputLocked.value) return;
    if (isMistake) {
      performance.recordMistake();
      if (!isHintOpen.value) {
        shouldPulseHint.value = true;
      }
    }
    triggerWarning(msg, "error");
  };

  const handleSlotChange = ({
    isSlotFilled: filled = false,
    isInteracting = false,
  } = {}) => {
    if (isGameInputLocked.value) return;
    isSlotFilled.value = Boolean(filled);
    isDraggingPiece.value = Boolean(isInteracting);
    if (filled || isInteracting) {
      showInactivityHint.value = false;
      clearInactivityTimer();
    } else {
      scheduleInactivityTimer();
    }
  };

  const handleStepChange = ({ stepIndex = 0 } = {}) => {
    if (isGameInputLocked.value) return;
    currentStepIndex.value = stepIndex;
    shouldPulseHint.value = false;
  };

  const scene = new PatternRecognitionScene(
    handleWin,
    handleError,
    handleSlotChange,
    handleStepChange,
  );
  gameScene.value = scene;

  game.value = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot.value,
    backgroundColor: "#101820", // a Scene sobrescreve com a cor do tema
    pixelArt: true,
    roundPixels: true,
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: "100%",
      height: "100%",
    },
    callbacks: {
      preBoot: (gameInstance) => {
        gameInstance.registry.set("inputLocked", isGameInputLocked.value);
        gameInstance.registry.set("level", currentLevel.value);
        gameInstance.registry.set("levelData", currentLevelConfig.value);
        gameInstance.registry.set("stageLevel", stageLevel.value);
        gameInstance.registry.set("totalLevels", totalLevels.value);
        gameInstance.registry.set("stage2TimeOfDay", resolvedTimeOfDay.value);
        gameInstance.registry.set(
          DUSK_REGISTRY_ENABLED_KEY,
          isStageDuskEnabled.value,
        );
        gameInstance.registry.set(DUSK_REGISTRY_ELAPSED_KEY, 0);
        gameInstance.registry.set(
          "colorSymbolsEnabled",
          settings.colorSymbolsEnabled,
        );
        gameInstance.registry.set("alwaysRight", cheats.alwaysRight);
      },
    },
    scene,
  });

  syncRegistry();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", refreshSpotlightBounds);
  clearInactivityTimer();
  clearTimeout(warningTimer);
  if (dismissCooldownRaf !== null) {
    cancelAnimationFrame(dismissCooldownRaf);
  }
  clearTimeout(dismissCooldownTimer);
  story.setPaused(false);
  game.value?.destroy(true);
  game.value = null;
  gameScene.value = null;
});

// --- CONTROLS ---
/** Reinicia o jogo inteiro: volta ao nível 1 da etapa atual (e zera o progresso salvo na história). */
const resetGame = () => {
  performance.resetPerformance();
  challengeStepIndex.value = 0;
  challengeXpEarned.value = 0;
  currentLevel.value = props.storyMode
    ? stageStartLevel.value
    : challengePool.value[0] || 1;
  currentLevelConfig.value = resolveLevelConfig(currentLevel.value);
  resetLevelUxState();
  game.value?.registry.set(DUSK_REGISTRY_ELAPSED_KEY, 0);
  syncRegistry();
  gameScene.value?.resetLevel();
  hasWon.value = false;
  resumeGame();
};

const nextLevel = () => {
  hasWon.value = false;

  // Meta atingida: conclui a tarefa; o App.vue troca de tela pelo checkpoint
  if (props.storyMode && story.isGoalReached) {
    story.completeTask();
    return;
  }

  performance.resetPerformance();
  if (props.storyMode) {
    currentLevel.value = stageStartLevel.value + currentPatternCount.value;
  } else {
    challengeStepIndex.value = 0;
    challengeXpEarned.value = 0;
    currentLevel.value = challengePool.value[0] || 1;
  }
  currentLevelConfig.value = resolveLevelConfig(currentLevel.value);
  resetLevelUxState();
  syncRegistry();
  gameScene.value?.resetLevel();
};

const pauseGame = () => story.setPaused(true);
const resumeGame = () => story.setPaused(false);

const triggerWarning = (msg, type = "info") => {
  clearTimeout(warningTimer);
  warningMessage.value = msg;
  warningType.value = type;
  showWarning.value = true;
  warningTimer = setTimeout(() => (showWarning.value = false), 3000);
};
</script>

<template>
  <main class="game-screen">
    <!-- Aviso Dinâmico -->
    <WarningCard
      :isVisible="showWarning"
      :message="warningMessage"
      :type="warningType"
    />

    <!-- HUD Superior Responsivo (Progresso + Enunciado + Dica + Pausa) -->
    <GameHud
      :stageLevel="stageLevel"
      :totalLevels="totalLevels"
      :levelLabel="$t('pattern.level', { num: stageLevel })"
      :progressPercent="progressPercent"
      :promptText="currentPromptText"
      :promptKey="currentLevel"
      :steps="currentLevelSteps"
      :currentStepIndex="currentStepIndex"
      :hasHint="Boolean(currentHintText)"
      :isHintOpen="isHintOpen"
      :shouldPulseHint="shouldPulseHint"
      :hintAriaLabel="$t('pattern.hint_button_aria')"
      :hintButtonLabel="$t('pattern.hint_button_label')"
      @toggle-hint="toggleHint"
      @pause="pauseGame"
    />

    <!-- Phaser container -->
    <div
      ref="gameRoot"
      class="game-root"
      :class="{ 'is-input-locked': isGameInputLocked }"
      :inert="isGameInputLocked || undefined"
      aria-label="Pattern Recognition Game"
    ></div>

    <!-- Microcopy Mecânico Secundário (Onboarding na Fase 1 ou por inatividade/dica) -->
    <transition name="microcopy-fade">
      <div
        v-if="showDragMicrocopy"
        class="pattern-bottom-microcopy"
        aria-live="polite"
      >
        <span class="drag-microcopy-pill">
          <span aria-hidden="true">👆</span>
          {{ $t("pattern.mechanics.drag_to_slot") }}
        </span>
      </div>
    </transition>

    <!-- Modal Full-Focus de Dica (Post-it do Rardi) -->
    <transition name="postit-modal-fade">
      <RardiHintPostIt
        v-if="isHintOpen && currentHintText"
        :hintText="currentHintText"
        :visualHint="currentVisualHint"
        @close="closeHint"
        @replay-tutorial="handleReplayTutorial"
      />
    </transition>

    <!-- Âncoras invisíveis para o Spotlight medir áreas do Canvas Phaser -->
    <div
      class="spotlight-anchor spotlight-anchor--reference"
      :class="{ 'has-exact-bounds': Boolean(spotlightBounds?.reference) }"
      :style="spotlightBounds?.reference || undefined"
      data-tutorial-target="pattern-reference"
      aria-hidden="true"
    ></div>
    <div
      class="spotlight-anchor spotlight-anchor--options"
      :class="{ 'has-exact-bounds': Boolean(spotlightBounds?.options) }"
      :style="spotlightBounds?.options || undefined"
      data-tutorial-target="pattern-options"
      aria-hidden="true"
    ></div>

    <!-- Micro-Tutorial Interativo Just-in-Time (Bancada de Edição) -->
    <InteractiveTutorialModal
      v-if="activeTutorial"
      :tutorial="activeTutorial"
      @complete="handleTutorialComplete"
      @skip="handleTutorialSkip"
    />

    <!-- Tutorial Spotlight da Interface (exibido uma vez após a prancheta) -->
    <SpotlightTutorialOverlay
      v-if="showUiSpotlight"
      :steps="PATTERN_SPOTLIGHT_STEPS"
      speakerId="assistant"
      :speakerName="$t('story.characters.assistant')"
      :dialogLabel="$t('pattern.spotlight.dialog_label')"
      @complete="completeUiSpotlight"
    />

    <!-- Modals Compartilhados -->
    <PauseModal
      :isOpen="isPaused"
      :theme="currentTheme"
      :description="`${$t('pattern.level', { num: currentLevel })}: ${currentTypeName}`"
      :restartLabel="$t('pattern.restart_game')"
      :clockDay="storyMode ? story.currentDay : 0"
      :clockTime="storyMode ? story.formattedWorkdayTime : ''"
      :clockPeriod="story.workdayPeriod"
      @resume="resumeGame"
      @restart="resetGame"
      @quit="$emit('back')"
    />

    <VictoryModal
      :isOpen="hasWon"
      :theme="currentTheme"
      :stars="performance.stars.value"
      :maxStars="performance.maxStars.value"
      @next="nextLevel"
      @menu="$emit('back')"
    >
      <template #stats>
        <div>
          <p>{{ $t("pattern.stats_level", { num: currentLevel }) }}</p>
          <p>{{ $t("pattern.stats_type", { type: currentTypeName }) }}</p>
          <p>
            {{
              $t("global.modals.stats_mistakes", {
                count: performance.mistakes.value,
              })
            }}
          </p>
          <p v-if="!storyMode && challengeXpEarned > 0">
            <strong>
              {{
                $t("global.modals.stats_xp_earned", {
                  xp: challengeXpEarned,
                })
              }}
            </strong>
          </p>
          <p v-if="storyMode && performance.perfectBonusXp.value > 0">
            <strong>
              {{
                $t("global.modals.stats_perfect_bonus", {
                  xp: performance.perfectBonusXp.value,
                })
              }}
            </strong>
          </p>
        </div>
      </template>
    </VictoryModal>
  </main>
</template>

<style scoped>
.game-root.is-input-locked {
  pointer-events: none;
  user-select: none;
}

.spotlight-anchor {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: min(560px, 92vw);
  pointer-events: none;
  z-index: 1;
}

.spotlight-anchor.has-exact-bounds {
  transform: none;
}

.spotlight-anchor--reference {
  top: clamp(148px, 24vh, 210px);
  height: clamp(120px, 24vh, 190px);
}

.spotlight-anchor--options {
  bottom: clamp(24px, 5vh, 52px);
  height: clamp(120px, 22vh, 175px);
}

.pattern-bottom-microcopy {
  position: absolute;
  bottom: 17.5%;
  left: 50%;
  transform: translateX(-50%);
  width: 92%;
  max-width: 420px;
  display: flex;
  justify-content: center;
  pointer-events: none;
  z-index: 30;
}

.drag-microcopy-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.82);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  border: 1px dashed rgba(56, 189, 248, 0.45);
  color: #e2e8f0;
  font-family: var(--font-main);
  font-size: clamp(0.85rem, 2.6vw, 0.95rem);
  font-weight: 500;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}

.postit-modal-fade-enter-active,
.postit-modal-fade-leave-active {
  transition: opacity 0.22s ease;
}

.postit-modal-fade-enter-from,
.postit-modal-fade-leave-to {
  opacity: 0;
}

.microcopy-fade-enter-active,
.microcopy-fade-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.microcopy-fade-enter-from,
.microcopy-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 6px);
}
</style>
