<script setup>
import { computed, reactive } from "vue";
import { resolveChallengesList } from "../../game/data/challengesCatalog";
import { useUnlockContext } from "../../composables/useUnlockContext";
import { useStoryStore } from "../../stores/story";
import LobbySectionHeader from "../ui/lobby/LobbySectionHeader.vue";
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import ChallengeThumbnail from "../ui/lobby/ChallengeThumbnail.vue";
import AeroActionButton from "../ui/lobby/AeroActionButton.vue";
import AppIcon from "../ui/AppIcon.vue";

const emit = defineEmits(["select-game"]);

const story = useStoryStore();
const { unlockContext } = useUnlockContext();
const selectedDifficultyByGame = reactive({});

const challenges = computed(() => resolveChallengesList(unlockContext.value));
const isDevTrackFocusActive = computed(
  () =>
    story.devTrackStatus === "in_progress" &&
    !unlockContext.value.cheats.unlockAllLevels,
);

function isFocusedOut(game) {
  return isDevTrackFocusActive.value && game.id !== "python-blocks";
}

function isCardPlayable(game) {
  return game.unlock.unlocked && !isFocusedOut(game);
}

function getSelectedDifficulty(game) {
  if (!game.supportsHard) return "normal";
  const chosen = selectedDifficultyByGame[game.id] || "normal";
  if (chosen === "hard" && !game.hardUnlock.unlocked) {
    return "normal";
  }
  return chosen;
}

function setSelectedDifficulty(game, mode) {
  if (mode === "hard" && !game.hardUnlock.unlocked) return;
  selectedDifficultyByGame[game.id] = mode;
}

function getActiveXpConfig(game) {
  const mode = getSelectedDifficulty(game);
  return game.challengeXp?.[mode] || { perLevel: 0, completionBonus: 0 };
}

function isLaunchUnlockedByCheat(game) {
  const mode = getSelectedDifficulty(game);
  return mode === "hard"
    ? game.hardUnlock.unlockedByCheat
    : game.unlock.unlockedByCheat;
}

function handlePlay(game) {
  if (!isCardPlayable(game)) return;
  const difficulty = getSelectedDifficulty(game);
  emit("select-game", {
    gameId: game.id,
    difficulty,
    unlockedByCheat: isLaunchUnlockedByCheat(game),
  });
}

function resumeDevTrack() {
  emit("select-game", {
    gameId: "python-blocks",
    difficulty: "normal",
    unlockedByCheat: false,
  });
}

function pauseDevTrackFocus() {
  story.pauseDevTrack();
}
</script>

