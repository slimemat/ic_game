<script setup>
import AppIcon from "../ui/AppIcon.vue";

defineProps({
  show: { type: Boolean, default: false },
});

const emit = defineEmits(["accept", "dismiss"]);
</script>

<template>
  <Transition name="career-offer-fade">
    <div
      v-if="show"
      class="career-offer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-offer-title"
    >
      <div class="os-window-chrome career-offer-window">
        <header class="os-window-bar">
          <div class="os-window-dots" aria-hidden="true">
            <span class="os-dot os-dot--red" />
            <span class="os-dot os-dot--yellow" />
            <span class="os-dot os-dot--green" />
          </div>
          <span class="os-window-bar-title">
            {{ $t("story.career_offer.window_title") }}
          </span>
        </header>

        <div class="career-offer-body">
          <div class="career-offer-badge">
            <AppIcon name="code" :size="16" />
            <span>{{ $t("story.career_offer.badge") }}</span>
          </div>

          <h2 id="career-offer-title" class="career-offer-title">
            {{ $t("story.career_offer.title") }}
          </h2>

          <p class="career-offer-subtitle">
            {{ $t("story.career_offer.description") }}
          </p>

          <div class="career-offer-note">
            <AppIcon name="info" :size="15" />
            <span>{{ $t("story.career_offer.focus_note") }}</span>
          </div>

          <div class="career-offer-actions">
            <button
              type="button"
              class="btn-tactile btn-tactile--primary btn-tactile--lg btn-tactile--block"
              @click="emit('accept')"
            >
              {{ $t("story.career_offer.accept_btn") }}
            </button>
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary btn-tactile--block"
              @click="emit('dismiss')"
            >
              {{ $t("story.career_offer.later_btn") }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.career-offer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(16px, env(safe-area-inset-top)) 16px
    max(16px, env(safe-area-inset-bottom));
  background: var(--overlay-scrim, rgba(15, 23, 42, 0.72));
  backdrop-filter: blur(8px);
}

.career-offer-window {
  width: min(460px, 100%);
  max-height: 92dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.career-offer-body {
  padding: 20px 18px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--os-window-body-bg, #ffffff);
  color: var(--os-text-primary, #0f172a);
  overflow-y: auto;
}

.career-offer-badge {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: rgba(14, 165, 233, 0.14);
  color: #0284c7;
  border: 1px solid rgba(14, 165, 233, 0.3);
}

:global([data-ui-theme="tech-no-logic"]) .career-offer-badge {
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
  border-color: rgba(34, 197, 94, 0.3);
}

.career-offer-title {
  margin: 0;
  font-size: 1.2rem;
  line-height: 1.3;
  font-weight: 800;
  color: var(--os-text-primary, #0f172a);
}

.career-offer-subtitle {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--os-text-secondary, #334155);
}

.career-offer-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.82rem;
  line-height: 1.4;
  background: var(--os-surface-subtle, #f1f5f9);
  border: 1px solid var(--os-divider, rgba(148, 163, 184, 0.28));
  color: var(--os-text-secondary, #334155);
}

.career-offer-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.career-offer-fade-enter-active,
.career-offer-fade-leave-active {
  transition: opacity 0.22s ease;
}

.career-offer-fade-enter-from,
.career-offer-fade-leave-to {
  opacity: 0;
}
</style>
