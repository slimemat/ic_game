<script setup>
import { onMounted, onUnmounted } from "vue";
import { useSettingsStore } from "../../../stores/settings";
import AeroGlassCard from "./AeroGlassCard.vue";
import AppIcon from "../AppIcon.vue";

const emit = defineEmits(["close"]);

const settings = useSettingsStore();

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

      <div class="settings-list">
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
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.settings-modal {
  width: min(420px, 100%);
  display: flex;
  flex-direction: column;
  gap: 14px;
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
  color: #ffffff;
  background: linear-gradient(135deg, #38bdf8 0%, #0284c7 100%);
  box-shadow: 0 3px 8px rgba(14, 165, 233, 0.28);
}

.settings-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--aero-text-primary, #0f172a);
}

.settings-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  background: rgba(255, 255, 255, 0.65);
  color: var(--aero-text-secondary, #334155);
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
  background: rgba(255, 255, 255, 0.92);
  transform: scale(1.05);
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.8);
}

.setting-copy {
  flex: 1;
  min-width: 0;
}

.setting-label {
  display: block;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--aero-text-primary, #0f172a);
}

.setting-desc {
  margin: 3px 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--aero-text-muted, #475569);
}

.aero-switch {
  position: relative;
  flex-shrink: 0;
  width: 48px;
  height: 28px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.45);
  background: rgba(148, 163, 184, 0.35);
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.aero-switch.is-on {
  background: linear-gradient(135deg, #38bdf8 0%, #0d9488 100%);
  border-color: rgba(13, 148, 136, 0.6);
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
</style>
