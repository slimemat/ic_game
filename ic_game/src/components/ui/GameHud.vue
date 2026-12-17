<script setup>
import PauseButton from "./PauseButton.vue";
import AppIcon from "./AppIcon.vue";

defineProps({
  stageLevel: {
    type: Number,
    required: true,
  },
  totalLevels: {
    type: Number,
    required: true,
  },
  levelLabel: {
    type: String,
    required: true,
  },
  progressPercent: {
    type: Number,
    required: true,
  },
  promptText: {
    type: String,
    default: "",
  },
  promptKey: {
    type: [String, Number],
    default: 0,
  },
  steps: {
    type: Array,
    default: null,
  },
  currentStepIndex: {
    type: Number,
    default: 0,
  },
  hasHint: {
    type: Boolean,
    default: false,
  },
  isHintOpen: {
    type: Boolean,
    default: false,
  },
  shouldPulseHint: {
    type: Boolean,
    default: false,
  },
  hintAriaLabel: {
    type: String,
    default: "",
  },
  hintButtonLabel: {
    type: String,
    default: "",
  },
  clockText: {
    type: String,
    default: "",
  },
  clockPeriod: {
    type: String,
    default: "morning",
  },
});

defineEmits(["toggle-hint", "pause"]);
</script>

<template>
  <header class="game-hud" aria-live="polite">
    <div class="game-top-bar">
      <div class="game-progress-pill">
        <span class="progress-label">
          {{ levelLabel }} / {{ totalLevels }}
        </span>
        <div class="progress-track" aria-hidden="true">
          <div
            class="progress-fill"
            :style="{ width: `${progressPercent}%` }"
          ></div>
        </div>
      </div>

      <div class="game-top-actions">
        <div
          v-if="clockText"
          class="hud-clock-pill"
          :class="`is-${clockPeriod}`"
        >
          <AppIcon name="clock" :size="14" />
          <span class="hud-clock-text">{{ clockText }}</span>
        </div>

        <button
          v-if="hasHint"
          type="button"
          class="hint-toggle-btn"
          :class="{
            'is-open': isHintOpen,
            'is-pulsing': shouldPulseHint && !isHintOpen,
          }"
          :aria-expanded="isHintOpen"
          :aria-label="hintAriaLabel"
          @click="$emit('toggle-hint')"
        >
          <span class="hint-icon" aria-hidden="true">?</span>
          <span class="hint-btn-text">{{ hintButtonLabel }}</span>
        </button>

        <PauseButton @click="$emit('pause')" />
      </div>
    </div>

    <div class="game-prompt-card">
      <template v-if="steps">
        <ol class="game-steps-list" :key="promptKey">
          <li
            v-for="(step, idx) in steps"
            :key="idx"
            class="game-step-item"
            :class="{
              'is-done': idx < currentStepIndex,
              'is-active': idx === currentStepIndex,
              'is-pending': idx > currentStepIndex,
            }"
          >
            <span class="step-badge" aria-hidden="true">
              {{ idx < currentStepIndex ? "✓" : idx + 1 }}
            </span>
            <span class="step-text">{{ $t(step.promptKey) }}</span>
          </li>
        </ol>
      </template>
      <h1 v-else :key="promptKey" class="game-prompt-title">
        {{ promptText }}
      </h1>

      <slot name="prompt-extra"></slot>
    </div>
  </header>
</template>

<style scoped>
.game-hud {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  padding: 10px 14px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
  z-index: 40;
}

.game-top-bar {
  width: 100%;
  max-width: 680px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.game-progress-pill {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--hud-surface-bg, rgba(15, 23, 42, 0.78));
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--hud-border, rgba(148, 163, 184, 0.28));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
}

