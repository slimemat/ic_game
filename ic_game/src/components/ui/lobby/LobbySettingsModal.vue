<script setup>
import { onMounted, onUnmounted } from "vue";
import { useSettingsStore } from "../../../stores/settings";
import { listUiThemes } from "../../../game/data/uiThemes";
import AeroGlassCard from "./AeroGlassCard.vue";
import AppIcon from "../AppIcon.vue";

const emit = defineEmits(["close"]);

const settings = useSettingsStore();
const uiThemes = listUiThemes();

function handleKeydown(event) {
  if (event.key === "Escape") {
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
  <div
    class="settings-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('hub.settings.title')"
    @click.self="$emit('close')"
  >
    <AeroGlassCard variant="elevated" padding="md" class="settings-modal">
      <header class="settings-header">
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
        <section class="settings-section" aria-labelledby="settings-display-hd">
          <h3 id="settings-display-hd" class="settings-section-title">
            {{ $t("hub.settings.section_display") }}
          </h3>

          <div class="theme-group">
            <div class="setting-copy">
              <span class="setting-label">
                {{ $t("hub.settings.theme_label") }}
              </span>
              <p class="setting-desc">
                {{ $t("hub.settings.theme_desc") }}
              </p>
            </div>

            <div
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
                  <span class="theme-option-desc">{{ $t(theme.descKey) }}</span>
                </span>
              </button>
            </div>
          </div>
        </section>

        <section
          class="settings-section"
          aria-labelledby="settings-accessibility-hd"
        >
          <h3 id="settings-accessibility-hd" class="settings-section-title">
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
        </section>
      </div>
    </AeroGlassCard>
  </div>
</template>

<style scoped>
.settings-backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 16px;
  background: var(--lobby-modal-backdrop-bg, rgba(15, 23, 42, 0.45));
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.settings-modal {
  width: min(440px, 100%);
  max-height: min(86svh, 640px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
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
  padding: 12px;
  border-radius: 12px;
  background: var(--lobby-surface-soft-bg);
  border: 1px solid var(--lobby-surface-soft-border);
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

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px;
  border-radius: 12px;
  background: var(--lobby-surface-soft-bg);
  border: 1px solid var(--lobby-surface-soft-border);
}

.setting-copy {
  flex: 1;
  min-width: 0;
}

.setting-label {
  display: block;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
}

.setting-desc {
  margin: 3px 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--lobby-text-muted, #475569);
}

.aero-switch {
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

.aero-switch.is-on {
  background: var(--lobby-switch-on-bg);
  border-color: var(--lobby-switch-on-border);
}

.aero-switch-thumb {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 5px rgba(15, 23, 42, 0.22);
  transform: translateX(0);
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.aero-switch.is-on .aero-switch-thumb {
  transform: translateX(20px);
}

@media (prefers-reduced-motion: reduce) {
  .theme-option-card,
  .settings-close-btn,
  .aero-switch,
  .aero-switch-thumb {
    transition: none;
  }
}
</style>
