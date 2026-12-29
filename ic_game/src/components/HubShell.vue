<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useGameSessionStore } from "../stores/gameSession";
import { useProgressionStore } from "../stores/progression";
import { useStoryStore } from "../stores/story";
import { useSettingsStore } from "../stores/settings";
import { resolveLobbyTheme } from "../game/data/lobbyThemes";
import { getUiTheme } from "../game/data/uiThemes";
import LobbyBackdrop from "./ui/lobby/LobbyBackdrop.vue";
import LobbyTutorialOverlay from "./ui/lobby/LobbyTutorialOverlay.vue";
import LobbySettingsModal from "./ui/lobby/LobbySettingsModal.vue";
import CareerOfferModal from "./story/CareerOfferModal.vue";
import AppIcon from "./ui/AppIcon.vue";
import BottomNav from "./ui/BottomNav.vue";
import ChallengesTab from "./tabs/ChallengesTab.vue";
import StoryTab from "./tabs/StoryTab.vue";
import HomeTab from "./tabs/HomeTab.vue";
import ProfileTab from "./tabs/ProfileTab.vue";
import RankingTab from "./tabs/RankingTab.vue";
import { useSwipe } from "../composables/useSwipe";
import { useFullscreen } from "../composables/useFullscreen";

const emit = defineEmits(["mode-selected", "play"]);

const { t } = useI18n();
const session = useGameSessionStore();
const progression = useProgressionStore();
const story = useStoryStore();
const settings = useSettingsStore();
const fullscreen = useFullscreen();

const TABS = [
  { id: "challenges", icon: "challenges", component: ChallengesTab },
  { id: "story", icon: "story", component: StoryTab },
  { id: "home", icon: "home", component: HomeTab },
  { id: "profile", icon: "profile", component: ProfileTab },
  { id: "ranking", icon: "ranking", component: RankingTab },
];

const activeTab = ref(TABS.findIndex((tab) => tab.id === "home"));

const navTabs = computed(() =>
  TABS.map(({ id, icon }) => ({ icon, label: t(`hub.tabs.${id}`) })),
);

const activeUiTheme = computed(() => getUiTheme(settings.uiThemeId));

const lobbyTheme = computed(
  () =>
    activeUiTheme.value.backdropOverride ??
    resolveLobbyTheme(story.currentStage?.stageNumber, story.storyDecisions),
);

const isNavHighlighted = ref(false);
const isSettingsOpen = ref(false);
const showLobbyTutorial = computed(
  () => story.lobbyUnlocked && !story.hasSeenLobbyTutorial,
);
const showCareerOffer = computed(
  () =>
    story.lobbyUnlocked && !showLobbyTutorial.value && story.pendingCareerOffer,
);

onMounted(() => {
  story.checkCareerOfferUnlock();
});

watch(
  () => [progression.currentRank.id, progression.totalXp, story.lobbyUnlocked],
  () => {
    if (story.lobbyUnlocked) {
      story.checkCareerOfferUnlock();
    }
  },
);

function completeLobbyTutorial() {
  isNavHighlighted.value = false;
  story.markLobbyTutorialSeen();
}

function acceptCareerOffer() {
  story.startDevTrack();
  playGame({ gameId: "python-blocks", difficulty: "normal" });
}

function dismissCareerOffer() {
  story.dismissCareerOffer();
}

function goToIndex(index) {
  if (index >= 0 && index < TABS.length) activeTab.value = index;
}

function goToTab(tabId) {
  const index = TABS.findIndex((tab) => tab.id === tabId);
  if (index !== -1) activeTab.value = index;
}

watch(
  () => session.requestedHubTab,
  (tabId) => {
    if (!tabId) return;
    goToTab(tabId);
    session.consumeRequestedHubTab();
  },
  { immediate: true },
);

const swipe = useSwipe({
  onSwipeLeft: () => goToIndex(activeTab.value + 1),
  onSwipeRight: () => goToIndex(activeTab.value - 1),
});

function selectMode(mode) {
  session.setActiveMode(mode);
  emit("mode-selected", mode);
}

function playGame(gameId) {
  emit("play", gameId);
}
</script>

