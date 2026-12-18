<script setup>
import { computed, onMounted, onUnmounted, ref, useSlots } from "vue";
import { useSettingsStore } from "../../stores/settings";
import { listUiThemes } from "../../game/data/uiThemes";
import { useFullscreen } from "../../composables/useFullscreen";
import AeroGlassCard from "./lobby/AeroGlassCard.vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  surface: {
    type: String,
    default: "os",
    validator: (value) => ["lobby", "os"].includes(value),
  },
  showThemeSelector: {
    type: Boolean,
    default: true,
  },
  gameSectionTitle: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["close"]);

const slots = useSlots();
const settings = useSettingsStore();
const fullscreen = useFullscreen();
const uiThemes = listUiThemes();
const isThemeExpanded = ref(false);
const activeTheme = computed(
  () => uiThemes.find((t) => t.id === settings.uiThemeId) || uiThemes[0],
);

const showDisplaySection = computed(
  () => fullscreen.isSupported.value || props.showThemeSelector,
);
const hasGameSection = computed(() =>
  Boolean(slots["game-settings"] || slots["game-actions"]),
);

function handleKeydown(event) {
  if (event.key === "Escape") {
    if (
      typeof document !== "undefined" &&
      document.querySelector('[role="alertdialog"]')
    ) {
      return;
    }
    event.stopPropagation();
    emit("close");
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <Teleport to="body" :disabled="surface === 'lobby'">
    <div
      class="settings-backdrop"
      :class="`is-surface-${surface}`"
      role="dialog"
      aria-modal="true"
      :aria-label="$t('hub.settings.title')"
      @click.self="$emit('close')"
    >
      <div class="settings-shell">
        <button
          v-if="surface === 'os'"
          type="button"
          class="settings-floating-close"
          :aria-label="$t('hub.settings.close')"
          @click="$emit('close')"
        >
          &times;
        </button>

        <component
          :is="surface === 'lobby' ? AeroGlassCard : 'div'"
          v-bind="
            surface === 'lobby' ? { variant: 'elevated', padding: 'md' } : {}
          "
          class="settings-modal"
          :class="`settings-modal--${surface}`"
        >
          <!-- OS Window Bar (used inside games) -->
          <header v-if="surface === 'os'" class="os-window-bar settings-os-bar">
            <div class="os-window-dots" aria-hidden="true">
              <button
                type="button"
                class="os-dot os-dot--red"
                :aria-label="$t('hub.settings.close')"
                @click="$emit('close')"
              />
              <span class="os-dot os-dot--yellow" />
              <span class="os-dot os-dot--green" />
            </div>
            <span class="os-window-bar-title">{{
              $t("hub.settings.title")
            }}</span>
          </header>

          <div
            class="settings-content"
            :class="{ 'is-os-body': surface === 'os' }"
          >
            <header v-if="surface === 'lobby'" class="settings-header">
              <div class="settings-title-group">
                <span class="settings-icon-badge" aria-hidden="true">
                  <AppIcon name="settings" :size="18" />
                </span>
                <h2 class="settings-title">{{ $t("hub.settings.title") }}</h2>
              </div>

              <button
                type="button"
                class="settings-close-btn"
                :aria-label="$t('hub.settings.close')"
                @click="$emit('close')"
              >
                &times;
              </button>
            </header>

            <div class="settings-sections">
              <!-- 1. Aparência e Exibição -->
              <section
                v-if="showDisplaySection"
                class="settings-section"
                aria-labelledby="settings-display-hd"
              >
                <h3 id="settings-display-hd" class="settings-section-title">
                  {{ $t("hub.settings.section_display") }}
                </h3>

                <div v-if="fullscreen.isSupported.value" class="setting-row">
                  <div class="setting-copy">
                    <span class="setting-label">
                      {{ $t("hub.settings.fullscreen_label") }}
                    </span>
                    <p class="setting-desc">
                      {{ $t("hub.settings.fullscreen_desc") }}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    class="aero-switch"
                    :class="{ 'is-on': fullscreen.isFullscreen.value }"
                    :aria-checked="fullscreen.isFullscreen.value"
                    :aria-label="$t('hub.settings.fullscreen_label')"
                    @click="fullscreen.toggleFullscreen()"
                  >
                    <span class="aero-switch-thumb" />
                  </button>
                </div>

                <div v-if="showThemeSelector" class="theme-group">
                  <button
                    type="button"
                    class="theme-accordion-trigger"
                    :aria-expanded="isThemeExpanded"
                    aria-controls="settings-theme-options"
                    @click="isThemeExpanded = !isThemeExpanded"
                  >
                    <div class="setting-copy">
                      <span class="setting-label">
                        {{ $t("hub.settings.theme_label") }}
                      </span>
                      <p class="setting-desc">
                        {{ $t("hub.settings.theme_desc") }}
                      </p>
                    </div>

                    <span class="theme-accordion-summary">
                      <span
                        v-if="activeTheme"
                        class="theme-swatches theme-swatches--compact"
                        aria-hidden="true"
                      >
                        <span
                          v-for="swatch in activeTheme.swatches"
                          :key="swatch"
                          class="theme-swatch-dot"
                          :style="{ backgroundColor: swatch }"
                        />
                      </span>
                      <span v-if="activeTheme" class="theme-accordion-current">
                        {{ $t(activeTheme.nameKey) }}
                      </span>
                      <span
                        class="theme-accordion-chevron"
                        :class="{ 'is-open': isThemeExpanded }"
                        aria-hidden="true"
                      >
                        ▾
                      </span>
                    </span>
                  </button>

                  <div
                    v-if="isThemeExpanded"
                    id="settings-theme-options"
                    class="theme-options"
                    role="radiogroup"
                    :aria-label="$t('hub.settings.theme_label')"
                  >
                    <button
                      v-for="theme in uiThemes"
                      :key="theme.id"
                      type="button"
                      role="radio"
                      class="theme-option-card"
                      :class="{ 'is-active': settings.uiThemeId === theme.id }"
                      :aria-checked="settings.uiThemeId === theme.id"
                      @click="settings.setUiTheme(theme.id)"
                    >
                      <span class="theme-swatches" aria-hidden="true">
                        <span
                          v-for="swatch in theme.swatches"
                          :key="swatch"
                          class="theme-swatch-dot"
                          :style="{ backgroundColor: swatch }"
                        />
                      </span>

                      <span class="theme-option-copy">
                        <span class="theme-option-top">
                          <strong class="theme-option-name">
                            {{ $t(theme.nameKey) }}
                          </strong>
                          <span
                            v-if="settings.uiThemeId === theme.id"
                            class="theme-active-pill"
                          >
                            <AppIcon name="check" :size="11" />
                            <span>{{ $t("hub.settings.theme_active") }}</span>
                          </span>
                        </span>
                        <span class="theme-option-desc">{{
                          $t(theme.descKey)
                        }}</span>
                      </span>
                    </button>
                  </div>
                </div>
              </section>

              <!-- 2. Áudio -->
              <section
                class="settings-section"
                aria-labelledby="settings-audio-hd"
              >
                <h3 id="settings-audio-hd" class="settings-section-title">
                  {{ $t("hub.settings.section_audio") }}
                </h3>

                <div class="setting-row">
                  <div class="setting-copy">
                    <span class="setting-label">
                      {{ $t("hub.settings.sound_label") }}
                    </span>
                    <p class="setting-desc">
                      {{ $t("hub.settings.sound_desc") }}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    class="aero-switch"
                    :class="{ 'is-on': settings.soundEnabled }"
                    :aria-checked="settings.soundEnabled"
                    :aria-label="$t('hub.settings.sound_label')"
                    @click="settings.toggleSound()"
                  >
                    <span class="aero-switch-thumb" />
                  </button>
                </div>
              </section>

              <!-- 3. Acessibilidade -->
              <section
                class="settings-section"
                aria-labelledby="settings-accessibility-hd"
              >
                <h3
                  id="settings-accessibility-hd"
                  class="settings-section-title"
                >
                  {{ $t("hub.settings.section_accessibility") }}
                </h3>

                <div class="setting-row">
                  <div class="setting-copy">
                    <span class="setting-label">
                      {{ $t("hub.settings.color_symbols_label") }}
                    </span>
                    <p class="setting-desc">
                      {{ $t("hub.settings.color_symbols_desc") }}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    class="aero-switch"
                    :class="{ 'is-on': settings.colorSymbolsEnabled }"
                    :aria-checked="settings.colorSymbolsEnabled"
                    :aria-label="$t('hub.settings.color_symbols_label')"
                    @click="settings.toggleColorSymbols()"
                  >
                    <span class="aero-switch-thumb" />
                  </button>
                </div>

                <div class="setting-row">
                  <div class="setting-copy">
                    <span class="setting-label">
                      {{ $t("hub.settings.reduced_motion_label") }}
                    </span>
                    <p class="setting-desc">
                      {{ $t("hub.settings.reduced_motion_desc") }}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    class="aero-switch"
                    :class="{ 'is-on': settings.reducedMotion }"
                    :aria-checked="settings.reducedMotion"
                    :aria-label="$t('hub.settings.reduced_motion_label')"
                    @click="settings.toggleReducedMotion()"
                  >
                    <span class="aero-switch-thumb" />
                  </button>
                </div>
              </section>

              <!-- 4. Opções Específicas do Jogo (Slot extensível) -->
              <section
                v-if="hasGameSection"
                class="settings-section"
                aria-labelledby="settings-game-hd"
              >
                <h3 id="settings-game-hd" class="settings-section-title">
                  {{ gameSectionTitle || $t("hub.settings.section_game") }}
                </h3>

                <slot name="game-settings" />

                <div
                  v-if="$slots['game-actions']"
                  class="settings-game-actions"
                >
                  <slot name="game-actions" />
                </div>
              </section>
            </div>
          </div>
        </component>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.settings-backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  height: 100vh;
  height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: var(--font-main);
  -webkit-font-smoothing: antialiased;
  background: var(--lobby-modal-backdrop-bg, rgba(15, 23, 42, 0.45));
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.settings-backdrop.is-surface-os {
  z-index: 2100;
  background: rgba(16, 24, 32, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.settings-shell {
  position: relative;
  width: min(440px, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
}

.settings-floating-close {
  position: absolute;
  top: -44px;
  right: 0;
  z-index: 2;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.7);
  background: rgba(15, 23, 42, 0.88);
  color: #ffffff;
  font-size: 1.4rem;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
  transition:
    background-color 0.15s ease,
    transform 0.15s ease;
}

.settings-floating-close:hover {
  background: rgba(220, 38, 38, 0.88);
  transform: scale(1.06);
}

.settings-floating-close:active {
  transform: scale(0.94);
}

.settings-floating-close:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.settings-modal {
  width: 100%;
  flex: 0 1 auto;
  min-height: 0;
  max-height: calc(100vh - 116px);
  max-height: calc(100dvh - 116px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

/* OS Surface tokens (for in-game Settings via PauseModal) */
.settings-modal--os {
  --lobby-text-primary: var(--os-text-primary, #0f172a);
  --lobby-text-secondary: var(--os-text-secondary, #334155);
  --lobby-text-muted: var(--os-text-muted, #475569);
  --lobby-accent: var(--os-card-border-accent, #0284c7);
  --lobby-teal-deep: var(--os-card-border-accent, #0f766e);
  --lobby-surface-soft-bg: var(--os-surface-subtle, rgba(255, 255, 255, 0.85));
  --lobby-surface-soft-border: var(
    --os-surface-subtle-border,
    rgba(148, 163, 184, 0.35)
  );
  --lobby-card-accent-bg: var(--os-surface-subtle, rgba(255, 255, 255, 0.92));
  --lobby-card-accent-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
  --lobby-card-hover-border: var(--os-card-border-accent, #0ea5e9);
  --lobby-switch-bg: var(--os-switch-bg, rgba(148, 163, 184, 0.35));
  --lobby-switch-border: var(--os-switch-border, rgba(148, 163, 184, 0.48));
  --lobby-switch-on-bg: var(
    --os-switch-on-bg,
    linear-gradient(135deg, #38bdf8 0%, #0d9488 100%)
  );
  --lobby-switch-on-border: var(--os-switch-on-border, rgba(13, 148, 136, 0.6));

  background-color: var(--os-paper-bg, #f8fafc);
  background-image: linear-gradient(
    transparent,
    transparent 27px,
    var(--os-paper-line, rgba(168, 188, 194, 0.22)) 27px,
    var(--os-paper-line, rgba(168, 188, 194, 0.22)) 28px
  );
  background-size: 100% 28px;
  border-radius: 14px;
  border: 1.5px solid var(--os-window-border, rgba(255, 255, 255, 0.75));
  border-left: 5px solid var(--os-card-border-accent, #0ea5e9);
  box-shadow: 0 20px 45px -10px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  color: var(--os-text-primary, #0f172a);
}

.settings-os-bar {
  position: sticky;
  top: 0;
  z-index: 2;
}

.settings-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.settings-content.is-os-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.settings-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settings-icon-badge {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: var(--lobby-badge-color, #ffffff);
  background: var(--lobby-badge-secondary-bg);
  border: var(--lobby-badge-secondary-border);
  box-shadow: var(--lobby-badge-secondary-shadow);
}

.settings-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
}

.settings-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid var(--lobby-close-btn-border);
  background: var(--lobby-close-btn-bg);
  color: var(--lobby-text-secondary, #334155);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease;
}

.settings-close-btn:hover {
  background: var(--lobby-close-btn-bg-hover);
  transform: scale(1.05);
}

.settings-sections {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.settings-section-title {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--lobby-text-muted, #475569);
}

.theme-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--lobby-surface-soft-bg);
  border: 1px solid var(--lobby-surface-soft-border);
}

.theme-accordion-trigger {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
  padding: 2px 0;
  background: transparent;
  border: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.theme-accordion-trigger .setting-copy {
  flex: 1 1 200px;
}

.theme-accordion-trigger:focus-visible {
  outline: 2px solid var(--lobby-accent, #0284c7);
  outline-offset: 4px;
  border-radius: 8px;
}

.theme-accordion-summary {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 8px 4px 5px;
  border-radius: 999px;
  background: var(--lobby-surface-soft-bg);
  border: 1px solid var(--lobby-surface-soft-border);
}

.theme-swatches--compact {
  padding: 3px 4px;
  gap: 3px;
}

.theme-swatches--compact .theme-swatch-dot {
  width: 9px;
  height: 9px;
}

.theme-accordion-current {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
  white-space: nowrap;
}

.theme-accordion-chevron {
  font-size: 0.8rem;
  line-height: 1;
  color: var(--lobby-text-muted, #475569);
  transition: transform 0.18s ease;
}

.theme-accordion-chevron.is-open {
  transform: rotate(180deg);
}

.theme-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.theme-option-card {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 11px;
  border: 1.5px solid var(--lobby-surface-soft-border);
  background: var(--lobby-surface-soft-bg);
  color: var(--lobby-text-primary, #0f172a);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.14s ease;
}

.theme-option-card:hover:not(.is-active) {
  border-color: var(--lobby-card-hover-border);
  transform: translateY(-1px);
}

.theme-option-card.is-active {
  border-color: var(--lobby-accent, #0284c7);
  background: var(--lobby-card-accent-bg);
  box-shadow: var(--lobby-card-accent-shadow);
}

.theme-option-card:focus-visible {
  outline: 2px solid var(--lobby-accent, #0284c7);
  outline-offset: 2px;
}

.theme-swatches {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.12);
  border: 1px solid var(--lobby-surface-soft-border);
}

.theme-swatch-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.7);
}

.theme-option-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.theme-option-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.theme-option-name {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
}

.theme-active-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: var(--lobby-pill-accent-radius, 999px);
  background: var(--lobby-pill-accent-bg);
  border: 1px solid var(--lobby-pill-accent-border);
  color: var(--lobby-pill-accent-color);
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  text-transform: uppercase;
}

.theme-option-desc {
  font-size: 0.76rem;
  line-height: 1.3;
  color: var(--lobby-text-muted, #475569);
}

.settings-section :deep(.setting-row) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px;
  border-radius: 12px;
  background: var(--lobby-surface-soft-bg);
  border: 1px solid var(--lobby-surface-soft-border);
}

.settings-section :deep(.setting-copy) {
  flex: 1;
  min-width: 0;
}

.settings-section :deep(.setting-label) {
  display: block;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
}

.settings-section :deep(.setting-desc) {
  margin: 3px 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--lobby-text-muted, #475569);
}

.settings-section :deep(.aero-switch) {
  position: relative;
  flex-shrink: 0;
  width: 48px;
  height: 28px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--lobby-switch-border);
  background: var(--lobby-switch-bg);
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.settings-section :deep(.aero-switch.is-on) {
  background: var(--lobby-switch-on-bg);
  border-color: var(--lobby-switch-on-border);
}

.settings-section :deep(.aero-switch-thumb) {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 5px rgba(15, 23, 42, 0.22);
  transform: translateX(0);
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.settings-section :deep(.aero-switch.is-on .aero-switch-thumb) {
  transform: translateX(20px);
}

.settings-game-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
}

@media (max-width: 480px) {
  .theme-accordion-trigger .setting-copy {
    flex-basis: 100%;
  }

  .theme-accordion-summary {
    width: 100%;
    padding: 6px 10px 6px 7px;
  }

  .theme-accordion-chevron {
    margin-left: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .theme-option-card,
  .settings-close-btn,
  .settings-section :deep(.aero-switch),
  .settings-section :deep(.aero-switch-thumb) {
    transition: none;
  }
}
</style>
