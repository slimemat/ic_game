<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import Phaser from "phaser";
import CharadeGameScene from "../game/scenes/CharadeScene";
import { CHARADE_LEVELS } from "../game/data/CharadeLevels";
import {
  CHARADE_TUTORIAL_ID,
  CHARADE_TUTORIAL_STEPS,
} from "../game/data/charadeTutorialSteps";
import {
  createEmptyGrid,
  evaluateAllClues,
  findAllValidSolutions,
  findOptionColumn,
  findRowDuplicates,
  validateLevelSolution,
} from "../game/logic/charadeRules";
import { useProgressionStore } from "../stores/progression";
import { useGameSessionStore } from "../stores/gameSession";
import { useStoryStore } from "../stores/story";
import { useCheatsStore } from "../stores/cheats";
import { getChallengeXpConfig } from "../game/data/challengesCatalog";
import { useStagePerformance } from "../composables/useStagePerformance";
import AudioManager from "../game/managers/AudioManager";
import StoryMode from "./StoryMode.vue";
import GameHud from "./ui/GameHud.vue";
import PauseModal from "./ui/PauseModal.vue";
import VictoryModal from "./ui/VictoryModal.vue";
import WarningCard from "./ui/WarningCard.vue";
import CharadePixelIcon from "./ui/CharadePixelIcon.vue";
import RardiHintPostIt from "./tutorials/RardiHintPostIt.vue";
import SpotlightTutorialOverlay from "./tutorials/SpotlightTutorialOverlay.vue";

const props = defineProps({
  difficulty: { type: String, default: "normal" },
});
const emit = defineEmits(["back"]);
const { t } = useI18n();
const progression = useProgressionStore();
const session = useGameSessionStore();
const story = useStoryStore();
const cheats = useCheatsStore();
const lastAwardedXp = ref(0);
const activeCutsceneId = ref(null);

// --- PHASER BACKDROP ---
const gameRoot = ref(null);
const game = shallowRef(null);
const gameScene = shallowRef(null);

// --- GAME STATE ---
const currentLevelIndex = ref(0);
const hasWon = ref(false);
const isPaused = ref(false);
const isHintOpen = ref(false);
const showRevealConfirm = ref(false);
const showTutorial = ref(false);
const usedAnswerHint = ref(false);
const shouldPulseHint = ref(false);
const checkedClueIds = ref(new Set());
const movedFromCellKey = ref("");
const movedToCellKey = ref("");
let moveAnimTimer = null;
const showWarning = ref(false);
const warningMessage = ref("");
const warningType = ref("info");
let warningTimer = null;

const totalLevels = CHARADE_LEVELS.length;
const stageLevel = computed(() => currentLevelIndex.value + 1);
const currentLevel = computed(() => CHARADE_LEVELS[currentLevelIndex.value]);

const progressPercent = computed(() =>
  Math.min(100, Math.round((stageLevel.value / totalLevels) * 100)),
);

const grid = ref(
  createEmptyGrid(
    currentLevel.value.categories,
    currentLevel.value.columns.length,
  ),
);

/** Célula atualmente aberta no seletor mobile: { categoryId, colIndex } | null */
const activePicker = ref(null);

const performance = useStagePerformance({
  storyMode: false,
  totalChallenges: () => totalLevels,
});

// --- COMPUTED DERIVED STATE ---
const cluesEvaluation = computed(() =>
  evaluateAllClues(currentLevel.value, grid.value),
);

const rowDuplicates = computed(() =>
  findRowDuplicates(grid.value, currentLevel.value.categories),
);

const duplicateCellSet = computed(() => {
  const set = new Set();
  for (const dup of rowDuplicates.value) {
    for (const colIdx of dup.colIndices) {
      set.add(`${dup.categoryId}:${colIdx}`);
    }
  }
  return set;
});

const pickerCategory = computed(() => {
  if (!activePicker.value) return null;
  return (
    currentLevel.value.categories.find(
      (cat) => cat.id === activePicker.value.categoryId,
    ) || null
  );
});

const pickerColumn = computed(() => {
  if (!activePicker.value) return null;
  return currentLevel.value.columns[activePicker.value.colIndex] || null;
});

const totalCellsCount = computed(
  () =>
    currentLevel.value.categories.length * currentLevel.value.columns.length,
);

const filledCellsCount = computed(() => {
  let count = 0;
  for (const cat of currentLevel.value.categories) {
    const row = grid.value[cat.id] || [];
    for (let i = 0; i < currentLevel.value.columns.length; i++) {
      if (row[i]) count += 1;
    }
  }
  return count;
});

const isGridComplete = computed(
  () => filledCellsCount.value === totalCellsCount.value,
);

const isInputLocked = computed(
  () =>
    isHintOpen.value ||
    showRevealConfirm.value ||
    isPaused.value ||
    hasWon.value ||
    showTutorial.value ||
    Boolean(activeCutsceneId.value),
);