<template>
  <div class="hub-shell" :data-lobby-theme="activeUiTheme.id">
    <LobbyBackdrop :theme="lobbyTheme" />

    <header class="hub-header">
      <button
        v-if="fullscreen.isSupported.value"
        type="button"
        class="header-action-btn header-fullscreen-btn"
        :aria-pressed="fullscreen.isFullscreen.value"
        :aria-label="
          fullscreen.isFullscreen.value
            ? $t('hub.settings.fullscreen_exit_aria')
            : $t('hub.settings.fullscreen_enter_aria')
        "
        @click="fullscreen.toggleFullscreen()"
      >
        <AppIcon
          :name="fullscreen.isFullscreen.value ? 'minimize' : 'maximize'"
          :size="18"
        />
      </button>

      <div
        v-if="activeUiTheme.headerVariant === 'logotype'"
        class="brand-logotype"
      >
        <h1>{{ $t(activeUiTheme.headerTitleKey) }}</h1>
      </div>
      <div v-else class="brand-pill">
        <span class="brand-dot" aria-hidden="true"></span>
        <h1>{{ $t(activeUiTheme.headerTitleKey) }}</h1>
      </div>

      <button
        type="button"
        class="header-action-btn header-settings-btn"
        :aria-label="$t('hub.settings.open_aria')"
        @click="isSettingsOpen = true"
      >
        <AppIcon name="settings" :size="19" />
      </button>
    </header>

    <div
      class="tab-viewport"
      @touchstart.passive="swipe.onStart"
      @touchend.passive="swipe.onEnd"
    >
      <div
        class="tab-track"
        :style="{ transform: `translateX(-${activeTab * 100}%)` }"
      >
        <section
          v-for="(tab, index) in TABS"
          :key="tab.id"
          class="tab-pane"
          :inert="index !== activeTab ? '' : null"
        >
          <component
            :is="tab.component"
            @start-story="selectMode('story')"
            @select-game="playGame"
            @open-challenges="goToTab('challenges')"
          />
        </section>
      </div>
    </div>

    <BottomNav
      v-model="activeTab"
      :tabs="navTabs"
      :tutorial-highlight="isNavHighlighted"
    />

    <Transition name="tutorial-backdrop">
      <LobbyTutorialOverlay
        v-if="showLobbyTutorial"
        @highlight-nav="isNavHighlighted = $event"
        @complete="completeLobbyTutorial"
      />
    </Transition>

    <Transition name="tutorial-backdrop">
      <LobbySettingsModal
        v-if="isSettingsOpen"
        @close="isSettingsOpen = false"
      />
    </Transition>

    <CareerOfferModal
      :show="showCareerOffer"
      @accept="acceptCareerOffer"
      @dismiss="dismissCareerOffer"
    />
  </div>
</template>

<style scoped>
.hub-shell {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden; /* fallback */
  overflow: clip;
  color: var(--lobby-text-primary, #0f172a);
}

.hub-header {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  padding: max(10px, env(safe-area-inset-top)) 16px 8px;
  background: var(--lobby-header-bg);
  border-bottom: 1px solid var(--lobby-header-border);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.brand-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 16px;
  border-radius: 999px;
  background: var(--lobby-brand-bg);
  border: 1px solid var(--lobby-brand-border);
  box-shadow: var(--lobby-brand-shadow);
}

.brand-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--lobby-brand-dot-bg);
  box-shadow: var(--lobby-brand-dot-shadow);
}

.hub-header h1 {
  max-width: none;
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.08em;
  color: var(--lobby-text-primary, #0f172a);
}

.brand-logotype {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
}

.brand-logotype h1 {
  font-family: var(--lobby-font-brand, var(--font-main));
  font-size: clamp(1.5rem, 5vw, 2rem);
  font-weight: 400;
  letter-spacing: 0.04em;
  color: var(--lobby-text-primary, #f4f4f4);
}

.header-action-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: var(--lobby-settings-btn-color, #334155);
  background: var(--lobby-settings-btn-bg);
  border: 1px solid var(--lobby-settings-btn-border);
  box-shadow: var(--lobby-settings-btn-shadow);
  cursor: pointer;
  transition:
    transform 0.18s ease,
    background-color 0.18s ease,
    color 0.18s ease;
}

.header-fullscreen-btn {
  left: 14px;
}

.header-fullscreen-btn:hover {
  background: var(--lobby-settings-btn-bg-hover);
  color: var(--lobby-settings-btn-hover-color, #0284c7);
  transform: translateY(-50%) scale(1.06);
}

.header-settings-btn {
  right: 14px;
}

.header-settings-btn:hover {
  background: var(--lobby-settings-btn-bg-hover);
  color: var(--lobby-settings-btn-hover-color, #0284c7);
  transform: translateY(-50%) rotate(20deg);
}

.tab-viewport {
  position: relative;
  z-index: 1;
  flex: 1;
  min-height: 0;
  overflow: hidden; /* fallback */
  overflow: clip;
}

.tab-track {
  position: absolute;
  inset: 0;
  display: flex;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

/* Cada aba rola sozinha e mantém a posição de scroll ao trocar */
.tab-pane {
  flex: 0 0 100%;
  min-width: 0;
  overflow-x: hidden;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  touch-action: pan-y;
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* Edge antigo */
}

.tab-pane::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Edge */
}

.tutorial-backdrop-enter-active,
.tutorial-backdrop-leave-active {
  transition: opacity 0.28s ease;
}

.tutorial-backdrop-enter-from,
.tutorial-backdrop-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .tab-track {
    transition: none;
  }
}
</style>