<template>
  <div class="tab-content">
    <LobbySectionHeader
      :title="$t('hub.challenges.title')"
      :subtitle="$t('hub.challenges.subtitle')"
    />

    <AeroGlassCard
      v-if="isDevTrackFocusActive"
      padding="sm"
      class="dev-focus-banner"
    >
      <div class="dev-focus-banner__copy">
        <strong class="dev-focus-banner__title">
          <AppIcon name="code" :size="15" />
          <span>{{ $t("hub.challenges.dev_focus_banner_title") }}</span>
        </strong>
        <p class="dev-focus-banner__desc">
          {{ $t("hub.challenges.dev_focus_banner_desc") }}
        </p>
      </div>
      <div class="dev-focus-banner__actions">
        <AeroActionButton
          variant="primary"
          size="sm"
          icon="play"
          @click="resumeDevTrack"
        >
          {{ $t("hub.challenges.dev_focus_resume_btn") }}
        </AeroActionButton>
        <AeroActionButton
          variant="secondary"
          size="sm"
          @click="pauseDevTrackFocus"
        >
          {{ $t("hub.challenges.dev_focus_pause_btn") }}
        </AeroActionButton>
      </div>
    </AeroGlassCard>

    <ul class="games-list">
      <li v-for="game in challenges" :key="game.id">
        <AeroGlassCard
          padding="sm"
          class="game-row-card"
          :class="{
            'is-locked': !isCardPlayable(game),
            'has-diff': isCardPlayable(game) && game.supportsHard,
          }"
        >
          <div class="game-main-grid">
            <div class="game-thumb-wrap">
              <ChallengeThumbnail
                :src="game.previewImage"
                :category="game.category"
                :icon="isCardPlayable(game) ? game.icon : 'lock'"
              />
            </div>

            <div class="game-head-text">
              <div class="game-badges-row">
                <span class="game-category-pill">
                  {{ $t(`global.categories.${game.category}`) }}
                </span>
                <span
                  v-if="
                    isCardPlayable(game) && getActiveXpConfig(game).perLevel > 0
                  "
                  class="game-xp-pill"
                >
                  +{{ getActiveXpConfig(game).perLevel }} XP
                </span>
                <span
                  v-if="isLaunchUnlockedByCheat(game)"
                  class="game-cheat-pill"
                >
                  {{ $t("hub.challenges.cheat_unlocked_badge") }}
                </span>
              </div>

              <strong class="game-title">
                {{ $t(`games.${game.id}.title`) }}
              </strong>
            </div>

            <div class="game-copy-block">
              <p v-if="!game.unlock.unlocked" class="game-lock-hint">
                <AppIcon name="lock" :size="13" />
                <span>{{ $t(game.unlockHintKey) }}</span>
              </p>
              <p v-else-if="isFocusedOut(game)" class="game-lock-hint">
                <AppIcon name="lock" :size="13" />
                <span>{{ $t("hub.challenges.dev_focus_card_hint") }}</span>
              </p>
              <p v-else class="game-desc">
                {{ $t(`games.${game.id}.description`) }}
              </p>
            </div>

            <!-- Switch de Modo Normal | Hard no card antes de entrar -->
            <div
              v-if="isCardPlayable(game) && game.supportsHard"
              class="game-difficulty-slot"
            >
              <div
                class="difficulty-switch"
                role="group"
                :aria-label="$t('hub.challenges.difficulty_aria')"
              >
                <button
                  type="button"
                  class="difficulty-btn"
                  :class="{
                    'is-active': getSelectedDifficulty(game) === 'normal',
                  }"
                  :aria-pressed="getSelectedDifficulty(game) === 'normal'"
                  @click="setSelectedDifficulty(game, 'normal')"
                >
                  {{ $t("hub.challenges.mode_normal") }}
                </button>

                <button
                  type="button"
                  class="difficulty-btn is-hard"
                  :class="{
                    'is-active': getSelectedDifficulty(game) === 'hard',
                    'is-locked': !game.hardUnlock.unlocked,
                  }"
                  :disabled="!game.hardUnlock.unlocked"
                  :aria-pressed="getSelectedDifficulty(game) === 'hard'"
                  :title="
                    !game.hardUnlock.unlocked && game.hardUnlockHintKey
                      ? $t(game.hardUnlockHintKey)
                      : ''
                  "
                  @click="setSelectedDifficulty(game, 'hard')"
                >
                  <AppIcon
                    v-if="!game.hardUnlock.unlocked"
                    name="lock"
                    :size="12"
                  />
                  <span>{{ $t("hub.challenges.mode_hard") }}</span>
                </button>
              </div>
            </div>

            <div class="game-action-slot">
              <AeroActionButton
                :variant="isCardPlayable(game) ? 'primary' : 'secondary'"
                size="sm"
                :icon="isCardPlayable(game) ? 'play' : 'lock'"
                :disabled="!isCardPlayable(game)"
                class="game-play-btn"
                @click="handlePlay(game)"
              >
                {{
                  isCardPlayable(game)
                    ? $t("global.buttons.play")
                    : $t("hub.challenges.locked_btn")
                }}
              </AeroActionButton>
            </div>

            <p
              v-if="
                isCardPlayable(game) &&
                game.supportsHard &&
                !game.hardUnlock.unlocked &&
                game.hardUnlockHintKey
              "
              class="game-note-slot hard-lock-note"
            >
              {{ $t(game.hardUnlockHintKey) }}
            </p>
            <p
              v-else-if="game.unlock.unlocked && isLaunchUnlockedByCheat(game)"
              class="game-note-slot hard-cheat-note"
            >
              {{ $t("hub.challenges.cheat_no_xp_note") }}
            </p>
          </div>
        </AeroGlassCard>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.games-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.game-row-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.game-row-card.is-locked {
  opacity: 0.78;
}