// --- HELPERS ---
const VISUAL_OPTION_ICONS = new Set([
  "coffee",
  "tea",
  "water",
  "juice",
  "morning",
  "afternoon",
  "night",
  "blue",
  "green",
  "amber",
  "red",
  "yellow",
]);

const COLOR_OPTION_IDS = new Set(["blue", "green", "amber", "red", "yellow"]);

function hasOptionIcon(optionId) {
  return VISUAL_OPTION_ICONS.has(optionId);
}

function getShortCategoryLabel(cat) {
  return t(
    cat.labelKey.replace("charade.categories.", "charade.categories_short."),
  );
}

function getShortEntityLabel(col) {
  return t(
    col.labelKey.replace("charade.entities.", "charade.entities_short."),
  );
}

function getOptionLabel(categoryId, optionId) {
  if (!optionId) return "";
  const cat = currentLevel.value.categories.find((c) => c.id === categoryId);
  const opt = cat?.options.find((o) => o.id === optionId);
  return opt ? t(opt.labelKey) : optionId;
}

function isCellDuplicate(categoryId, colIndex) {
  return duplicateCellSet.value.has(`${categoryId}:${colIndex}`);
}

function getOptionUsedInColumn(categoryId, optionId) {
  return findOptionColumn(grid.value, categoryId, optionId);
}

function resetGridForCurrentLevel() {
  activePicker.value = null;
  checkedClueIds.value = new Set();
  clearTimeout(moveAnimTimer);
  movedFromCellKey.value = "";
  movedToCellKey.value = "";
  grid.value = createEmptyGrid(
    currentLevel.value.categories,
    currentLevel.value.columns.length,
  );
  const isNight = Boolean(currentLevel.value.nightTheme);
  game.value?.registry.set("nightTheme", isNight);
  gameScene.value?.setNightTheme(isNight);
}

function toggleClueChecked(clueId) {
  if (isInputLocked.value) return;
  const next = new Set(checkedClueIds.value);
  if (next.has(clueId)) {
    next.delete(clueId);
  } else {
    next.add(clueId);
  }
  checkedClueIds.value = next;
  AudioManager.play("connect", { volume: 0.35 });
}

// --- CELL & PICKER INTERACTIONS ---
function openCellPicker(categoryId, colIndex) {
  if (isInputLocked.value) return;
  AudioManager.play("connect", { volume: 0.45 });
  activePicker.value = { categoryId, colIndex };
}

function closeCellPicker() {
  activePicker.value = null;
}

function selectOptionForActiveCell(optionId) {
  if (!activePicker.value || isInputLocked.value) return;
  const { categoryId, colIndex } = activePicker.value;
  const prevCol = findOptionColumn(grid.value, categoryId, optionId);

  if (prevCol !== -1 && prevCol !== colIndex) {
    grid.value[categoryId][prevCol] = null;
    clearTimeout(moveAnimTimer);
    movedFromCellKey.value = `${categoryId}:${prevCol}`;
    movedToCellKey.value = `${categoryId}:${colIndex}`;
    moveAnimTimer = setTimeout(() => {
      movedFromCellKey.value = "";
      movedToCellKey.value = "";
    }, 680);
  }

  grid.value[categoryId][colIndex] = optionId;
  AudioManager.play("connect", { volume: 0.6 });
  activePicker.value = null;
}

function clearActiveCell() {
  if (!activePicker.value || isInputLocked.value) return;
  const { categoryId, colIndex } = activePicker.value;
  grid.value[categoryId][colIndex] = null;
  AudioManager.play("connect", { volume: 0.4 });
  activePicker.value = null;
}

function clearAllCells() {
  if (isInputLocked.value) return;
  AudioManager.play("connect", { volume: 0.45 });
  resetGridForCurrentLevel();
}

// --- VALIDATION & PROGRESSION ---
function confirmSolution() {
  if (isInputLocked.value) return;

  if (!cheats.alwaysRight) {
    const result = validateLevelSolution(currentLevel.value, grid.value);

    if (!result.isComplete) {
      AudioManager.play("error");
      triggerWarning(t("charade.err_incomplete"), "error");
      return;
    }

    if (result.hasDuplicates) {
      AudioManager.play("error");
      performance.recordMistake();
      shouldPulseHint.value = true;
      triggerWarning(t("charade.err_duplicates"), "error");
      return;
    }

    if (cluesEvaluation.value.invalidCount > 0) {
      AudioManager.play("error");
      performance.recordMistake();
      shouldPulseHint.value = true;
      triggerWarning(t("charade.err_clue_conflict"), "error");
      return;
    }

    if (!result.isCorrect) {
      AudioManager.play("error");
      performance.recordMistake();
      shouldPulseHint.value = true;
      triggerWarning(t("charade.err_incorrect"), "error");
      return;
    }
  }

  AudioManager.play("win");
  lastAwardedXp.value = 0;
  if (!usedAnswerHint.value && !session.challengeUnlockedByCheat) {
    const xpCfg = getChallengeXpConfig("charade-game", props.difficulty);
    const isLast = currentLevelIndex.value >= totalLevels - 1;
    const gain =
      (xpCfg.perLevel || 0) + (isLast ? xpCfg.completionBonus || 0 : 0);
    if (gain > 0) {
      progression.addXp(gain, "challenge_grind");
      lastAwardedXp.value = gain;
    }
  }
  hasWon.value = true;
}

