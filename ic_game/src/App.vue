<script setup>
import { computed, ref, watch } from "vue";
import { useGameSessionStore } from "./stores/gameSession";
import { useStoryStore, STORY_CHECKPOINTS } from "./stores/story";
import { useProgressionStore } from "./stores/progression";
import { useCheatsStore } from "./stores/cheats";
import { scenes } from "./data/dialogues";
import HubShell from "./components/HubShell.vue";
import TestGame from "./components/TestGame.vue";
import PatternRecognitionGame from "./components/PatternRecognitionGame.vue";
import MatrixMirrorGame from "./components/MatrixMirrorGame.vue";
import CharadeGame from "./components/CharadeGame.vue";
import PythonBlocksGame from "./components/PythonBlocksGame.vue";
import StoryMode from "./components/StoryMode.vue";
import StoryDashboard from "./components/StoryDashboard.vue";
import WorkdayTransitionOverlay from "./components/story/WorkdayTransitionOverlay.vue";
import CampaignCompleteModal from "./components/story/CampaignCompleteModal.vue";
import PromotionModal from "./components/ui/PromotionModal.vue";

const session = useGameSessionStore();
const story = useStoryStore();
const progression = useProgressionStore();
const cheats = useCheatsStore();

/**
 * Top-level navigation state.
 *
 * 'main-menu'         → HubShell entry screen (abas do Hub)
 * 'story'             → Modo História: cutscene inicial / Painel de Chamados
 * 'dialogue'          → Modo História: cutscene de introdução da tarefa
 * 'post-cutscene'     → Modo História: cutscene de conclusão da etapa
 * 'promotion'         → Modo História: tela/modal de promoção
 * 'day-transition'    → Modo História: resumo Visual Novel + virada de dia
 * 'campaign-complete' → Modo História: marco de fechamento parcial + grind liberado
 * <game-id>           → a specific mini-game
 *
 * No Modo História a tela é derivada de `story.checkpoint`.
 */
const activeScreen = ref("main-menu");

/** Cena da cutscene ativa (vem de story.activeCutsceneId). */
const activeCutsceneSceneId = computed(() => story.activeCutsceneId || "intro");

/** Converte o checkpoint salvo na tela correspondente. */
function syncScreenWithCheckpoint() {
  switch (story.checkpoint) {
    case STORY_CHECKPOINTS.INTRO_CUTSCENE:
    case STORY_CHECKPOINTS.DASHBOARD:
      activeScreen.value = "story";
      break;
    case STORY_CHECKPOINTS.TASK_INTRO_CUTSCENE:
      activeScreen.value = story.activeTaskId ? "dialogue" : "story";
      break;
    case STORY_CHECKPOINTS.MINIGAME:
      if (story.activeTaskId) {
        activeScreen.value = story.activeTaskId;
      } else {
        // Save inconsistente: volta ao painel
        story.advanceCheckpoint(STORY_CHECKPOINTS.DASHBOARD);
      }
      break;
    case STORY_CHECKPOINTS.POST_STAGE_CUTSCENE:
      activeScreen.value = "post-cutscene";
      break;
    case STORY_CHECKPOINTS.PROMOTION:
      activeScreen.value = "promotion";
      break;
    case STORY_CHECKPOINTS.DAY_TRANSITION:
      if (story.pendingDayTransition) {
        activeScreen.value = "day-transition";
      } else {
        story.advanceCheckpoint(STORY_CHECKPOINTS.LOBBY);
      }
      break;
    case STORY_CHECKPOINTS.CAMPAIGN_COMPLETE:
      activeScreen.value = "campaign-complete";
      break;
    case STORY_CHECKPOINTS.LOBBY:
      goToMenu();
      break;
  }
}

/** Entra no Modo História garantindo saída segura do checkpoint LOBBY. */
function enterStoryMode() {
  if (story.checkpoint === STORY_CHECKPOINTS.LOBBY) {
    if (story.allInitialStagesCompleted && !story.hasSeenCampaignComplete) {
      story.advanceCheckpoint(STORY_CHECKPOINTS.CAMPAIGN_COMPLETE);
    } else {
      story.advanceCheckpoint(STORY_CHECKPOINTS.DASHBOARD);
    }
  }
  syncScreenWithCheckpoint();
}

/**
 * Keep activeScreen in sync whenever the Pinia activeMode changes.
 * Entrar no Modo História retoma o último checkpoint salvo.
 */
watch(
  () => session.activeMode,
  (mode) => {
    if (mode === "story") {
      enterStoryMode();
    } else if (mode === "menu") {
      activeScreen.value = "main-menu";
    }
  },
);

/** Qualquer avanço de checkpoint durante o Modo História troca de tela. */
watch(
  () => [story.checkpoint, story.activeTaskId],
  () => {
    if (session.activeMode === "story") syncScreenWithCheckpoint();
  },
);

/** Navigate back to the main menu and reset the store mode. */
function goToMenu() {
  session.setActiveMode("menu");
  session.setChallengeUnlockedByCheat(false);
  activeScreen.value = "main-menu";
}

/**
 * Inicia uma tarefa pelo Painel de Chamados.
 * Se existir a cena no diálogo, toca o briefing antes do jogo.
 */
function startTask(gameId) {
  const stageIntro = story.currentStage?.introCutsceneId;
  const introScene = stageIntro !== undefined ? stageIntro : `pre-${gameId}`;
  story.startTask(gameId, {
    withBriefing: Boolean(introScene && scenes[introScene]),
  });
}

