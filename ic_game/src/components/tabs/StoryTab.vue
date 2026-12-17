<script setup>
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import { useCheatsStore } from "../../stores/cheats";
import { useProgressionStore } from "../../stores/progression";
import StoryDebugPanel from "../story/StoryDebugPanel.vue";
import LobbySectionHeader from "../ui/lobby/LobbySectionHeader.vue";
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import AeroActionButton from "../ui/lobby/AeroActionButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useStoryChapterSelect } from "../../composables/useStoryChapterSelect";

const emit = defineEmits(["start-story", "open-challenges"]);

const { t } = useI18n();
const cheats = useCheatsStore();
const progression = useProgressionStore();

const {
  companyName,
  hasProgress,
  currentStageNumber,
  currentDay,
  recap,
  chapters,
  allInitialCompleted,
  feedbackMessage,
  selectChapter,
  resetStoryProgress,
} = useStoryChapterSelect();

const isConfirmingReset = ref(false);
const isCheatInputOpen = ref(false);
const cheatInput = ref("");
const cheatFeedback = ref("");
const cheatFeedbackOk = ref(true);

function handleSelectChapter(chapter) {
  isConfirmingReset.value = false;
  if (chapter.status === "locked") {
    selectChapter(chapter.id);
    return;
  }
  if (selectChapter(chapter.id)) {
    emit("start-story");
  }
}

function handleConfirmReset() {
  resetStoryProgress();
  isConfirmingReset.value = false;
}

function handleApplyCheat() {
  const res = cheats.applyCode(cheatInput.value);
  cheatFeedbackOk.value = res.ok;
  cheatFeedback.value = t(res.messageKey);
  if (res.ok) {
    cheatInput.value = "";
  }
}
</script>

