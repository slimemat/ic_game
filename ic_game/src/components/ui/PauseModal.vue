<template>
  <Transition name="pause-modal">
    <div v-if="isOpen" class="modal-overlay" @click.self="handleResume">
      <!-- ── Pílula Frutiger Aero Fixa no Topo da Tela ── -->
      <div
        v-if="clockDay > 0 && clockTime"
        class="pause-workday-pill"
        :class="[`is-${clockPeriod}`, { 'is-tech-theme': isTechTheme }]"
      >
        <AppIcon name="clock" :size="14" />
        <span class="pause-workday-time">
          {{ animatedClockTime }}
        </span>
        <span class="pause-workday-sep" aria-hidden="true">·</span>
        <span class="pause-workday-period">
          {{ animatedClockPeriod }}
        </span>
      </div>

      <div
        class="pause-card"
        :class="themeClassName"
        :style="customThemeStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('global.modals.pause_title')"
      >
        <!-- ── Barra Superior Estilo Frutiger Aero OS / Janela ── -->
        <header class="card-header">
          <div class="window-controls" aria-hidden="true">
            <span
              class="dot dot-red"
              @click="handleResume"
              title="Fechar / Continuar"
            ></span>
            <span class="dot dot-yellow"></span>
            <span class="dot dot-green"></span>
          </div>
          <div class="window-title">
            {{ $t("global.modals.pause_window_title") }}
          </div>
        </header>

        <!-- ── Corpo do Memorando / Ficha de Escritório ── -->
        <div class="card-body">
          <!-- ── Sprite / Ícone Central de Pausa (Foco Visual Principal - 76px) ── -->
          <button
            type="button"
            class="pause-sprite-wrapper pause-sprite-trigger"
            :class="{ 'is-resuming': isResuming }"
            :aria-label="$t('global.buttons.continue')"
            @click="handleResume"
          >
            <slot name="sprite">
              <img
                v-if="spriteSrc"
                :src="spriteSrc"
                alt="Pause"
                class="pause-custom-sprite"
              />
              <span v-else class="pause-icon-morph" aria-hidden="true">
                <svg
                  class="pause-icon pause-icon--pause"
                  viewBox="0 0 64 64"
                  fill="none"
                >
                  <!-- Barra esquerda desenhada à caneta -->
                  <path
                    d="M17.5 11.2C20.2 10.7 23.8 10.9 25.4 12.1C26.1 21.8 25.7 39.4 25.9 51.8C23.1 52.8 19.3 52.6 17.2 51.7C16.8 39.5 17.3 22.9 17.5 11.2Z"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M18.4 12.6C21.1 12.1 23.9 12.4 24.8 13.1M18.3 22.4L24.7 19.8M18.1 31.2L24.9 28.4M18 40.3L24.8 37.5M18.2 48.8L24.6 46.2"
                    stroke="currentColor"
                    stroke-width="1.45"
                    stroke-linecap="round"
                    opacity="0.72"
                  />
                  <!-- Barra direita desenhada à caneta -->
                  <path
                    d="M38.4 11.6C41.2 11.1 44.7 11.2 46.6 12.4C47.1 23.2 46.7 39.8 46.8 51.6C44.1 52.5 40.3 52.7 38.2 51.5C37.9 39.1 38.3 23.1 38.4 11.6Z"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M39.3 13.1C42.1 12.6 44.9 12.8 45.7 13.5M39.2 22.8L45.6 20.1M39 31.7L45.8 28.9M39.1 40.7L45.7 38M39.2 49.1L45.5 46.6"
                    stroke="currentColor"
                    stroke-width="1.45"
                    stroke-linecap="round"
                    opacity="0.72"
                  />
                </svg>
                <svg
                  class="pause-icon pause-icon--play"
                  viewBox="0 0 64 64"
                  fill="none"
                >
                  <!-- Play desenhado à caneta -->
                  <path
                    d="M19.2 11.8C29.8 17.5 41.2 24.4 51.4 31.6C41.1 38.7 29.7 45.6 19.1 52.2C18.5 39.4 18.8 24.7 19.2 11.8Z"
                    stroke="currentColor"
                    stroke-width="2.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M20.2 13.4C30.3 18.9 40.9 25.3 49.6 31.5M19.8 23.5L32.4 19.4M19.6 31.8L41.8 26.2M19.7 40.1L41.2 35.6M19.9 48.2L30.8 44.8"
                    stroke="currentColor"
                    stroke-width="1.45"
                    stroke-linecap="round"
                    opacity="0.72"
                  />
                </svg>
              </span>
            </slot>
          </button>

          <!-- Textos compactos com foco reduzido para priorizar o reconhecimento visual imediato -->
          <h2 class="modal-title">
            {{ title || $t("global.modals.pause_title") }}
          </h2>

          <!-- Frase sutil de memorando / sistema (abaixo do título) -->
          <div v-if="currentMemo" class="pause-eyebrow">{{ currentMemo }}</div>

          <p v-if="description" class="modal-description">
            {{ description }}
          </p>

          <!-- Ações do Modal com Hierarquia de Botões Mobile-First -->
          <div class="modal-actions">
            <slot name="actions">
              <!-- Ação Primária: Continuar -->
              <button
                type="button"
                @click="handleResume"
                class="btn-tactile btn-tactile--primary btn-tactile--lg btn-tactile--block"
                autofocus
              >
                <span>{{ $t("global.buttons.continue") }}</span>
              </button>

              <!-- Ações específicas injetadas pelo jogo atual -->
              <slot name="game-actions" />

              <!-- Linha utilitária: Reiniciar (esq) + Configurações (dir) com foco nos ícones -->
              <div v-if="showRestart || showSettings" class="pause-utility-row">
                <button
                  v-if="showRestart"
                  type="button"
                  @click="$emit('restart')"
                  class="btn-tactile btn-tactile--secondary pause-utility-btn"
                >
                  <AppIcon name="reset" :size="22" />
                  <span class="pause-utility-label">
                    {{ restartLabel || $t("global.buttons.restart_level") }}
                  </span>
                </button>

                <button
                  v-if="showSettings"
                  type="button"
                  @click="isSettingsOpen = true"
                  class="btn-tactile btn-tactile--secondary pause-utility-btn"
                >
                  <AppIcon name="settings" :size="22" />
                  <span class="pause-utility-label">
                    {{ $t("global.buttons.settings") }}
                  </span>
                </button>
              </div>

              <!-- Ação Terciária / Escape Seguro: Voltar ao Menu / Sair -->
              <button
                type="button"
                @click="$emit('quit')"
                class="btn-tactile btn-tactile--danger-soft btn-tactile--block"
              >
                <span>
                  {{ quitLabel || $t("global.buttons.back_to_menu") }}
                </span>
              </button>
            </slot>
          </div>
        </div>
      </div>

      <SettingsModal
        v-if="isSettingsOpen"
        surface="os"
        :game-section-title="gameSettingsTitle"
        @close="closeSettings"
      >
        <template v-if="$slots['game-settings']" #game-settings>
          <slot
            name="game-settings"
            :close-settings="closeSettings"
            :close-pause="() => $emit('resume')"
          />
        </template>
        <template v-if="$slots['game-actions-settings']" #game-actions>
          <slot
            name="game-actions-settings"
            :close-settings="closeSettings"
            :close-pause="() => $emit('resume')"
          />
        </template>
      </SettingsModal>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useI18n } from "vue-i18n";
