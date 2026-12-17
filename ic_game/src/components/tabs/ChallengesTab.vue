<script setup>
import { computed, reactive } from "vue";
import { resolveChallengesList } from "../../game/data/challengesCatalog";
import { useUnlockContext } from "../../composables/useUnlockContext";
import LobbySectionHeader from "../ui/lobby/LobbySectionHeader.vue";
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import ChallengeThumbnail from "../ui/lobby/ChallengeThumbnail.vue";
import AeroActionButton from "../ui/lobby/AeroActionButton.vue";
import AppIcon from "../ui/AppIcon.vue";

const emit = defineEmits(["select-game"]);

const { unlockContext } = useUnlockContext();
const selectedDifficultyByGame = reactive({});

const challenges = computed(() => resolveChallengesList(unlockContext.value));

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
  if (!game.unlock.unlocked) return;
  const difficulty = getSelectedDifficulty(game);
  emit("select-game", {
    gameId: game.id,
    difficulty,
    unlockedByCheat: isLaunchUnlockedByCheat(game),
  });
}
</script>

<template>
  <div class="tab-content">
    <LobbySectionHeader
      :title="$t('hub.challenges.title')"
      :subtitle="$t('hub.challenges.subtitle')"
    />

    <ul class="games-list">
      <li v-for="game in challenges" :key="game.id">
        <AeroGlassCard
          padding="sm"
          class="game-row-card"
          :class="{ 'is-locked': !game.unlock.unlocked }"
        >
          <div class="game-main-row">
            <ChallengeThumbnail
              :src="game.previewImage"
              :category="game.category"
              :icon="game.unlock.unlocked ? game.icon : 'lock'"
            />

            <div class="game-info">
              <div class="game-badges-row">
                <span class="game-category-pill">
                  {{ $t(`global.categories.${game.category}`) }}
                </span>
                <span
                  v-if="
                    game.unlock.unlocked && getActiveXpConfig(game).perLevel > 0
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

              <p v-if="!game.unlock.unlocked" class="game-lock-hint">
                <AppIcon name="lock" :size="13" />
                <span>{{ $t(game.unlockHintKey) }}</span>
              </p>
              <p v-else class="game-desc">
                {{ $t(`games.${game.id}.description`) }}
              </p>
            </div>

            <AeroActionButton
              :variant="game.unlock.unlocked ? 'primary' : 'secondary'"
              size="sm"
              :icon="game.unlock.unlocked ? 'play' : 'lock'"
              :disabled="!game.unlock.unlocked"
              class="game-play-btn"
              @click="handlePlay(game)"
            >
              {{
                game.unlock.unlocked
                  ? $t("global.buttons.play")
                  : $t("hub.challenges.locked_btn")
              }}
            </AeroActionButton>
          </div>

          <!-- Switch de Modo Normal | Hard no card antes de entrar -->
          <div
            v-if="game.unlock.unlocked && game.supportsHard"
            class="game-difficulty-bar"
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

            <span
              v-if="!game.hardUnlock.unlocked && game.hardUnlockHintKey"
              class="hard-lock-note"
            >
              {{ $t(game.hardUnlockHintKey) }}
            </span>
            <span
              v-else-if="isLaunchUnlockedByCheat(game)"
              class="hard-cheat-note"
            >
              {{ $t("hub.challenges.cheat_no_xp_note") }}
            </span>
          </div>
          <p
            v-else-if="game.unlock.unlocked && isLaunchUnlockedByCheat(game)"
            class="hard-cheat-note"
          >
            {{ $t("hub.challenges.cheat_no_xp_note") }}
          </p>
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

.game-main-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.game-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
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

.game-difficulty-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--lobby-divider-color, rgba(148, 163, 184, 0.25));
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

@media (max-width: 390px) {
  .game-main-row {
    gap: 10px;
  }
}
</style>