<template>
  <div class="tab-content">
    <LobbySectionHeader
      :title="$t('hub.story.title')"
      :subtitle="
        hasProgress
          ? $t('hub.story.subtitle_current', {
              day: currentDay,
              stage: currentStageNumber,
            })
          : $t('hub.story.subtitle_new', { companyName })
      "
    />

    <!-- Resumo da Jornada (Story Recap) -->
    <AeroGlassCard variant="accent" padding="md" class="recap-card">
      <div class="recap-header">
        <span class="recap-badge">
          <AppIcon name="sparkles" :size="14" />
          <span>{{ $t("hub.story.recap_title") }}</span>
        </span>
      </div>

      <dl class="recap-list">
        <div class="recap-row">
          <dt>{{ $t("hub.story.recap_last_label") }}</dt>
          <dd>{{ recap.lastCompletedText }}</dd>
        </div>
        <div class="recap-row">
          <dt>{{ $t("hub.story.recap_next_label") }}</dt>
          <dd class="is-highlight">{{ recap.nextStepText }}</dd>
        </div>
      </dl>

      <AeroActionButton
        variant="primary"
        size="lg"
        block
        icon="play"
        @click="emit('start-story')"
      >
        {{
          hasProgress ? $t("hub.story.btn_continue") : $t("hub.story.btn_start")
        }}
      </AeroActionButton>
    </AeroGlassCard>

    <!-- Marco Pós-5 Chamados: Aviso de Grind Liberado + Fim da Versão Atual -->
    <AeroGlassCard
      v-if="allInitialCompleted"
      variant="elevated"
      padding="md"
      class="grind-banner-card"
    >
      <div class="grind-banner-top">
        <AppIcon name="challenges" :size="18" />
        <strong>{{ $t("hub.story.grind_banner_title") }}</strong>
      </div>
      <p class="grind-banner-desc">
        {{
          $t("hub.story.grind_banner_desc", {
            xp: progression.xpToNextRank,
            rank: progression.nextRank
              ? $t(progression.nextRank.titleKey)
              : $t(progression.currentRank.titleKey),
          })
        }}
      </p>
      <AeroActionButton
        variant="secondary"
        size="sm"
        block
        icon="challenges"
        @click="emit('open-challenges')"
      >
        {{ $t("hub.story.grind_banner_btn") }}
      </AeroActionButton>
    </AeroGlassCard>

    <!-- Linha do Tempo / Pontos da História -->
    <section class="chapters-section">
      <h3 class="section-eyebrow">{{ $t("hub.story.chapters_title") }}</h3>

      <ol class="chapters-list" :aria-label="$t('hub.story.chapters_aria')">
        <li v-for="chapter in chapters" :key="chapter.id">
          <AeroGlassCard
            as="button"
            :variant="chapter.status === 'current' ? 'accent' : 'default'"
            padding="none"
            interactive
            class="chapter-card"
            :class="`is-${chapter.status}`"
            :aria-disabled="chapter.status === 'locked' || undefined"
            :aria-label="`${chapter.eyebrow}: ${chapter.title} (${chapter.statusLabel})`"
            :aria-current="chapter.status === 'current' ? 'step' : undefined"
            @click="handleSelectChapter(chapter)"
          >
            <span class="chapter-status" aria-hidden="true">
              <AppIcon
                v-if="chapter.status === 'done'"
                name="check"
                :size="15"
              />
              <AppIcon
                v-else-if="chapter.status === 'current'"
                name="play"
                :size="13"
              />
              <AppIcon
                v-else-if="chapter.status === 'locked'"
                name="lock"
                :size="14"
              />
              <span v-else class="status-dot"></span>
            </span>

            <span class="chapter-info">
              <span class="chapter-eyebrow">{{ chapter.eyebrow }}</span>
              <strong class="chapter-title">{{ chapter.title }}</strong>
            </span>

            <span class="chapter-right">
              <span
                v-if="chapter.status === 'current'"
                class="chapter-current-pill"
              >
                {{ chapter.statusLabel }}
              </span>
              <span v-else class="chapter-meta">{{
                chapter.status === "locked" ? chapter.statusLabel : chapter.meta
              }}</span>
              <span class="chapter-arrow" aria-hidden="true">›</span>
            </span>
          </AeroGlassCard>
        </li>
      </ol>
    </section>

    <!-- Limpeza Segura de Progresso + Entrada Discreta de Cheat Codes -->
    <section class="reset-section">
      <Transition name="fade">
        <p v-if="feedbackMessage" class="story-feedback" role="status">
          {{ feedbackMessage }}
        </p>
      </Transition>

      <AeroGlassCard
        v-if="isConfirmingReset"
        variant="elevated"
        padding="md"
        class="reset-confirm-card"
        role="alertdialog"
        aria-labelledby="story-reset-title"
      >
        <h4 id="story-reset-title" class="reset-confirm-title">
          {{ $t("hub.story.reset_confirm_title") }}
        </h4>
        <p class="reset-confirm-message">
          {{ $t("hub.story.reset_confirm_message") }}
        </p>
        <div class="reset-confirm-actions">
          <AeroActionButton
            variant="secondary"
            size="sm"
            class="btn-reset-flex"
            @click="isConfirmingReset = false"
          >
            {{ $t("hub.story.reset_cancel") }}
          </AeroActionButton>
          <AeroActionButton
            variant="danger"
            size="sm"
            class="btn-reset-flex"
            @click="handleConfirmReset"
          >
            {{ $t("hub.story.reset_confirm") }}
          </AeroActionButton>
        </div>
      </AeroGlassCard>

      <div v-else class="footer-links-row">
        <AeroActionButton
          variant="ghost-link"
          size="sm"
          icon="reset"
          :disabled="!hasProgress"
          @click="isConfirmingReset = true"
        >
          {{ $t("hub.story.reset_btn") }}
        </AeroActionButton>

        <AeroActionButton
          variant="ghost-link"
          size="sm"
          icon="key"
          :aria-expanded="isCheatInputOpen"
          @click="isCheatInputOpen = !isCheatInputOpen"
        >
          {{ $t("hub.cheats.toggle_btn") }}
        </AeroActionButton>
      </div>

      <!-- Painel Discreto de Cheat Codes (DEV e PRD) -->
      <AeroGlassCard
        v-if="isCheatInputOpen || cheats.activeCheats.length"
        padding="sm"
        class="cheat-card"
      >
        <form
          v-if="isCheatInputOpen"
          class="cheat-form"
          @submit.prevent="handleApplyCheat"
        >
          <label class="cheat-label" for="story-cheat-input">
            {{ $t("hub.cheats.title") }}
          </label>
          <div class="cheat-input-row">
            <input
              id="story-cheat-input"
              v-model="cheatInput"
              type="text"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              class="cheat-input"
              :placeholder="$t('hub.cheats.placeholder')"
            />
            <button type="submit" class="cheat-apply-btn">
              {{ $t("hub.cheats.apply_btn") }}
            </button>
          </div>
        </form>

        <p
          v-if="cheatFeedback"
          class="cheat-feedback"
          :class="{ 'is-error': !cheatFeedbackOk }"
          role="status"
        >
          {{ cheatFeedback }}
        </p>

        <div v-if="cheats.activeCheats.length" class="active-cheats-wrap">
          <span class="active-cheats-label">
            {{ $t("hub.cheats.active_label") }}
          </span>
          <div class="active-cheats-chips">
            <button
              v-for="cheat in cheats.activeCheats"
              :key="cheat.id"
              type="button"
              class="cheat-chip"
              :aria-label="$t('hub.cheats.disable_aria', { code: cheat.code })"
              @click="cheats.disableCheat(cheat.id)"
            >
              <span>{{ cheat.code }}</span>
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
        </div>
      </AeroGlassCard>
    </section>

    <!-- Painel de Debug ativável via Cheat Code DEVMODE (DEV e PRD) -->
    <footer v-if="cheats.showDebugPanel" class="dev-debug-footer">
      <StoryDebugPanel @start-story="emit('start-story')" />
    </footer>
  </div>