import ptBR from "../../locales/pt-BR.json";
import { useSettingsStore } from "../../stores/settings";
import SettingsModal from "./SettingsModal.vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  /** Caminho ou URL de um sprite personalizado para a pausa (opcional) */
  spriteSrc: {
    type: String,
    default: "",
  },
  title: {
    type: String,
    default: "",
  },
  description: {
    type: String,
    default: "",
  },
  showRestart: {
    type: Boolean,
    default: true,
  },
  showSettings: {
    type: Boolean,
    default: true,
  },
  gameSettingsTitle: {
    type: String,
    default: "",
  },
  restartLabel: {
    type: String,
    default: "",
  },
  quitLabel: {
    type: String,
    default: "",
  },
  /**
   * Identificador do tema ('default', 'purple', 'taskGiver02', 'drHelena', etc.)
   * ou objeto com custom tokens { accent, glow, hover }.
   */
  theme: {
    type: [String, Object],
    default: "default",
  },
  clockDay: {
    type: Number,
    default: 0,
  },
  clockTime: {
    type: String,
    default: "",
  },
  clockPeriod: {
    type: String,
    default: "morning",
  },
});

const emit = defineEmits(["resume", "restart", "quit"]);

const { t, tm } = useI18n();
const settings = useSettingsStore();
const isSettingsOpen = ref(false);
const isResuming = ref(false);
let resumeTimeout = null;

