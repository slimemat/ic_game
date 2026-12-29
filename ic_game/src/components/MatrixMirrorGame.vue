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
import MatrixMirrorScene from "../game/scenes/MatrixMirrorScene";
import { LEVELS, resolveLevelConfig } from "../game/data/MatrixMirrorLevels";
import { VISUAL_CONCEPT_CARDS } from "../game/data/tutorialsConfig";
import { useStoryStore } from "../stores/story";
import { useProgressionStore } from "../stores/progression";
import { useGameSessionStore } from "../stores/gameSession";
import { useCheatsStore } from "../stores/cheats";
import { getChallengeXpConfig } from "../game/data/challengesCatalog";
import { useStagePerformance } from "../composables/useStagePerformance";
import { useTutorialTrigger } from "../composables/useTutorialTrigger";
import { isStageLateShift } from "../game/logic/workdayClock";
import {
  DUSK_REGISTRY_ELAPSED_KEY,
  DUSK_REGISTRY_ENABLED_KEY,
} from "../game/utils/duskSky";
import AudioManager from "../game/managers/AudioManager";
import GameHud from "./ui/GameHud.vue";
import PauseModal from "./ui/PauseModal.vue";
import VictoryModal from "./ui/VictoryModal.vue";
import WarningCard from "./ui/WarningCard.vue";
import InteractiveTutorialModal from "./tutorials/InteractiveTutorialModal.vue";
import RardiHintPostIt from "./tutorials/RardiHintPostIt.vue";

const props = defineProps({
  storyMode: { type: Boolean, default: false },
  difficulty: { type: String, default: "normal" },
});

const emit = defineEmits(["back"]);

const { t } = useI18n();
const story = useStoryStore();
const progression = useProgressionStore();
const session = useGameSessionStore();
const cheats = useCheatsStore();
const {
  isPaused: isStoryPaused,
  currentPatternCount,
  targetPatternCount,
} = storeToRefs(story);
const challengeXpEarned = ref(0);
const storyClockLabel = computed(() =>
  props.storyMode ? `${story.currentDay} · ${story.formattedWorkdayTime}` : "",
);

// --- VUE STATE ---
const gameRoot = ref(null);
const game = shallowRef(null);
const gameScene = shallowRef(null);

const hasWon = ref(false);
const localPaused = ref(false);
const showWarning = ref(false);
const warningMessage = ref("");
const warningType = ref("info");
const isHintOpen = ref(false);
const shouldPulseHint = ref(false);
const isOverlayDismissCooldown = ref(false);
let warningTimer = null;
let dismissCooldownTimer = null;
let dismissCooldownRaf = null;

const isPaused = computed(() =>
  props.storyMode ? isStoryPaused.value : localPaused.value,
);

const totalLevels = computed(() => {
  if (props.storyMode) return targetPatternCount.value;
  return 10;
});

const challengeBaseLevel = computed(() =>
  props.difficulty === "hard" ? 11 : 1,
);

function getStartLevel() {
  if (props.storyMode) {
    const startIndex = story.currentStage?.levelStartIndex || 1;
    const offset = Math.min(
      currentPatternCount.value,
      Math.max(0, targetPatternCount.value - 1),
    );
    return Math.min(startIndex + offset, LEVELS.length);
  }
  return challengeBaseLevel.value;
}

const currentLevel = ref(getStartLevel());
const markedBlocks = ref(0);
const targetBlocks = ref(0);

const performance = useStagePerformance({
  storyMode: () => props.storyMode,
  totalChallenges: () => totalLevels.value,
});

const {
  activeTutorial,
  completeActiveTutorial,
  skipActiveTutorial,
  replayTutorial,
} = useTutorialTrigger({
  gameId: "matrix-mirror",
  currentLevel,
});

const stageLevel = computed(() =>
  props.storyMode
    ? currentPatternCount.value + 1
    : ((currentLevel.value - challengeBaseLevel.value) % totalLevels.value) + 1,
);

const progressPercent = computed(() =>
  Math.min(100, Math.round((stageLevel.value / totalLevels.value) * 100)),
);

const currentLevelData = ref(resolveLevelConfig(currentLevel.value));

const currentPromptText = computed(() => {
  const key = currentLevelData.value?.i18nKey;
  return key
    ? t(`${key}.description`, currentLevelData.value?.promptParams || {})
    : "";
});

const currentLevelTitle = computed(() => {
  const key = currentLevelData.value?.i18nKey;
  return key ? t(`${key}.title`) : "";
});

const currentHintText = computed(() => {
  const key = currentLevelData.value?.hintKey;
  return key ? t(key, currentLevelData.value?.promptParams || {}) : "";
});

const currentVisualHint = computed(() => {
  const concept = currentLevelData.value?.visualHintConcept;
  return concept ? VISUAL_CONCEPT_CARDS[concept] || null : null;
});