/** Abre um mini-jogo escolhido nas abas do Hub (Desafios / Início). */
function playGame(payload) {
  const gameId = typeof payload === "string" ? payload : payload?.gameId;
  if (!gameId) return;
  const difficulty =
    typeof payload === "object" && payload?.difficulty
      ? payload.difficulty
      : "normal";
  const unlockedByCheat =
    typeof payload === "object" ? Boolean(payload?.unlockedByCheat) : false;

  session.setDifficulty(difficulty);
  session.setChallengeUnlockedByCheat(unlockedByCheat);
  activeScreen.value = gameId;
}

function handleCampaignGoChallenges() {
  session.requestHubTab("challenges");
  story.finishCampaignComplete();
  goToMenu();
}

function handleCampaignGoLobby() {
  story.finishCampaignComplete();
  goToMenu();
}

function handleCampaignReset() {
  story.resetProgress();
  story.advanceCheckpoint(STORY_CHECKPOINTS.INTRO_CUTSCENE);
  syncScreenWithCheckpoint();
}
</script>

<template>
  <!-- ── Main Menu ─────────────────────────────────────────────────────── -->
  <template v-if="activeScreen === 'main-menu'">
    <HubShell
      @mode-selected="
        (mode) => {
          if (mode === 'story') enterStoryMode();
        }
      "
      @play="playGame"
    />
    <PromotionModal
      v-if="progression.pendingPromotion"
      :isOpen="true"
      @continue="progression.consumePendingPromotion()"
    />
  </template>

  <!-- ── Modo História: cutscene inicial + Painel de Chamados (overlay) ── -->
  <template v-else-if="activeScreen === 'story'">
    <!-- Fora do checkpoint da cutscene fica só como pano de fundo (sem replay) -->
    <StoryMode
      sceneId="intro"
      :interactive="story.checkpoint === STORY_CHECKPOINTS.INTRO_CUTSCENE"
      @finished="story.advanceCheckpoint(STORY_CHECKPOINTS.DASHBOARD)"
      @quit="goToMenu"
    />
    <StoryDashboard
      v-if="story.checkpoint === STORY_CHECKPOINTS.DASHBOARD"
      @play="startTask"
    />
  </template>

  <!-- ── Cutscene de introdução da tarefa ──────────────────────────────── -->
  <StoryMode
    v-else-if="activeScreen === 'dialogue'"
    :key="'task-intro-' + activeCutsceneSceneId"
    :sceneId="activeCutsceneSceneId"
    @finished="story.advanceCheckpoint(STORY_CHECKPOINTS.MINIGAME)"
    @quit="goToMenu"
  />

  <!-- ── Cutscene de conclusão da etapa ────────────────────────────────── -->
  <StoryMode
    v-else-if="activeScreen === 'post-cutscene'"
    :key="'post-stage-' + activeCutsceneSceneId"
    :sceneId="activeCutsceneSceneId"
    @finished="story.finishPostStageCutscene()"
    @quit="goToMenu"
  />

  <!-- ── Promoção de Cargo ─────────────────────────────────────────────── -->
  <template v-else-if="activeScreen === 'promotion'">
    <StoryDashboard @play="startTask" />
    <PromotionModal :isOpen="true" @continue="story.finishPromotion()" />
  </template>

  <!-- ── Transição Unificada de Expediente (Resumo Visual Novel) ────────── -->
  <WorkdayTransitionOverlay
    v-else-if="activeScreen === 'day-transition' && story.pendingDayTransition"
    :transition="story.pendingDayTransition"
    @complete="story.finishDayTransition"
  />

  <!-- ── Fechamento Parcial da Versão Atual + Aviso de Grind ───────────── -->
  <template v-else-if="activeScreen === 'campaign-complete'">
    <StoryMode sceneId="intro" :interactive="false" @quit="goToMenu" />
    <CampaignCompleteModal
      :isOpen="true"
      @go-challenges="handleCampaignGoChallenges"
      @go-lobby="handleCampaignGoLobby"
      @reset="handleCampaignReset"
    />
  </template>

  <TestGame
    v-else-if="activeScreen === 'test-platformer'"
    @back="goToMenu()"
    @quit="goToMenu()"
  />
  <PatternRecognitionGame
    v-else-if="activeScreen === 'pattern-recognition'"
    :story-mode="session.activeMode === 'story'"
    :difficulty="session.selectedDifficulty"
    @back="goToMenu()"
    @quit="goToMenu()"
  />
  <MatrixMirrorGame
    v-else-if="activeScreen === 'matrix-mirror'"
    :story-mode="session.activeMode === 'story'"
    :difficulty="session.selectedDifficulty"
    @back="goToMenu()"
    @quit="goToMenu()"
  />
  <CharadeGame
    v-else-if="activeScreen === 'charade-game'"
    :difficulty="session.selectedDifficulty"
    @back="goToMenu()"
    @quit="goToMenu()"
  />
  <PythonBlocksGame
    v-else-if="activeScreen === 'python-blocks'"
    :story-mode="session.activeMode === 'story'"
    :difficulty="session.selectedDifficulty"
    :unlock-all-override="cheats.unlockAllLevels"
    @back="goToMenu()"
    @quit="goToMenu()"
  />

  <!-- ── Fallback ───────────────────────────────────────────────────────── -->
  <div v-else class="game-not-found">
    <h2>{{ $t("global.game_not_found") }}</h2>
    <button
      type="button"
      class="btn-tactile btn-tactile--primary"
      @click="goToMenu()"
    >
      {{ $t("global.buttons.back_to_menu") }}
    </button>
  </div>
</template>