.game-main-grid {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    "thumb head action"
    "thumb copy action"
    "diff  diff diff"
    "note  note note";
  align-items: center;
  gap: 6px 12px;
}

.game-thumb-wrap {
  grid-area: thumb;
}

.game-head-text {
  grid-area: head;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.game-copy-block {
  grid-area: copy;
  min-width: 0;
}

.game-difficulty-slot {
  grid-area: diff;
  display: flex;
  align-items: center;
  padding-top: 8px;
  margin-top: 2px;
  border-top: 1px solid var(--lobby-divider-color, rgba(148, 163, 184, 0.25));
}

.game-action-slot {
  grid-area: action;
  display: flex;
  justify-content: flex-end;
}

.game-note-slot {
  grid-area: note;
}

.game-badges-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.game-category-pill,
.game-xp-pill,
.game-cheat-pill {
  padding: 2px 8px;
  border-radius: var(--lobby-pill-accent-radius, 999px);
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.game-category-pill {
  background: var(--lobby-pill-accent-bg);
  border: 1px solid var(--lobby-pill-accent-border);
  color: var(--lobby-pill-accent-color);
}

.game-xp-pill {
  background: var(--lobby-pill-reward-bg);
  border: 1px solid var(--lobby-pill-reward-border);
  color: var(--lobby-pill-reward-color);
}

.game-cheat-pill {
  background: rgba(245, 158, 11, 0.18);
  border: 1px solid rgba(245, 158, 11, 0.5);
  color: #b45309;
}

:global([data-lobby-theme="tech-no-logic"]) .game-cheat-pill {
  color: #fde047;
}

.game-title {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--lobby-text-primary, #0f172a);
}

.game-desc {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.3;
  color: var(--lobby-text-secondary, #334155);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.game-lock-hint {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  line-height: 1.3;
  font-weight: 600;
  color: var(--lobby-text-muted, #475569);
}

.game-play-btn {
  flex-shrink: 0;
}

.difficulty-switch {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: var(--lobby-surface-soft-bg, rgba(15, 23, 42, 0.08));
  border: 1px solid var(--lobby-surface-soft-border, rgba(148, 163, 184, 0.3));
  gap: 2px;
}

.difficulty-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 3px 12px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--lobby-text-secondary, #334155);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.difficulty-btn.is-active {
  background: var(--lobby-badge-primary-bg, #0284c7);
  color: #ffffff;
}

.difficulty-btn.is-hard.is-active {
  background: #dc2626;
  color: #ffffff;
}

.difficulty-btn.is-locked {
  opacity: 0.55;
  cursor: not-allowed;
}

.hard-lock-note,
.hard-cheat-note {
  margin: 0;
  font-size: 0.74rem;
  color: var(--lobby-text-muted, #475569);
}

@media (max-width: 560px) {
  .game-main-grid {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      "thumb head"
      "copy  copy"
      "diff  action"
      "note  note";
    gap: 8px 10px;
  }

  .game-thumb-wrap :deep(.challenge-thumb) {
    width: 50px;
    height: 50px;
    border-radius: 12px;
  }

  .game-copy-block {
    padding-top: 2px;
  }

  .game-difficulty-slot {
    padding-top: 6px;
    margin-top: 0;
    border-top: 1px solid var(--lobby-divider-color, rgba(148, 163, 184, 0.22));
  }

  .game-row-card:not(.has-diff) .game-action-slot {
    grid-column: 1 / -1;
    padding-top: 4px;
    border-top: 1px solid var(--lobby-divider-color, rgba(148, 163, 184, 0.22));
  }

  .game-row-card:not(.has-diff) .game-play-btn {
    width: 100%;
    justify-content: center;
  }

  .game-row-card.has-diff .game-action-slot {
    padding-top: 6px;
    border-top: 1px solid var(--lobby-divider-color, rgba(148, 163, 184, 0.22));
  }
}

.dev-focus-banner {
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid rgba(14, 165, 233, 0.35);
}

.dev-focus-banner__copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dev-focus-banner__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: var(--lobby-text-primary, #0f172a);
}

.dev-focus-banner__desc {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.4;
  color: var(--lobby-text-secondary, #334155);
}

.dev-focus-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