const isGameInputLocked = computed(
  () =>
    Boolean(activeTutorial.value) ||
    isHintOpen.value ||
    isPaused.value ||
    hasWon.value ||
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

const handleTutorialComplete = () =>
  dismissOverlaySafely(completeActiveTutorial);
const handleTutorialSkip = () => dismissOverlaySafely(skipActiveTutorial);

function toggleHint() {
  isHintOpen.value = !isHintOpen.value;
  if (isHintOpen.value) {
    shouldPulseHint.value = false;
  }
  AudioManager.play("reply_sfx", { volume: 0.45 });
}

function closeHint() {
  dismissOverlaySafely(() => {
    isHintOpen.value = false;
  });
}

function handleReplayTutorial(tutorialId) {
  isHintOpen.value = false;
  replayTutorial(tutorialId || "matrix_basics");
}

const isStageDuskEnabled = computed(
  () =>
    props.storyMode &&
    isStageLateShift(story.currentStage, story.storyDecisions),
);

function syncRegistry() {
  game.value?.registry.set("level", currentLevel.value);
  game.value?.registry.set("levelData", currentLevelData.value);
  game.value?.registry.set("inputLocked", isGameInputLocked.value);
  game.value?.registry.set("storyMode", props.storyMode);
  game.value?.registry.set(DUSK_REGISTRY_ENABLED_KEY, isStageDuskEnabled.value);
}

watch(isStageDuskEnabled, syncRegistry);

watch(
  isGameInputLocked,
  (locked) => {
    game.value?.registry.set("inputLocked", locked);
    gameScene.value?.setInputLocked(locked);
  },
  { immediate: true },
);

watch(isPaused, (paused) => {
  if (paused) {
    gameScene.value?.scene.pause();
  } else {
    gameScene.value?.scene.resume();
  }
});

// --- PHASER INITIALIZATION ---
onMounted(() => {
  if (props.storyMode) {
    story.setPaused(false);
    currentLevel.value = getStartLevel();
  }

  const handleMatchUpdate = (marked, target) => {
    markedBlocks.value = marked;
    targetBlocks.value = target;
  };

  const handleWin = () => {
    let reachedGoal = false;
    if (props.storyMode) {
      reachedGoal = story.registerCorrectPattern();
    } else {
      const xpCfg = getChallengeXpConfig("matrix-mirror", props.difficulty);
      if (!session.challengeUnlockedByCheat && xpCfg.perLevel > 0) {
        progression.addXp(xpCfg.perLevel, "challenge_grind");
        challengeXpEarned.value += xpCfg.perLevel;
      }
      const endLevel = challengeBaseLevel.value + totalLevels.value - 1;
      reachedGoal = currentLevel.value >= endLevel;
      if (reachedGoal && !session.challengeUnlockedByCheat) {
        const bonus = xpCfg.completionBonus || 0;
        if (bonus > 0) {
          progression.addXp(bonus, "challenge_batch_bonus");
          challengeXpEarned.value += bonus;
        }
      }
    }

    if (reachedGoal) {
      hasWon.value = true;
    } else {
      currentLevel.value = props.storyMode
        ? getStartLevel()
        : currentLevel.value + 1;
      currentLevelData.value = resolveLevelConfig(currentLevel.value);
      isHintOpen.value = false;
      shouldPulseHint.value = false;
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

  const scene = new MatrixMirrorScene(
    handleMatchUpdate,
    handleWin,
    handleError,
  );
  gameScene.value = scene;

  game.value = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot.value,
    backgroundColor: "#87ceeb",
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
        gameInstance.registry.set("levelData", currentLevelData.value);
        gameInstance.registry.set("storyMode", props.storyMode);
        gameInstance.registry.set(
          DUSK_REGISTRY_ENABLED_KEY,
          isStageDuskEnabled.value,
        );
        gameInstance.registry.set(DUSK_REGISTRY_ELAPSED_KEY, 0);
      },
    },
    scene,
  });

  syncRegistry();
});

onBeforeUnmount(() => {
  clearTimeout(warningTimer);
  if (dismissCooldownRaf !== null) {
    cancelAnimationFrame(dismissCooldownRaf);
  }
  clearTimeout(dismissCooldownTimer);
  if (props.storyMode) {
    story.setPaused(false);
  }
  game.value?.destroy(true);
  game.value = null;
  gameScene.value = null;
});

// --- CONTROLS ---
const resetGame = () => {
  performance.resetPerformance();
  challengeXpEarned.value = 0;
  currentLevel.value = props.storyMode
    ? story.currentStage?.levelStartIndex || 1
    : challengeBaseLevel.value;
  currentLevelData.value = resolveLevelConfig(currentLevel.value);
  isHintOpen.value = false;
  shouldPulseHint.value = false;
  hasWon.value = false;
  game.value?.registry.set(DUSK_REGISTRY_ELAPSED_KEY, 0);
  syncRegistry();
  gameScene.value?.resetLevel({ animateIn: true });
  resumeGame();
};

const nextLevel = () => {
  hasWon.value = false;

  if (props.storyMode && story.isGoalReached) {
    story.completeTask();
    return;
  }

  emit("back");
};

