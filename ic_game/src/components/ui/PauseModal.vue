<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="$emit('resume')">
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
            @click="$emit('resume')"
            title="Fechar / Continuar"
          ></span>
          <span class="dot dot-yellow"></span>
          <span class="dot dot-green"></span>
        </div>
        <div class="window-title">
          {{ $t("global.modals.pause_window_title") }}
        </div>
      </header>

      <!-- ── Barra Fixa de Dia e Horário do Expediente ── -->
      <div
        v-if="clockDay > 0 && clockTime"
        class="pause-workday-bar"
        :class="`is-${clockPeriod}`"
      >
        <span class="pause-workday-chip">
          <AppIcon name="clock" :size="14" />
          <span>
            {{
              $t("story.workday.clock_badge", {
                day: clockDay,
                time: clockTime,
              })
            }}
          </span>
        </span>
        <span class="pause-workday-period">
          {{ $t(`story.workday.periods.${clockPeriod}`) }}
        </span>
      </div>

      <!-- ── Corpo do Memorando / Ficha de Escritório ── -->
      <div class="card-body">
        <!-- ── Sprite Central de Pausa (Foco Visual Principal - 76px) ── -->
        <div class="pause-sprite-wrapper" aria-hidden="true">
          <slot name="sprite">
            <img
              v-if="spriteSrc"
              :src="spriteSrc"
              alt="Pause"
              class="pause-custom-sprite"
            />
            <div v-else class="pause-sprite-placeholder">
              <svg class="pause-icon" viewBox="0 0 24 24" fill="none">
                <rect
                  x="6"
                  y="4"
                  width="4"
                  height="16"
                  rx="1.75"
                  fill="currentColor"
                />
                <rect
                  x="14"
                  y="4"
                  width="4"
                  height="16"
                  rx="1.75"
                  fill="currentColor"
                />
              </svg>
            </div>
          </slot>
        </div>

        <!-- Frase sutil de memorando / sistema (menos intrusiva) -->
        <div v-if="currentMemo" class="pause-eyebrow">{{ currentMemo }}</div>

        <!-- Textos compactos com foco reduzido para priorizar o reconhecimento visual imediato -->
        <h2 class="modal-title">
          {{ title || $t("global.modals.pause_title") }}
        </h2>

        <p v-if="description" class="modal-description">
          {{ description }}
        </p>

        <!-- Ações do Modal com Hierarquia de Botões Mobile-First -->
        <div class="modal-actions">
          <slot name="actions">
            <!-- Ação Primária: Continuar -->
            <button
              type="button"
              @click="$emit('resume')"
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
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useI18n } from "vue-i18n";
import ptBR from "../../locales/pt-BR.json";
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

const { tm } = useI18n();
const isSettingsOpen = ref(false);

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
    emit("resume");
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
});

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      pickRandomMemo();
    } else {
      isSettingsOpen.value = false;
    }
  },
  { immediate: true },
);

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
  animation: overlay-fade 0.2s ease-out;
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
  animation: modal-pop 0.25s cubic-bezier(0.16, 1, 0.3, 1);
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

/* ── Barra Fixa de Dia e Horário do Expediente ── */
.pause-workday-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 14px;
  background: var(--os-stats-bg, rgba(255, 255, 255, 0.85));
  border-bottom: 1px solid var(--os-window-bar-border, rgba(0, 0, 0, 0.08));
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  flex-shrink: 0;
}

.pause-workday-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--os-text-primary, #0f172a);
}

.pause-workday-period {
  color: var(--theme-accent, #0369a1);
  text-transform: uppercase;
  font-size: 0.68rem;
  letter-spacing: 0.04em;
}

.pause-workday-bar.is-overtime {
  background: rgba(88, 28, 135, 0.12);
  border-bottom-color: rgba(167, 139, 250, 0.45);
}

.pause-workday-bar.is-overtime .pause-workday-period {
  color: #7c3aed;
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

.pause-sprite-placeholder {
  width: 100%;
  height: 100%;
  border-radius: 18px;
  background: var(
    --os-placeholder-bg,
    linear-gradient(
      145deg,
      #ffffff 0%,
      rgba(255, 255, 255, 0.9) 40%,
      #e2e8f0 100%
    )
  );
  border: 1.5px solid var(--os-placeholder-border, rgba(255, 255, 255, 0.95));
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--theme-accent);
  box-shadow:
    0 8px 22px var(--theme-accent-glow),
    0 2px 5px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease;
}

.pause-icon {
  width: 32px;
  height: 32px;
  filter: drop-shadow(0 2px 4px var(--theme-accent-glow));
}

/* Frase sutil de memorando */
.pause-eyebrow {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  color: var(--theme-accent);
  letter-spacing: 0.08em;
  margin-bottom: 0.2rem;
  text-transform: uppercase;
  opacity: 0.85;
}

/* Título e descrição enxutos (menos carga cognitiva de texto) */
.modal-title {
  margin: 0 0 0.2rem 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--os-text-primary, #334155);
  letter-spacing: -0.01em;
  line-height: 1.2;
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

/* ── Animações ── */
@keyframes overlay-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes modal-pop {
  from {
    transform: scale(0.93) translateY(8px);
    opacity: 0;
  }
  to {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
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
  .pause-icon {
    width: 28px;
    height: 28px;
  }
}
</style>
