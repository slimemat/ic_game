<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { getColorSwatches } from "../../game/data/PatternRecognitionLevels";
import AppIcon from "../ui/AppIcon.vue";

const isZoomed = ref(false);
const showSymbols = ref(true);
const swatches = computed(() => getColorSwatches());

const SYMBOL_PATHS = Object.freeze({
  triangle_up: "M24 14 L33 31 L15 31 Z",
  triangle_down: "M24 34 L33 17 L15 17 Z",
  cross: "M21 15 H27 V21 H33 V27 H27 V33 H21 V27 H15 V21 H21 Z",
  square: "M16.5 16.5 H31.5 V31.5 H16.5 Z",
  diamond: "M24 14 L33 24 L24 34 L15 24 Z",
});

function openZoom() {
  isZoomed.value = true;
}

function closeZoom() {
  isZoomed.value = false;
}

function handleKeydown(event) {
  if (event.key === "Escape" && isZoomed.value) {
    closeZoom();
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
  <!-- Card compacto estilo anexo do WhatsApp dentro do balão do chat -->
  <button
    type="button"
    class="wa-attachment"
    :aria-label="$t('story.chat.color_preview.attachment_subtitle')"
    @click="openZoom"
  >
    <div class="wa-thumb" aria-hidden="true">
      <svg
        v-for="item in swatches"
        :key="item.color"
        class="wa-thumb-dot"
        viewBox="0 0 48 48"
      >
        <circle
          cx="24"
          cy="24"
          r="20"
          :fill="item.colorHex"
          stroke="rgba(255, 255, 255, 0.8)"
          stroke-width="2.5"
        />
        <path
          v-if="SYMBOL_PATHS[item.symbolId]"
          :d="SYMBOL_PATHS[item.symbolId]"
          :fill="item.symbolHex"
        />
      </svg>
    </div>

    <div class="wa-meta">
      <span class="wa-title">
        {{ $t("story.chat.color_preview.attachment_title") }}
      </span>
      <span class="wa-subtitle">
        {{ $t("story.chat.color_preview.attachment_subtitle") }}
      </span>
    </div>

    <span class="wa-zoom-icon" aria-hidden="true">
      <AppIcon name="search" :size="18" />
    </span>
  </button>

  <!-- Modal Full-Focus com Zoom (similar ao RardiHintPostIt) -->
  <Teleport to="body">
    <Transition name="zoom-modal">
      <div
        v-if="isZoomed"
        class="zoom-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('story.chat.color_preview.modal_title')"
        @click="closeZoom"
      >
        <div class="zoom-card" @click.stop>
          <header class="zoom-header">
            <h3 class="zoom-title">
              {{ $t("story.chat.color_preview.modal_title") }}
            </h3>
            <button
              type="button"
              class="zoom-close-btn"
              :aria-label="$t('story.chat.color_preview.close')"
              @click="closeZoom"
            >
              &times;
            </button>
          </header>

          <div class="preview-toggle-group" role="group">
            <button
              type="button"
              class="preview-toggle-btn"
              :class="{ 'is-active': !showSymbols }"
              :aria-pressed="!showSymbols"
              @click="showSymbols = false"
            >
              {{ $t("story.chat.color_preview.colors_only") }}
            </button>
            <button
              type="button"
              class="preview-toggle-btn"
              :class="{ 'is-active': showSymbols }"
              :aria-pressed="showSymbols"
              @click="showSymbols = true"
            >
              {{ $t("story.chat.color_preview.with_symbols") }}
            </button>
          </div>

          <div class="swatches-row">
            <div v-for="item in swatches" :key="item.color" class="swatch-item">
              <svg
                class="swatch-svg"
                viewBox="0 0 48 48"
                aria-hidden="true"
                focusable="false"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  :fill="item.colorHex"
                  stroke="rgba(255, 255, 255, 0.85)"
                  stroke-width="2"
                />
                <path
                  v-if="SYMBOL_PATHS[item.symbolId]"
                  class="swatch-symbol"
                  :class="{ 'is-visible': showSymbols }"
                  :d="SYMBOL_PATHS[item.symbolId]"
                  :fill="item.symbolHex"
                />
              </svg>
              <span class="swatch-label">{{ $t(item.labelKey) }}</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* ── Anexo estilo WhatsApp dentro do balão .notebook-paper ── */
.wa-attachment {
  margin-top: 10px;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid rgba(43, 108, 176, 0.25);
  background: rgba(241, 245, 249, 0.9);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}

.wa-attachment:hover {
  transform: translateY(-1px);
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
}

.wa-thumb {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 8px;
  background: #0f172a;
}

.wa-thumb-dot {
  width: 22px;
  height: 22px;
}

.wa-thumb-dot + .wa-thumb-dot {
  margin-left: -4px;
}

.wa-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wa-title {
  font-family: var(--font-main, sans-serif);
  font-size: 0.86rem;
  font-weight: 700;
  color: #0f172a;
}

.wa-subtitle {
  font-family: var(--font-main, sans-serif);
  font-size: 0.74rem;
  color: #475569;
}

.wa-zoom-icon {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  color: #2b6cb0;
  background: rgba(43, 108, 176, 0.1);
}

/* ── Modal Full-Focus de Zoom ── */
.zoom-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.zoom-card {
  width: min(400px, 100%);
  padding: 18px 20px 22px;
  border-radius: 16px;
  background: #f8fafc;
  border: 1.5px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 22px 48px rgba(15, 23, 42, 0.45);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.zoom-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.zoom-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}

.zoom-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  font-size: 1.25rem;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.preview-toggle-group {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  background: #e2e8f0;
  gap: 4px;
}

.preview-toggle-btn {
  border: none;
  background: transparent;
  padding: 6px 14px;
  border-radius: 999px;
  font-family: var(--font-main, sans-serif);
  font-size: 0.82rem;
  font-weight: 700;
  color: #475569;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}

.preview-toggle-btn.is-active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
}

.swatches-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 12px;
  padding: 12px 8px;
  border-radius: 12px;
  background: #1e293b;
}

.swatch-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.swatch-svg {
  width: 72px;
  height: 72px;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
}

.swatch-symbol {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  transform: scale(0.6);
  transition:
    opacity 0.2s ease,
    transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.swatch-symbol.is-visible {
  opacity: 1;
  transform: scale(1);
}

.swatch-label {
  font-family: var(--font-main, sans-serif);
  font-size: 0.85rem;
  font-weight: 700;
  color: #f1f5f9;
}

.zoom-modal-enter-active,
.zoom-modal-leave-active {
  transition: opacity 0.22s ease;
}

.zoom-modal-enter-active .zoom-card,
.zoom-modal-leave-active .zoom-card {
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.zoom-modal-enter-from,
.zoom-modal-leave-to {
  opacity: 0;
}

.zoom-modal-enter-from .zoom-card,
.zoom-modal-leave-to .zoom-card {
  transform: scale(0.9);
}
</style>
