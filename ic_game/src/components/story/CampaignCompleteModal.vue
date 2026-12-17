<script setup>
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useProgressionStore } from "../../stores/progression";
import AppIcon from "../ui/AppIcon.vue";

defineProps({
  isOpen: { type: Boolean, default: false },
});

const emit = defineEmits(["go-challenges", "go-lobby", "reset"]);

const { t } = useI18n();
const progression = useProgressionStore();
const isConfirmingReset = ref(false);

const nextRankTitle = computed(() =>
  progression.nextRank
    ? t(progression.nextRank.titleKey)
    : t(progression.currentRank.titleKey),
);
</script>

<template>
  <div
    v-if="isOpen"
    class="campaign-overlay"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('story.campaignComplete.title')"
  >
    <div class="campaign-backdrop"></div>

    <article class="campaign-window os-window-chrome">
      <header class="os-window-bar">
        <div class="os-window-dots" aria-hidden="true">
          <span class="os-dot os-dot--red"></span>
          <span class="os-dot os-dot--yellow"></span>
          <span class="os-dot os-dot--green"></span>
        </div>
        <span class="os-window-bar-title">
          {{ $t("story.campaignComplete.window_title") }}
        </span>
      </header>

      <div class="campaign-body">
        <span class="eyebrow-pill">
          <AppIcon name="sparkles" :size="14" />
          <span>{{ $t("story.campaignComplete.eyebrow") }}</span>
        </span>

        <h2 class="campaign-title">
          {{ $t("story.campaignComplete.title") }}
        </h2>
        <p class="campaign-subtitle">
          {{ $t("story.campaignComplete.subtitle") }}
        </p>

        <!-- Bloco 1: Grind Liberado -->
        <section class="grind-box">
          <div class="grind-box-header">
            <AppIcon name="challenges" :size="18" />
            <h3>{{ $t("story.campaignComplete.grind_title") }}</h3>
          </div>
          <p class="grind-box-desc">
            {{
              $t("story.campaignComplete.grind_desc", {
                rank: nextRankTitle,
              })
            }}
          </p>
          <div class="xp-meter">
            <div class="xp-track">
              <div
                class="xp-fill"
                :style="{ width: progression.rankProgressPercent + '%' }"
              ></div>
            </div>
            <p class="xp-caption">
              <template v-if="progression.nextRank">
                {{
                  $t("story.campaignComplete.grind_progress", {
                    xp: progression.totalXp,
                    remaining: progression.xpToNextRank,
                    rank: nextRankTitle,
                  })
                }}
              </template>
              <template v-else>
                {{
                  $t("story.campaignComplete.grind_reached", {
                    xp: progression.totalXp,
                    rank: nextRankTitle,
                  })
                }}
              </template>
            </p>
          </div>
        </section>

        <!-- Bloco 2: Fechamento Parcial -->
        <section class="partial-notice">
          <h3>{{ $t("story.campaignComplete.partial_notice_title") }}</h3>
          <p>{{ $t("story.campaignComplete.partial_notice_desc") }}</p>
        </section>

        <!-- Confirmação de Reset ou Ações Principais -->
        <div
          v-if="isConfirmingReset"
          class="reset-confirm-box"
          role="alertdialog"
        >
          <h4>{{ $t("story.campaignComplete.reset_confirm_title") }}</h4>
          <p>{{ $t("story.campaignComplete.reset_confirm_desc") }}</p>
          <div class="reset-confirm-actions">
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary btn-tactile--sm"
              @click="isConfirmingReset = false"
            >
              {{ $t("story.campaignComplete.reset_cancel") }}
            </button>
            <button
              type="button"
              class="btn-tactile btn-tactile--danger-soft btn-tactile--sm"
              @click="
                isConfirmingReset = false;
                emit('reset');
              "
            >
              {{ $t("story.campaignComplete.reset_confirm") }}
            </button>
          </div>
        </div>

        <div v-else class="campaign-actions">
          <button
            type="button"
            class="btn-tactile btn-tactile--primary btn-tactile--lg btn-tactile--block"
            @click="$emit('go-challenges')"
          >
            {{ $t("story.campaignComplete.btn_go_challenges") }} ➔
          </button>

          <button
            type="button"
            class="btn-tactile btn-tactile--secondary btn-tactile--block"
            @click="$emit('go-lobby')"
          >
            {{ $t("story.campaignComplete.btn_go_lobby") }}
          </button>

          <button
            type="button"
            class="btn-tactile btn-tactile--ghost btn-tactile--sm"
            @click="isConfirmingReset = true"
          >
            {{ $t("story.campaignComplete.btn_reset") }}
          </button>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.campaign-overlay {
  position: fixed;
  inset: 0;
  z-index: 1600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: var(--font-main);
}

.campaign-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.campaign-window {
  position: relative;
  z-index: 2;
  width: min(460px, 100%);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  background: var(--os-window-body-bg, #f8fafc);
  border-radius: 16px;
  border: 2px solid var(--os-window-border, #cbd5e1);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.campaign-body {
  padding: 18px 20px 22px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.eyebrow-pill {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.4);
  color: #047857;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
}

:global([data-ui-theme="tech-no-logic"]) .eyebrow-pill {
  color: #4ade80;
}

.campaign-title {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 800;
  line-height: 1.25;
  color: var(--os-text-primary, #0f172a);
}

.campaign-subtitle {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.45;
  color: var(--os-text-secondary, #334155);
}

.grind-box {
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--os-surface-subtle, rgba(56, 189, 248, 0.1));
  border: 1px solid var(--os-surface-subtle-border, #7dd3fc);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.grind-box-header {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--os-card-border-accent, #0369a1);
}

.grind-box-header h3 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 800;
}

.grind-box-desc {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.4;
  color: var(--os-text-secondary, #334155);
}

.xp-meter {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.xp-track {
  height: 9px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.28);
  overflow: hidden;
}

.xp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #0ea5e9 0%, #10b981 100%);
}

.xp-caption {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--os-text-muted, #475569);
}

.partial-notice {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--os-stats-bg, #ffffff);
  border: 1px solid var(--os-stats-border, #e2e8f0);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.partial-notice h3 {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 800;
  color: var(--os-text-primary, #0f172a);
}

.partial-notice p {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--os-text-muted, #475569);
}

.campaign-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 2px;
}

.reset-confirm-box {
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(239, 68, 68, 0.45);
  background: rgba(239, 68, 68, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.reset-confirm-box h4 {
  margin: 0;
  font-size: 0.92rem;
  color: #dc2626;
}

.reset-confirm-box p {
  margin: 0;
  font-size: 0.82rem;
  color: var(--os-text-secondary, #334155);
}

.reset-confirm-actions {
  display: flex;
  gap: 8px;
}

.reset-confirm-actions button {
  flex: 1;
}
</style>