const isTechTheme = computed(() => settings.uiThemeId === "tech-no-logic");

const rawClockTime = computed(() =>
  props.clockDay > 0 && props.clockTime
    ? t("story.workday.clock_badge", {
        day: props.clockDay,
        time: props.clockTime,
      })
    : "",
);
const rawClockPeriod = computed(() =>
  props.clockDay > 0 && props.clockTime
    ? t(`story.workday.periods.${props.clockPeriod}`)
    : "",
);

const SCRAMBLE_CHARS = "!<>-_\\/[]{}—=+*^?#";
const animatedClockTime = ref("");
const animatedClockPeriod = ref("");
let clockScrambleInterval = null;

function stopClockScramble() {
  if (clockScrambleInterval !== null) {
    clearInterval(clockScrambleInterval);
    clockScrambleInterval = null;
  }
}

function prefersReducedMotion() {
  if (settings.reducedMotion) return true;
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function randomChars(text) {
  return Array.from(text)
    .map((ch) =>
      ch === " "
        ? " "
        : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
    )
    .join("");
}

function scrambleStep(text, progress) {
  const chars = Array.from(text);
  const revealed = Math.floor(progress * chars.length);
  const tail = chars
    .slice(revealed)
    .map((ch) =>
      ch === " "
        ? " "
        : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
    )
    .join("");
  return chars.slice(0, revealed).join("") + tail;
}

function animateClockPill() {
  stopClockScramble();
  const timeText = rawClockTime.value;
  const periodText = rawClockPeriod.value;

  if (!timeText || !isTechTheme.value || prefersReducedMotion()) {
    animatedClockTime.value = timeText;
    animatedClockPeriod.value = periodText;
    return;
  }

  const duration = 1200;
  const interval = 35;
  const startTime = Date.now();

  animatedClockTime.value = randomChars(timeText);
  animatedClockPeriod.value = randomChars(periodText);

  clockScrambleInterval = setInterval(() => {
    const progress = Math.min((Date.now() - startTime) / duration, 1);
    animatedClockTime.value = scrambleStep(timeText, progress);
    animatedClockPeriod.value = scrambleStep(periodText, progress);

    if (progress >= 1) {
      stopClockScramble();
      animatedClockTime.value = timeText;
      animatedClockPeriod.value = periodText;
    }
  }, interval);
}

function clearResumeTimeout() {
  if (resumeTimeout !== null) {
    clearTimeout(resumeTimeout);
    resumeTimeout = null;
  }
}

function handleResume() {
  if (isResuming.value) return;
  if (prefersReducedMotion()) {
    emit("resume");
    return;
  }
  isResuming.value = true;
  clearResumeTimeout();
  resumeTimeout = setTimeout(() => {
    resumeTimeout = null;
    emit("resume");
  }, 110);
}

function closeSettings() {
  isSettingsOpen.value = false;
}

// Obtém as frases diretamente do locale pt-BR.json sem hardcode
const DEFAULT_MEMOS = ptBR.global?.modals?.pause_memos || [];

const currentMemo = ref(DEFAULT_MEMOS[0] || "");

function pickRandomMemo() {
  try {
    const memos = tm("global.modals.pause_memos");
    const list =
      Array.isArray(memos) && memos.length > 0 ? memos : DEFAULT_MEMOS;
    if (list.length > 0) {
      const randomIndex = Math.floor(Math.random() * list.length);
      currentMemo.value = list[randomIndex];
    }
  } catch {
    if (DEFAULT_MEMOS.length > 0) {
      currentMemo.value =
        DEFAULT_MEMOS[Math.floor(Math.random() * DEFAULT_MEMOS.length)];
    }
  }
}

function handleKeydown(event) {
  if (!props.isOpen || isSettingsOpen.value) return;
  if (
    typeof document !== "undefined" &&
    document.querySelector('[role="alertdialog"]')
  ) {
    return;
  }
  if (event.key === "Escape") {
    handleResume();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  stopClockScramble();
  clearResumeTimeout();
});

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      isResuming.value = false;
      clearResumeTimeout();
      pickRandomMemo();
      animateClockPill();
    } else {
      isSettingsOpen.value = false;
      stopClockScramble();
      clearResumeTimeout();
    }
  },
  { immediate: true },
);