</template>

<style scoped>
/* ── Resumo Card ── */
.recap-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.recap-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: var(--lobby-pill-accent-radius, 999px);
  background: var(--lobby-pill-accent-bg);
  border: 1px solid var(--lobby-pill-accent-border);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--lobby-pill-accent-color);
}

.recap-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recap-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.recap-row dt {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--lobby-text-muted, #475569);
}

.recap-row dd {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.3;
  color: var(--lobby-text-secondary, #334155);
}

.recap-row dd.is-highlight {
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
}

/* ── Banner Pós-5 Chamados (Grind Liberado) ── */
.grind-banner-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.grind-banner-top {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--lobby-accent, #0284c7);
  font-size: 0.94rem;
}

.grind-banner-desc {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.38;
  color: var(--lobby-text-secondary, #334155);
}

/* ── Timeline de Pontos da História ── */
.chapters-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--lobby-text-secondary, #334155);
}

.chapters-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.chapter-card {
  width: 100%;
  min-height: 58px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  border-radius: 15px;
}

.chapter-card.is-available {
  opacity: 0.88;
}

.chapter-card.is-locked {
  opacity: 0.56;
  cursor: not-allowed;
}

.chapter-status {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--lobby-status-circle-bg);
  color: var(--lobby-text-muted, #475569);
  border: 1px solid var(--lobby-status-circle-border);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
}

.chapter-card.is-done .chapter-status {
  background: var(--lobby-status-done-bg);
  border-color: var(--lobby-status-done-border);
  color: var(--lobby-status-done-color);
}

.chapter-card.is-current .chapter-status {
  background: var(--lobby-badge-primary-bg);
  border-color: var(--lobby-status-current-border);
  color: var(--lobby-badge-color, #ffffff);
  box-shadow: var(--lobby-badge-primary-shadow);
}

.chapter-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.chapter-eyebrow {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--lobby-text-muted, #475569);
}

.chapter-card.is-current .chapter-eyebrow {
  color: var(--lobby-accent, #0284c7);
}

.chapter-title {
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--lobby-text-primary, #0f172a);
  overflow-wrap: anywhere;
}

.chapter-right {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chapter-current-pill {
  padding: 3px 8px;
  border-radius: var(--lobby-pill-accent-radius, 999px);
  background: var(--lobby-pill-accent-bg);
  border: 1px solid var(--lobby-pill-accent-border);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--lobby-pill-accent-color);
}

.chapter-meta {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--lobby-text-muted, #475569);
  white-space: nowrap;
}

.chapter-arrow {
  font-size: 1.2rem;
  line-height: 1;
  color: var(--lobby-text-muted, #475569);
}

/* ── Reset Seguro + Cheat Codes Discretos ── */
.reset-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 4px;
}

.footer-links-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.story-feedback {
  margin: 0;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--lobby-feedback-bg);
  border: 1px solid var(--lobby-feedback-border);
  color: var(--lobby-feedback-color);
  font-size: 0.84rem;
  font-weight: 700;
  text-align: center;
}

.reset-confirm-card {
  border-color: rgba(239, 68, 68, 0.45);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reset-confirm-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--lobby-danger-title-color);
}

.reset-confirm-message {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.38;
  color: var(--lobby-text-secondary, #334155);
}

.reset-confirm-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.btn-reset-flex {
  flex: 1;
}

.cheat-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cheat-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cheat-label {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--lobby-text-muted, #475569);
}

.cheat-input-row {
  display: flex;
  gap: 6px;
}

.cheat-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--lobby-surface-soft-border, rgba(148, 163, 184, 0.4));
  background: var(--lobby-surface-soft-bg, rgba(255, 255, 255, 0.75));
  color: var(--lobby-text-primary, #0f172a);
  font-family: var(--font-mono);
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.cheat-apply-btn {
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  border: 1px solid var(--lobby-pill-accent-border, rgba(2, 132, 199, 0.4));
  background: var(--lobby-badge-primary-bg, #0284c7);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.cheat-feedback {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 700;
  color: #059669;
}

.cheat-feedback.is-error {
  color: #dc2626;
}

.active-cheats-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.active-cheats-label {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--lobby-text-muted, #475569);
}

.active-cheats-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cheat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba(245, 158, 11, 0.5);
  background: rgba(245, 158, 11, 0.16);
  color: #b45309;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

:global([data-lobby-theme="tech-no-logic"]) .cheat-chip {
  color: #fde047;
}

.dev-debug-footer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--lobby-divider-color);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