function nextLevel() {
  hasWon.value = false;
  isHintOpen.value = false;
  usedAnswerHint.value = false;
  shouldPulseHint.value = false;

  if (currentLevelIndex.value < totalLevels - 1) {
    currentLevelIndex.value += 1;
    performance.resetPerformance();
    resetGridForCurrentLevel();
  } else if (!story.hasSeenFeatureIntro("post-charade-game")) {
    activeCutsceneId.value = "post-charade-game";
  } else {
    emit("back");
  }
}

function onCutsceneFinished() {
  const finishedId = activeCutsceneId.value;
  activeCutsceneId.value = null;
  if (finishedId === "pre-charade-game") {
    story.markFeatureIntroSeen("pre-charade-game");
    if (!progression.isTutorialCompleted(CHARADE_TUTORIAL_ID)) {
      showTutorial.value = true;
    }
    return;
  }
  if (finishedId === "post-charade-game") {
    story.markFeatureIntroSeen("post-charade-game");
    emit("back");
  }
}

function restartGame() {
  hasWon.value = false;
  isPaused.value = false;
  isHintOpen.value = false;
  usedAnswerHint.value = false;
  shouldPulseHint.value = false;
  performance.resetPerformance();
  resetGridForCurrentLevel();
}

function pauseGame() {
  activePicker.value = null;
  isPaused.value = true;
}

function resumeGame() {
  isPaused.value = false;
}

function toggleHint() {
  activePicker.value = null;
  isHintOpen.value = !isHintOpen.value;
  if (isHintOpen.value) {
    shouldPulseHint.value = false;
  }
  AudioManager.play("reply_sfx", { volume: 0.45 });
}

function closeHint() {
  isHintOpen.value = false;
}

function requestRevealOneCell() {
  if (usedAnswerHint.value) {
    revealOneCell();
    return;
  }
  isHintOpen.value = false;
  showRevealConfirm.value = true;
}

function cancelRevealOneCell() {
  showRevealConfirm.value = false;
}

function confirmRevealOneCell() {
  showRevealConfirm.value = false;
  revealOneCell();
}

function completeTutorial() {
  showTutorial.value = false;
  progression.markTutorialCompleted(CHARADE_TUTORIAL_ID);
}

function replayTutorial() {
  isHintOpen.value = false;
  activePicker.value = null;
  showTutorial.value = true;
}

function revealOneCell() {
  const solutions = findAllValidSolutions(currentLevel.value);
  if (!solutions.length) return;
  const solution = solutions[0];

  let emptyMismatch = null;
  let wrongMismatch = null;

  for (const cat of currentLevel.value.categories) {
    const row = grid.value[cat.id] || [];
    for (let colIdx = 0; colIdx < currentLevel.value.columns.length; colIdx++) {
      const expected = solution[cat.id]?.[colIdx];
      const current = row[colIdx];
      if (current === expected) continue;
      if (!current && !emptyMismatch) {
        emptyMismatch = { catId: cat.id, colIdx, value: expected };
      } else if (current && !wrongMismatch) {
        wrongMismatch = { catId: cat.id, colIdx, value: expected };
      }
    }
  }

  const target = emptyMismatch || wrongMismatch;
  if (!target) {
    isHintOpen.value = false;
    triggerWarning(t("charade.hint_already_complete"), "info");
    return;
  }

  grid.value[target.catId][target.colIdx] = target.value;
  usedAnswerHint.value = true;
  isHintOpen.value = false;
  AudioManager.play("connect", { volume: 0.6 });
  triggerWarning(t("charade.hint_revealed_msg"), "info");
}

function triggerWarning(msg, type = "info") {
  warningMessage.value = msg;
  warningType.value = type;
  showWarning.value = true;
  clearTimeout(warningTimer);
  warningTimer = setTimeout(() => {
    showWarning.value = false;
  }, 3200);
}

function handleGlobalKeydown(event) {
  if (event.key === "Escape" && activePicker.value) {
    closeCellPicker();
  }
}

function syncScenePauseState(sceneInstance = gameScene.value) {
  const scenePlugin = sceneInstance?.scene;
  const sys = sceneInstance?.sys;
  if (!scenePlugin || !sys?.settings) return;

  const shouldPause = isPaused.value || Boolean(activeCutsceneId.value);
  if (shouldPause && sys.isActive?.()) {
    scenePlugin.pause();
  } else if (!shouldPause && sys.isPaused?.()) {
    scenePlugin.resume();
  }
}