.progress-label {
  font-family: var(--font-main);
  font-size: clamp(0.8rem, 2.4vw, 0.92rem);
  font-weight: 700;
  color: var(--hud-text-muted, #e2e8f0);
  white-space: nowrap;
}

.progress-track {
  width: clamp(68px, 22vw, 130px);
  height: 8px;
  border-radius: 999px;
  background: var(--hud-progress-track, rgba(51, 65, 85, 0.85));
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(
    --hud-progress-fill,
    linear-gradient(90deg, #38bdf8, #0ea5e9)
  );
  transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.game-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.hud-clock-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--hud-surface-bg, rgba(15, 23, 42, 0.78));
  border: 1px solid var(--hud-border, rgba(148, 163, 184, 0.28));
  color: var(--hud-text, #f8fafc);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.hud-clock-pill.is-overtime {
  border-color: rgba(167, 139, 250, 0.6);
  color: #e9d5ff;
}

.hint-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--hud-border, rgba(148, 163, 184, 0.35));
  background: var(--hud-surface-bg, rgba(15, 23, 42, 0.78));
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--hud-text, #f8fafc);
  font-family: var(--font-main);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.hint-toggle-btn:hover {
  border-color: var(--hud-accent, #38bdf8);
  transform: translateY(-1px);
}

.hint-toggle-btn.is-open {
  background: var(--hud-step-active-bg, rgba(14, 165, 233, 0.25));
  border-color: var(--hud-accent, #38bdf8);
  color: var(--hud-text, #bae6fd);
}

.hint-toggle-btn.is-pulsing {
  border-color: #fbbf24;
  animation: hint-pulse 1.6s infinite ease-in-out;
}

.hint-icon {
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--hud-accent-bg, rgba(56, 189, 248, 0.22));
  color: var(--hud-accent, #38bdf8);
  font-weight: 700;
  font-size: 0.85rem;
}

.hint-toggle-btn.is-pulsing .hint-icon {
  background: rgba(251, 191, 36, 0.25);
  color: #fbbf24;
}

.game-prompt-card {
  width: 100%;
  max-width: min(94vw, 520px);
  padding: 10px 16px;
  border-radius: 14px;
  background: var(--hud-prompt-bg, rgba(15, 23, 42, 0.84));
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--hud-border, rgba(148, 163, 184, 0.28));
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
  pointer-events: auto;
}

.game-prompt-title {
  margin: 0;
  max-width: 34ch;
  font-family: var(--font-main);
  font-size: clamp(1.125rem, 3.5vw, 1.5rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--hud-text, #f8fafc);
}

.game-steps-list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.game-step-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid var(--hud-step-border, rgba(148, 163, 184, 0.2));
  background: var(--hud-step-bg, rgba(30, 41, 59, 0.55));
  font-family: var(--font-main);
  font-size: clamp(0.95rem, 3vw, 1.15rem);
  font-weight: 600;
  line-height: 1.25;
  text-align: left;
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease,
    opacity 0.25s ease,
    transform 0.25s ease;
}

.game-step-item.is-active {
  border-color: var(--hud-step-active-border, rgba(56, 189, 248, 0.65));
  background: var(--hud-step-active-bg, rgba(14, 165, 233, 0.16));
  color: var(--hud-text, #f8fafc);
  font-weight: 700;
}

.game-step-item.is-done {
  border-color: var(--hud-step-done-border, rgba(16, 185, 129, 0.65));
  background: var(--hud-step-done-bg, rgba(16, 185, 129, 0.18));
  color: var(--hud-step-done-color, #34d399);
}

.game-step-item.is-pending {
  opacity: 0.55;
  color: #94a3b8;
}

.step-badge {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 0.82rem;
  font-weight: 700;
  background: rgba(148, 163, 184, 0.2);
  color: var(--hud-text-muted, #cbd5e1);
}

.game-step-item.is-active .step-badge {
  background: var(--hud-accent, #38bdf8);
  color: #0f172a;
}

.game-step-item.is-done .step-badge {
  background: var(--hud-step-done-badge-bg, #10b981);
  color: var(--hud-step-done-badge-color, #064e3b);
}

.step-text {
  flex: 1;
}

@keyframes hint-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.45);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(251, 191, 36, 0);
  }
}

@media (max-width: 380px) {
  .hint-btn-text {
    display: none;
  }
  .hint-toggle-btn {
    padding: 0 10px;
  }
}
</style>