const clearMatrix = () => {
  if (isGameInputLocked.value) return;
  gameScene.value?.clearPlayer();
};

const confirmMatrix = () => {
  if (isGameInputLocked.value) return;
  gameScene.value?.checkAnswer({ alwaysRight: cheats.alwaysRight });
};

const pauseGame = () => {
  if (props.storyMode) {
    story.setPaused(true);
  } else {
    localPaused.value = true;
  }
};

const resumeGame = () => {
  if (props.storyMode) {
    story.setPaused(false);
  } else {
    localPaused.value = false;
  }
};

const triggerWarning = (msg, type = "info") => {
  warningMessage.value = msg;
  warningType.value = type;
  showWarning.value = true;
  clearTimeout(warningTimer);
  warningTimer = setTimeout(() => (showWarning.value = false), 3000);
};
</script>

<template>
  <main class="game-screen">
    <WarningCard
      :isVisible="showWarning"
      :message="warningMessage"
      :type="warningType"
    />

    <!-- HUD Superior Unificada -->
    <GameHud
      :stageLevel="stageLevel"
      :totalLevels="totalLevels"
      :levelLabel="$t('pattern.level', { num: stageLevel })"
      :progressPercent="progressPercent"
      :promptText="currentPromptText"
      :promptKey="currentLevel"
      :hasHint="Boolean(currentHintText)"
      :isHintOpen="isHintOpen"
      :shouldPulseHint="shouldPulseHint"
      :hintAriaLabel="$t('pattern.hint_button_aria')"
      :hintButtonLabel="$t('pattern.hint_button_label')"
      :clockText="storyClockLabel"
      :clockPeriod="story.workdayPeriod"
      @toggle-hint="toggleHint"
      @pause="pauseGame"
    >
      <template #prompt-extra>
        <div class="matrix-sync-pill">
          {{
            $t("matrix.sync", {
              marked: markedBlocks,
              target: targetBlocks,
            })
          }}
        </div>
      </template>
    </GameHud>

    <!-- Phaser Visualizer -->
    <div
      ref="gameRoot"
      class="game-root"
      :class="{ 'is-input-locked': isGameInputLocked }"
      :inert="isGameInputLocked || undefined"
      aria-label="Matrix Mirror Game Visuals"
    ></div>

    <!-- Barra de Ações Inferior (Botões Táteis Padrão) -->
    <footer class="matrix-bottom-actions">
      <button
        type="button"
        class="btn-tactile btn-tactile--ghost-dark btn-tactile--lg matrix-btn-clear"
        :disabled="isGameInputLocked"
        @click="clearMatrix"
      >
        {{ $t("matrix.clear_matrix") }}
      </button>
      <button
        type="button"
        class="btn-tactile btn-tactile--primary btn-tactile--gloss btn-tactile--lg matrix-btn-confirm"
        :disabled="isGameInputLocked"
        @click="confirmMatrix"
      >
        {{ $t("global.buttons.confirm") }}
      </button>
    </footer>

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

    <!-- Micro-Tutorial Interativo de 2 Etapas -->
    <InteractiveTutorialModal
      v-if="activeTutorial"
      :tutorial="activeTutorial"
      @complete="handleTutorialComplete"
      @skip="handleTutorialSkip"
    />

    <!-- Modals Compartilhados -->
    <PauseModal
      :isOpen="isPaused"
      :description="
        $t('matrix.level_title', {
          num: stageLevel,
          title: currentLevelTitle,
        })
      "
      :restartLabel="$t('pattern.restart_game')"
      @resume="resumeGame"
      @restart="resetGame"
      @quit="$emit('back')"
    />

    <VictoryModal
      :isOpen="hasWon"
      :stars="performance.stars.value"
      :maxStars="performance.maxStars.value"
      @next="nextLevel"
      @menu="$emit('back')"
    >
      <template #stats>
        <div>
          <p>{{ $t("matrix.stats_level", { num: stageLevel }) }}</p>
          <p>{{ $t("matrix.stats_blocks", { total: targetBlocks }) }}</p>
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

.matrix-sync-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--hud-surface-bg, rgba(30, 41, 59, 0.72));
  border: 1px solid var(--hud-border, rgba(148, 163, 184, 0.28));
  font-family: var(--font-main);
  font-size: clamp(0.78rem, 2.5vw, 0.88rem);
  font-weight: 700;
  color: var(--hud-text-muted, #cbd5e1);
}

.matrix-bottom-actions {
  position: absolute;
  bottom: max(14px, env(safe-area-inset-bottom, 14px));
  left: 50%;
  transform: translateX(-50%);
  width: min(92vw, 440px);
  display: flex;
  gap: 10px;
  z-index: 35;
}

.matrix-btn-clear {
  flex: 0.36;
}

.matrix-btn-confirm {
  flex: 0.64;
}

.postit-modal-fade-enter-active,
.postit-modal-fade-leave-active {
  transition: opacity 0.22s ease;
}

.postit-modal-fade-enter-from,
.postit-modal-fade-leave-to {
  opacity: 0;
}
</style>