watch([rawClockTime, rawClockPeriod, isTechTheme], () => {
  if (props.isOpen) {
    animateClockPill();
  }
});

// Mapas de temas conhecidos (SOLID / Open for extension)
const THEME_PRESETS = {
  default: "theme-default",
  sky: "theme-default",
  drHelena: "theme-default",
  purple: "theme-purple",
  taskGiver02: "theme-purple",
  green: "theme-green",
};

const themeClassName = computed(() => {
  if (typeof props.theme === "string") {
    return THEME_PRESETS[props.theme] || "theme-default";
  }
  return "theme-custom";
});

const customThemeStyle = computed(() => {
  if (typeof props.theme === "object" && props.theme !== null) {
    return {
      "--theme-accent": props.theme.accent || props.theme.optionBorderActive,
      "--theme-accent-glow": props.theme.glow || "rgba(14, 165, 233, 0.35)",
    };
  }
  return {};
});
</script>

<style scoped>
/* ── Overlay Escuro com Desfoque Frutiger Aero ── */
.modal-overlay {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(16, 24, 32, 0.72);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  padding: 16px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

/* ── Cartão do Memorando / Janela Frutiger Aero (Mobile-First) ── */
.pause-card {
  --theme-accent: var(--os-card-border-accent, #0ea5e9);
  --theme-accent-hover: #0284c7;
  --theme-accent-glow: rgba(14, 165, 233, 0.35);
  --theme-accent-subtle: rgba(14, 165, 233, 0.12);

  position: relative;
  width: 100%;
  max-width: 380px;
  max-height: 92vh;
  background-color: var(--os-paper-bg, #f8fafc);
  /* Textura de papel pautado corporativo */
  background-image: linear-gradient(
    transparent,
    transparent 27px,
    var(--os-paper-line, rgba(168, 188, 194, 0.22)) 27px,
    var(--os-paper-line, rgba(168, 188, 194, 0.22)) 28px
  );
  background-size: 100% 28px;
  border-radius: 14px;
  border-left: 5px solid var(--theme-accent);
  box-shadow:
    0 20px 45px -10px rgba(0, 0, 0, 0.5),
    0 0 0 1px var(--os-window-border, rgba(255, 255, 255, 0.35));
  overflow: visible;
  font-family: var(--font-main);
  display: flex;
  flex-direction: column;
}

/* Variantes de Tema (SOLID & DRY) */
.pause-card.theme-purple {
  --theme-accent: #8b5cf6;
  --theme-accent-hover: #7c3aed;
  --theme-accent-glow: rgba(139, 92, 246, 0.38);
  --theme-accent-subtle: rgba(139, 92, 246, 0.14);
}

.pause-card.theme-green {
  --theme-accent: #10b981;
  --theme-accent-hover: #059669;
  --theme-accent-glow: rgba(16, 185, 129, 0.38);
  --theme-accent-subtle: rgba(16, 185, 129, 0.14);
}

/* ── Cabeçalho Frutiger Aero OS Window ── */
.card-header {
  height: 38px;
  background: var(
    --os-window-bar-gloss,
    linear-gradient(
      to bottom,
      rgba(255, 255, 255, 0.98) 0%,
      rgba(235, 240, 246, 0.92) 50%,
      rgba(220, 228, 236, 0.95) 100%
    )
  );
  border-top-left-radius: 9px;
  border-top-right-radius: 14px;
  border-bottom: 1px solid var(--os-window-bar-border, rgba(0, 0, 0, 0.08));
  display: flex;
  align-items: center;
  padding: 0 14px;
  position: relative;
  flex-shrink: 0;
}

.window-controls {
  display: flex;
  gap: 7px;
  align-items: center;
}

.dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  box-shadow:
    inset 0 1px 2px rgba(255, 255, 255, 0.8),
    inset 0 -1px 2px rgba(0, 0, 0, 0.25),
    0 1px 2px rgba(0, 0, 0, 0.12);
  cursor: pointer;
  transition: transform 0.15s ease;
}

.dot:hover {
  transform: scale(1.15);
}

.dot-red {
  background: radial-gradient(circle at 35% 35%, #ff766e, #e0443e);
  border: 1px solid #d32f2f;
}
.dot-yellow {
  background: radial-gradient(circle at 35% 35%, #ffcf48, #dea123);
  border: 1px solid #c98c1d;
}
.dot-green {
  background: radial-gradient(circle at 35% 35%, #44e05b, #1aab29);
  border: 1px solid #148d21;
}

.window-title {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--os-window-title-color, #334155);
  text-shadow: var(--os-window-title-shadow, 0 1px 0 rgba(255, 255, 255, 0.9));
  letter-spacing: 0.04em;
  white-space: nowrap;
  pointer-events: none;
}

/* ── Pílula Frutiger Aero Fixa no Topo da Tela ── */
.pause-workday-pill {
  position: fixed;
  top: max(16px, env(safe-area-inset-top, 16px));
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 15px;
  max-width: calc(100vw - 32px);
  border-radius: 999px;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.9) 0%,
    rgba(224, 242, 254, 0.78) 52%,
    rgba(186, 230, 253, 0.82) 100%
  );
  border: 1.5px solid var(--aero-glass-border, rgba(255, 255, 255, 0.92));
  box-shadow:
    0 10px 26px rgba(14, 74, 110, 0.22),
    0 2px 6px rgba(14, 74, 110, 0.12),
    var(--aero-glass-highlight, inset 0 1px 0 rgba(255, 255, 255, 0.98)),
    inset 0 -1px 0 rgba(14, 165, 233, 0.25);
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  color: var(--aero-text-primary, #0f172a);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
}

.pause-workday-sep {
  opacity: 0.45;
  color: var(--aero-accent, #0284c7);
}

.pause-workday-period {
  color: var(--aero-accent, #0284c7);
  text-transform: uppercase;
  font-size: 0.68rem;
  letter-spacing: 0.05em;
}

.pause-workday-pill.is-overtime {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.9) 0%,
    rgba(237, 233, 254, 0.8) 52%,
    rgba(221, 214, 254, 0.84) 100%
  );
  border-color: rgba(221, 214, 254, 0.95);
  color: #2e1065;
}

.pause-workday-pill.is-overtime .pause-workday-sep,
.pause-workday-pill.is-overtime .pause-workday-period {
  color: #6d28d9;
}

.pause-workday-pill.is-tech-theme,
:global([data-ui-theme="tech-no-logic"]) .pause-workday-pill {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 32, 0.92) 0%,
    rgba(14, 14, 18, 0.9) 100%
  );
  border-color: rgba(255, 255, 255, 0.22);
  box-shadow:
    0 10px 26px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  color: #f4f4f4;
}

.pause-workday-pill.is-tech-theme .pause-workday-sep,
:global([data-ui-theme="tech-no-logic"]) .pause-workday-sep {
  color: #a1a1aa;
}

.pause-workday-pill.is-tech-theme .pause-workday-period,
:global([data-ui-theme="tech-no-logic"]) .pause-workday-period {
  color: #12f423;
}

.pause-workday-pill.is-tech-theme.is-overtime,
:global([data-ui-theme="tech-no-logic"]) .pause-workday-pill.is-overtime {
  background: linear-gradient(
    180deg,
    rgba(38, 20, 58, 0.92) 0%,
    rgba(20, 10, 32, 0.9) 100%
  );
  border-color: rgba(192, 132, 252, 0.45);
  color: #f3e8ff;
}

.pause-workday-pill.is-tech-theme.is-overtime .pause-workday-sep,
.pause-workday-pill.is-tech-theme.is-overtime .pause-workday-period,
:global([data-ui-theme="tech-no-logic"])
  .pause-workday-pill.is-overtime
  .pause-workday-sep,
:global([data-ui-theme="tech-no-logic"])
  .pause-workday-pill.is-overtime
  .pause-workday-period {
  color: #c084fc;
}

/* ── Corpo do Memorando ── */
.card-body {
  padding: 1.2rem 1.4rem 1.5rem;
  text-align: center;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* ── Container do Sprite Central de Pausa (Foco Visual) ── */
.pause-sprite-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0.2rem auto 0.6rem;
  width: 76px;
  height: 76px;
}

.pause-custom-sprite {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
  image-rendering: -moz-crisp-edges;
  image-rendering: crisp-edges;
  filter: drop-shadow(0 6px 12px var(--theme-accent-subtle));
}

.pause-sprite-trigger {
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  border-radius: 12px;
  transition: transform 0.12s ease;
}

.pause-sprite-trigger:hover {
  transform: scale(1.05);
}

.pause-sprite-trigger:active {
  transform: scale(0.95);
}

.pause-sprite-trigger:focus-visible {
  outline: 2px solid var(--theme-accent);
  outline-offset: 4px;
}

.pause-icon-morph {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}

.pause-icon {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--theme-accent);
  transition:
    opacity 0.1s ease,
    transform 0.1s ease;
}

.pause-icon--play {
  opacity: 0;
  transform: scale(0.72) rotate(-8deg);
}

.pause-sprite-trigger.is-resuming .pause-icon--pause {
  opacity: 0;
  transform: scale(0.78) rotate(6deg);
}

.pause-sprite-trigger.is-resuming .pause-icon--play {
  opacity: 1;
  transform: scale(1.04) rotate(0deg);
}

/* Título e descrição enxutos (menos carga cognitiva de texto) */
.modal-title {
  margin: 0 0 0.25rem 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--os-text-primary, #334155);
  letter-spacing: -0.01em;
  line-height: 1.2;
}

/* Frase sutil de memorando (abaixo do título) */
.pause-eyebrow {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  color: var(--theme-accent);
  letter-spacing: 0.08em;
  margin-bottom: 0.35rem;
  text-transform: uppercase;
  opacity: 0.85;
}

.modal-description {
  margin: 0 0 1.1rem 0;
  font-size: 0.82rem;
  color: var(--os-text-muted, #64748b);
  font-family: var(--font-mono);
  line-height: 1.3;
}

/* ── Ações do Modal (Mobile-First) ── */
.modal-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pause-utility-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
}

.pause-utility-btn {
  flex-direction: column;
  gap: 5px;
  padding: 10px 8px;
  min-height: 62px;
}

.pause-utility-label {
  font-size: 0.76rem;
  font-weight: 700;
  line-height: 1.15;
}

/* ── Transições de Entrada e Saída do Modal ── */
.pause-modal-enter-active {
  transition:
    opacity 0.18s ease-out,
    backdrop-filter 0.2s ease-out,
    -webkit-backdrop-filter 0.2s ease-out;
}

.pause-modal-leave-active {
  transition:
    opacity 0.18s ease-in 0.12s,
    backdrop-filter 0.18s ease-in 0.12s,
    -webkit-backdrop-filter 0.18s ease-in 0.12s;
}

.pause-modal-enter-active .pause-card {
  transition:
    transform 0.25s cubic-bezier(0.16, 1, 0.3, 1) 0.04s,
    opacity 0.2s ease-out 0.04s;
}

.pause-modal-leave-active .pause-card {
  transition:
    transform 0.15s cubic-bezier(0.4, 0, 1, 1),
    opacity 0.15s ease-in;
}

.pause-modal-enter-active .pause-workday-pill {
  transition:
    transform 0.22s cubic-bezier(0.16, 1, 0.3, 1) 0.04s,
    opacity 0.2s ease-out 0.04s;
}

.pause-modal-leave-active .pause-workday-pill {
  transition:
    transform 0.14s ease-in,
    opacity 0.14s ease-in;
}

.pause-modal-enter-from,
.pause-modal-leave-to {
  opacity: 0;
  backdrop-filter: blur(0px);
  -webkit-backdrop-filter: blur(0px);
}

.pause-modal-enter-from .pause-card,
.pause-modal-leave-to .pause-card {
  transform: scale(0.93) translateY(8px);
  opacity: 0;
}

.pause-modal-enter-from .pause-workday-pill,
.pause-modal-leave-to .pause-workday-pill {
  transform: translateX(-50%) translateY(-6px);
  opacity: 0;
}

/* ── Ajustes para Telas Pequenas / Mobile ── */
@media (max-width: 420px) {
  .pause-card {
    border-radius: 12px;
  }
  .card-body {
    padding: 1rem 1rem 1.3rem;
  }
  .pause-sprite-wrapper {
    width: 68px;
    height: 68px;
  }
}
</style>