watch([isPaused, activeCutsceneId], () => {
  syncScenePauseState();
});

// --- LIFECYCLE ---
onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown);

  if (!story.hasSeenFeatureIntro("pre-charade-game")) {
    activeCutsceneId.value = "pre-charade-game";
  } else if (!progression.isTutorialCompleted(CHARADE_TUTORIAL_ID)) {
    showTutorial.value = true;
  }

  const scene = new CharadeGameScene((sceneInstance) => {
    sceneInstance.setNightTheme(Boolean(currentLevel.value.nightTheme));
    syncScenePauseState(sceneInstance);
  });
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
        gameInstance.registry.set(
          "nightTheme",
          Boolean(currentLevel.value.nightTheme),
        );
      },
    },
    scene,
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleGlobalKeydown);
  clearTimeout(warningTimer);
  clearTimeout(moveAnimTimer);
  game.value?.destroy(true);
  game.value = null;
  gameScene.value = null;
});
</script>

<template>
  <main class="game-screen charade-screen">
    <WarningCard
      :isVisible="showWarning"
      :message="warningMessage"
      :type="warningType"
    />

    <!-- Fundo Pixel Art Phaser -->
    <div
      ref="gameRoot"
      class="game-root charade-backdrop"
      aria-hidden="true"
    ></div>

    <!-- HUD Superior Unificada -->
    <GameHud
      :stageLevel="stageLevel"
      :totalLevels="totalLevels"
      :levelLabel="$t('charade.level_label', { num: stageLevel })"
      :progressPercent="progressPercent"
      :promptText="$t(currentLevel.promptKey)"
      :promptKey="currentLevel.id"
      :hasHint="Boolean(currentLevel.hintKey)"
      :isHintOpen="isHintOpen"
      :shouldPulseHint="shouldPulseHint"
      :hintAriaLabel="$t('charade.hint_button_aria')"
      :hintButtonLabel="$t('charade.hint_button_label')"
      @toggle-hint="toggleHint"
      @pause="pauseGame"
    />

    <!-- Área Central Responsiva: Grade Estilo Einstein + Pistas Reativas -->
    <section
      class="charade-workspace"
      :class="{ 'is-input-locked': isInputLocked }"
      :inert="isInputLocked || undefined"
    >
      <!-- Cartão da Grade Lógica -->
      <div
        class="charade-card charade-table-card os-window-chrome"
        data-tutorial="charade-grid"
      >
        <div class="os-window-bar">
          <div class="os-window-dots" aria-hidden="true">
            <span class="os-dot os-dot--red"></span>
            <span class="os-dot os-dot--yellow"></span>
            <span class="os-dot os-dot--green"></span>
          </div>
          <span class="os-window-bar-title">
            {{ $t(currentLevel.titleKey) }}
          </span>
          <span
            class="grid-progress-pill"
            :class="{ 'is-complete': isGridComplete }"
          >
            {{
              $t("charade.grid_progress", {
                filled: filledCellsCount,
                total: totalCellsCount,
              })
            }}
          </span>
        </div>

        <div class="charade-table-scroll">
          <table
            class="einstein-table"
            role="grid"
            :aria-label="$t('charade.grid_aria')"
          >
            <thead>
              <tr>
                <th scope="col" class="einstein-corner-cell"></th>
                <th
                  v-for="col in currentLevel.columns"
                  :key="col.id"
                  scope="col"
                  class="einstein-col-header"
                  :title="$t(col.labelKey)"
                >
                  {{ getShortEntityLabel(col) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cat in currentLevel.categories" :key="cat.id">
                <th
                  scope="row"
                  class="einstein-row-header"
                  :title="$t(cat.labelKey)"
                  :aria-label="$t(cat.labelKey)"
                >
                  <div class="row-header-content">
                    <CharadePixelIcon :name="cat.id" :size="15" />
                    <span class="row-header-label">{{
                      getShortCategoryLabel(cat)
                    }}</span>
                  </div>
                </th>
                <td
                  v-for="(col, colIdx) in currentLevel.columns"
                  :key="`${cat.id}-${col.id}`"
                  class="einstein-cell"
                >
                  <button
                    type="button"
                    class="einstein-cell-btn"
                    :class="{
                      'is-filled': Boolean(grid[cat.id]?.[colIdx]),
                      'is-duplicate': isCellDuplicate(cat.id, colIdx),
                      'is-selected':
                        activePicker?.categoryId === cat.id &&
                        activePicker?.colIndex === colIdx,
                      'is-moved-from':
                        movedFromCellKey === `${cat.id}:${colIdx}`,
                      'is-moved-to': movedToCellKey === `${cat.id}:${colIdx}`,
                    }"
                    :aria-label="
                      $t('charade.cell_aria', {
                        category: $t(cat.labelKey),
                        column: $t(col.labelKey),
                        value: grid[cat.id]?.[colIdx]
                          ? getOptionLabel(cat.id, grid[cat.id][colIdx])
                          : $t('charade.cell_empty'),
                      })
                    "
                    @click="openCellPicker(cat.id, colIdx)"
                  >
                    <template v-if="grid[cat.id]?.[colIdx]">
                      <CharadePixelIcon
                        v-if="COLOR_OPTION_IDS.has(grid[cat.id][colIdx])"
                        :name="grid[cat.id][colIdx]"
                        :size="12"
                      />
                      <span class="cell-value-text">
                        {{ getOptionLabel(cat.id, grid[cat.id][colIdx]) }}
                      </span>
                    </template>
                    <span v-else class="cell-empty-plus" aria-hidden="true"
                      >+</span
                    >
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Painel de Pistas Interativas (Toque para riscar) -->
      <div class="charade-card clues-card" data-tutorial="charade-clues">
        <div class="clues-header">
          <h2 class="clues-title">{{ $t("charade.clues_title") }}</h2>
          <span class="clues-hint-pill">{{ $t("charade.clues_hint") }}</span>
        </div>

        <ul class="clues-list">
          <li
            v-for="clue in currentLevel.clues"
            :key="clue.id"
            class="clue-list-entry"
          >
            <button
              type="button"
              class="clue-item"
              :class="{ 'is-checked': checkedClueIds.has(clue.id) }"
              :aria-pressed="checkedClueIds.has(clue.id)"
              :aria-label="
                $t('charade.clue_toggle_aria', { text: $t(clue.textKey) })
              "
              @click="toggleClueChecked(clue.id)"
            >
              <span class="clue-status-badge" aria-hidden="true">
                <svg
                  v-if="checkedClueIds.has(clue.id)"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M3.5 8.5l3 3 6-6.5"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <svg v-else viewBox="0 0 16 16" fill="none">
                  <rect
                    x="3"
                    y="3"
                    width="10"
                    height="10"
                    rx="2"
                    stroke="currentColor"
                    stroke-width="1.8"
                  />
                </svg>
              </span>

              <span class="clue-text">{{ $t(clue.textKey) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <!-- Barra de Ações Inferior -->
    <footer class="charade-bottom-actions">
      <button
        type="button"
        class="btn-tactile btn-tactile--ghost-dark btn-tactile--lg charade-btn-clear"
        :disabled="isInputLocked"
        @click="clearAllCells"
      >
        {{ $t("charade.clear_grid") }}
      </button>
      <button
        type="button"
        class="btn-tactile btn-tactile--primary btn-tactile--gloss btn-tactile--lg charade-btn-confirm"
        :class="{ 'is-incomplete': !isGridComplete }"
        data-tutorial="charade-confirm"
        :disabled="isInputLocked"
        @click="confirmSolution"
      >
        {{ $t("global.buttons.confirm") }}
      </button>
    </footer>

    <!-- Seletor Tátil Mobile-First -->
    <transition name="picker-fade">
      <div
        v-if="activePicker && pickerCategory && pickerColumn"
        class="picker-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="
          $t('charade.picker_title', {
            column: $t(pickerColumn.labelKey),
            category: $t(pickerCategory.labelKey),
          })
        "
        @click.self="closeCellPicker"
      >
        <div class="picker-sheet os-window-chrome">
          <div class="os-window-bar">
            <div class="os-window-dots" aria-hidden="true">
              <button
                type="button"
                class="os-dot os-dot--red"
                :aria-label="$t('charade.picker_close')"
                @click="closeCellPicker"
              ></button>
              <span class="os-dot os-dot--yellow"></span>
              <span class="os-dot os-dot--green"></span>
            </div>
            <span class="os-window-bar-title picker-bar-title">
              <CharadePixelIcon :name="pickerCategory.id" :size="14" />
              <span>
                {{
                  $t("charade.picker_title", {
                    column: $t(pickerColumn.labelKey),
                    category: $t(pickerCategory.labelKey),
                  })
                }}
              </span>
            </span>
          </div>

          <div class="picker-body">
            <div class="picker-options-grid">
              <button
                v-for="opt in pickerCategory.options"
                :key="opt.id"
                type="button"
                class="picker-option-btn"
                :class="{
                  'is-current':
                    grid[pickerCategory.id]?.[activePicker.colIndex] === opt.id,
                  'is-used-elsewhere':
                    getOptionUsedInColumn(pickerCategory.id, opt.id) !== -1 &&
                    getOptionUsedInColumn(pickerCategory.id, opt.id) !==
                      activePicker.colIndex,
                }"
                @click="selectOptionForActiveCell(opt.id)"
              >
                <CharadePixelIcon
                  v-if="hasOptionIcon(opt.id)"
                  :name="opt.id"
                  :size="18"
                />
                <span class="picker-option-label">{{ $t(opt.labelKey) }}</span>
                <span
                  v-if="
                    getOptionUsedInColumn(pickerCategory.id, opt.id) !== -1 &&
                    getOptionUsedInColumn(pickerCategory.id, opt.id) !==
                      activePicker.colIndex
                  "
                  class="picker-used-tag"
                >
                  {{
                    $t("charade.picker_in_use", {
                      column: $t(
                        currentLevel.columns[
                          getOptionUsedInColumn(pickerCategory.id, opt.id)
                        ].labelKey,
                      ),
                    })
                  }}
                </span>
              </button>
            </div>

            <div class="picker-footer-actions">
              <button
                v-if="grid[pickerCategory.id]?.[activePicker.colIndex]"
                type="button"
                class="btn-tactile btn-tactile--danger-soft btn-tactile--sm"
                @click="clearActiveCell"
              >
                {{ $t("charade.picker_clear") }}
              </button>
              <button
                type="button"
                class="btn-tactile btn-tactile--secondary btn-tactile--sm"
                @click="closeCellPicker"
              >
                {{ $t("charade.picker_close") }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Post-it de Dica do Rardi (rabisco puro + abas externas) -->
    <transition name="picker-fade">
      <RardiHintPostIt
        v-if="isHintOpen && currentLevel.hintKey"
        :hintText="$t(currentLevel.hintKey)"
        :replayTutorialId="CHARADE_TUTORIAL_ID"
        :secondaryTabLabel="$t('charade.hint_tab_reveal')"
        :secondaryTabAriaLabel="$t('charade.hint_tab_reveal_aria')"
        @close="closeHint"
        @replay-tutorial="replayTutorial"
        @secondary-tab="requestRevealOneCell"
      />
    </transition>

    <!-- Confirmação antes de zerar XP ao revelar 1 célula -->
    <transition name="picker-fade">
      <div
        v-if="showRevealConfirm"
        class="reveal-confirm-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('charade.hint_confirm_title')"
        @click.self="cancelRevealOneCell"
      >
        <div class="reveal-confirm-card os-window-chrome">
          <div class="os-window-bar">
            <div class="os-window-dots" aria-hidden="true">
              <button
                type="button"
                class="os-dot os-dot--red"
                :aria-label="$t('charade.hint_cancel_btn')"
                @click="cancelRevealOneCell"
              ></button>
              <span class="os-dot os-dot--yellow"></span>
              <span class="os-dot os-dot--green"></span>
            </div>
            <span class="os-window-bar-title">
              {{ $t("charade.hint_confirm_title") }}
            </span>
          </div>
          <div class="reveal-confirm-body">
            <p class="reveal-confirm-warning">
              {{ $t("charade.hint_xp_warning") }}
            </p>
            <div class="reveal-confirm-actions">
              <button
                type="button"
                class="btn-tactile btn-tactile--secondary btn-tactile--sm"
                @click="cancelRevealOneCell"
              >
                {{ $t("charade.hint_cancel_btn") }}
              </button>
              <button
                type="button"
                class="btn-tactile btn-tactile--danger-soft btn-tactile--sm"
                @click="confirmRevealOneCell"
              >
                {{ $t("charade.hint_reveal_btn") }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Tutorial Spotlight com Tipster Bot -->
    <transition name="picker-fade">
      <SpotlightTutorialOverlay
        v-if="showTutorial"
        :steps="CHARADE_TUTORIAL_STEPS"
        :speakerName="$t('charade.tutorial.bot_name')"
        :dialogLabel="$t('charade.tutorial.dialog_label')"
        @complete="completeTutorial"
      />
    </transition>

    <!-- Modal de Pausa -->
    <PauseModal
      :isOpen="isPaused"
      :description="
        $t('charade.level_title', {
          num: stageLevel,
          title: $t(currentLevel.titleKey),
        })
      "
      :restartLabel="$t('charade.restart_game')"
      @resume="resumeGame"
      @restart="restartGame"
      @quit="$emit('back')"
    />

    <!-- Modal de Vitória -->
    <VictoryModal
      :isOpen="hasWon"
      :stars="performance.stars.value"
      :maxStars="performance.maxStars.value"
      @next="nextLevel"
      @menu="$emit('back')"
    >
      <template #stats>
        <div>
          <p>{{ $t("charade.stats_level", { num: stageLevel }) }}</p>
          <p>
            {{
              $t("charade.stats_clues", {
                valid: cluesEvaluation.validCount,
                total: cluesEvaluation.totalCount,
              })
            }}
          </p>
          <p>
            {{
              $t("global.modals.stats_mistakes", {
                count: performance.mistakes.value,
              })
            }}
          </p>
          <p v-if="usedAnswerHint" class="victory-no-xp">
            {{ $t("charade.stats_no_xp_hint") }}
          </p>
          <p v-else-if="lastAwardedXp > 0">
            <strong>
              {{ $t("global.modals.stats_xp_earned", { xp: lastAwardedXp }) }}
            </strong>
          </p>
        </div>
      </template>
    </VictoryModal>

    <Transition name="picker-fade">
      <div v-if="activeCutsceneId" class="charade-cutscene-overlay">
        <StoryMode
          :key="activeCutsceneId"
          :scene-id="activeCutsceneId"
          @finished="onCutsceneFinished"
          @quit="$emit('back')"
        />
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.charade-screen {
  position: relative;
  overflow: hidden;
}

.charade-cutscene-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
}

.charade-backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.charade-workspace {
  position: relative;
  z-index: 15;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 620px;
  margin: 0 auto;
  padding: clamp(124px, 18vh, 162px) 8px
    calc(76px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  overflow: hidden;
  touch-action: none;
}

.charade-workspace.is-input-locked {
  pointer-events: none;
  user-select: none;
}

.charade-card {
  width: 100%;
  max-width: 520px;
  flex-shrink: 0;
}

.charade-table-card {
  margin-bottom: 0;
}

.charade-table-scroll {
  width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x;
  scrollbar-width: none;
  background: var(--os-window-body-bg, #f8fafc);
}

.charade-table-scroll::-webkit-scrollbar {
  display: none;
}

.einstein-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  font-family: var(--font-main);
  font-size: 0.7rem;
}

.einstein-corner-cell,
.einstein-row-header {
  position: sticky;
  left: 0;
  z-index: 2;
  width: 58px;
  background: var(--os-window-bg, #f1f5f9);
  color: var(--os-text-primary, #0f172a);
  border-right: 2px solid var(--os-window-border, #cbd5e1);
  border-bottom: 1px solid var(--os-window-border, #cbd5e1);
  padding: 4px 3px;
  text-align: center;
  font-weight: 700;
}

.row-header-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.row-header-label {
  font-size: 0.58rem;
  line-height: 1.05;
  white-space: nowrap;
}

.einstein-col-header {
  background: var(--os-window-bg, #e2e8f0);
  color: var(--os-text-primary, #0f172a);
  border-bottom: 2px solid var(--os-window-border, #cbd5e1);
  border-right: 1px solid var(--os-window-border, #cbd5e1);
  padding: 5px 2px;
  text-align: center;
  font-weight: 700;
  font-size: 0.7rem;
  min-width: 0;
  white-space: nowrap;
}

.einstein-col-header:last-child,
.einstein-cell:last-child {
  border-right: none;
}

.einstein-cell {
  padding: 2px;
  border-right: 1px solid var(--os-window-border, #cbd5e1);
  border-bottom: 1px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
}

.einstein-table tbody tr:last-child .einstein-row-header,
.einstein-table tbody tr:last-child .einstein-cell {
  border-bottom: none;
}

.einstein-cell-btn {
  width: 100%;
  min-height: 40px;
  padding: 4px 5px;
  border-radius: 6px;
  border: 1.5px dashed var(--os-window-border, #94a3b8);
  background: var(--os-surface-subtle, rgba(241, 245, 249, 0.7));
  color: var(--os-text-muted, #64748b);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    color 0.15s ease,
    transform 0.1s ease,
    box-shadow 0.15s ease;
}

@media (min-width: 390px) {
  .einstein-cell-btn {
    min-height: 44px;
  }
}

.einstein-cell-btn:hover {
  border-color: var(--accent-color, #0ea5e9);
}

.einstein-cell-btn:active {
  transform: scale(0.97);
}

.einstein-cell-btn.is-filled {
  border-style: solid;
  border-color: var(--accent-color, #0284c7);
  background: var(--hud-step-active-bg, rgba(14, 165, 233, 0.14));
  color: var(--os-text-primary, #0f172a);
  font-weight: 700;
}

.einstein-cell-btn.is-duplicate {
  border-style: solid;
  border-color: var(--color-invalid-border, #ef4444);
  background: rgba(239, 68, 68, 0.16);
  color: #b91c1c;
}

:global([data-ui-theme="tech-no-logic"]) .einstein-cell-btn.is-duplicate {
  color: #fca5a5;
}

.einstein-cell-btn.is-selected {
  outline: 2.5px solid var(--accent-color, #0ea5e9);
  outline-offset: 1px;
  box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.25);
}

.einstein-cell-btn.is-moved-to {
  animation: charade-cell-arrive 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.einstein-cell-btn.is-moved-from {
  animation: charade-cell-vacate 0.65s ease;
}

@keyframes charade-cell-arrive {
  0% {
    transform: scale(0.86);
    box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.55);
  }
  45% {
    transform: scale(1.06);
    box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.2);
  }
  100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(14, 165, 233, 0);
  }
}

@keyframes charade-cell-vacate {
  0% {
    background: rgba(251, 191, 36, 0.28);
    border-color: #f59e0b;
    transform: scale(0.95);
  }
  100% {
    transform: scale(1);
  }
}

.cell-value-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.cell-empty-plus {
  font-size: 1rem;
  font-weight: 700;
  opacity: 0.5;
  line-height: 1;
}

.clues-card {
  background: var(--os-paper-bg, #f8fafc);
  border-radius: 11px;
  border: 2px solid var(--os-window-border, #cbd5e1);
  box-shadow: var(--os-window-shadow, 0 4px 0 #1e293b);
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 0;
  flex: 0 1 auto;
}

.grid-progress-pill {
  margin-left: auto;
  padding: 1px 7px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  background: var(--os-surface-subtle, #e2e8f0);
  border: 1px solid var(--os-window-border, #cbd5e1);
  color: var(--os-text-secondary, #334155);
  flex-shrink: 0;
}

.grid-progress-pill.is-complete {
  background: rgba(16, 185, 129, 0.18);
  border-color: #16a34a;
  color: #15803d;
}

:global([data-ui-theme="tech-no-logic"]) .grid-progress-pill.is-complete {
  color: #4ade80;
}

.clues-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.clues-title {
  margin: 0;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--os-text-primary, #0f172a);
}

.clues-hint-pill {
  padding: 1px 7px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  font-weight: 600;
  background: var(--os-surface-subtle, #e2e8f0);
  border: 1px solid var(--os-window-border, #cbd5e1);
  color: var(--os-text-muted, #64748b);
}

.clues-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
}

.clue-list-entry {
  display: contents;
}

.clue-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 7px;
  border-radius: 7px;
  border: 1.5px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
  color: var(--os-text-primary, #1e293b);
  font-family: inherit;
  font-size: 0.68rem;
  line-height: 1.18;
  text-align: left;
  cursor: pointer;
  flex-shrink: 0;
  touch-action: manipulation;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    opacity 0.15s ease;
}

.clue-item.is-checked {
  opacity: 0.56;
  background: var(--os-surface-subtle, #f1f5f9);
}

.clue-item.is-checked .clue-text {
  text-decoration: line-through;
}

.clue-status-badge {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  margin-top: 0;
  border-radius: 4px;
  display: inline-grid;
  place-items: center;
  background: rgba(148, 163, 184, 0.16);
  color: var(--os-text-muted, #64748b);
}

.clue-status-badge svg {
  width: 11px;
  height: 11px;
}

.clue-item.is-checked .clue-status-badge {
  background: #475569;
  color: #ffffff;
}

.clue-text {
  flex: 1;
}

.charade-bottom-actions {
  position: absolute;
  bottom: max(10px, env(safe-area-inset-bottom, 10px));
  left: 50%;
  transform: translateX(-50%);
  width: min(94vw, 440px);
  display: flex;
  gap: 8px;
  z-index: 35;
}

.charade-btn-clear {
  flex: 0.4;
}

.charade-btn-confirm {
  flex: 0.6;
  transition: opacity 0.18s ease;
}

.charade-btn-confirm.is-incomplete {
  opacity: 0.72;
}

.reveal-confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1250;
  background: rgba(10, 15, 28, 0.65);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.reveal-confirm-card {
  width: 100%;
  max-width: 340px;
}

.reveal-confirm-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  text-align: center;
}

.reveal-confirm-warning {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--os-text-primary, #0f172a);
}

.reveal-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.victory-no-xp {
  color: #f59e0b;
  font-weight: 700;
}

.picker-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(10, 15, 28, 0.22);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 12px;
}

@media (min-width: 540px) {
  .picker-backdrop {
    align-items: center;
  }
}

.picker-sheet {
  width: 100%;
  max-width: 420px;
  margin-bottom: env(safe-area-inset-bottom, 0px);
}

.picker-bar-title {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.picker-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker-options-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.picker-option-btn {
  min-height: 52px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 2px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
  color: var(--os-text-primary, #0f172a);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    transform 0.1s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.picker-option-btn:hover {
  border-color: var(--accent-color, #0ea5e9);
}

.picker-option-btn:active {
  transform: scale(0.97);
}

.picker-option-btn.is-current {
  border-color: var(--accent-color, #0ea5e9);
  background: var(--hud-step-active-bg, rgba(14, 165, 233, 0.16));
}

.picker-option-btn.is-used-elsewhere {
  opacity: 0.72;
  border-style: dashed;
}

.picker-used-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 500;
  color: var(--os-text-muted, #64748b);
}

.picker-footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.picker-fade-enter-active,
.picker-fade-leave-active {
  transition: opacity 0.18s ease;
}

.picker-fade-enter-from,
.picker-fade-leave-to {
  opacity: 0;
}
</style>
