<script setup>
import { useI18n } from "vue-i18n";
import { useCustomizationStore } from "../../../stores/customization";
import AeroGlassCard from "./AeroGlassCard.vue";
import AppIcon from "../AppIcon.vue";

const { t } = useI18n();
const customization = useCustomizationStore();

function formatUnlockLabel(skin) {
  const { unlockCondition, unlock } = skin;
  if (unlockCondition?.type === "xp") {
    return t("customization.ui.unlock_xp", { xp: unlock.target });
  }
  return t("customization.ui.unlock_free");
}

function armPreviewStyle(skin) {
  return {
    backgroundColor: skin.arm.fillColor,
    backgroundImage: skin.arm.tileSrc ? `url(${skin.arm.tileSrc})` : "none",
    borderLeftColor: skin.arm.borderColor,
    borderRightColor: skin.arm.borderColor,
  };
}

function handleSkinClick(skin) {
  if (!skin.isUnlocked || skin.isEquipped) return;
  customization.equipHandSkin(skin.id);
}
</script>

<template>
  <AeroGlassCard padding="md" class="arms-section">
    <div class="arms-header">
      <div class="arms-title-row">
        <span class="arms-icon-badge" aria-hidden="true">
          <AppIcon name="hand" :size="18" />
        </span>
        <div>
          <h3 class="arms-title">{{ $t("customization.ui.title") }}</h3>
          <p class="arms-subtitle">{{ $t("customization.ui.subtitle") }}</p>
        </div>
      </div>
    </div>

    <div class="arms-grid" role="list">
      <button
        v-for="skin in customization.handSkins"
        :key="skin.id"
        type="button"
        role="listitem"
        class="arm-card"
        :class="{
          'is-equipped': skin.isEquipped,
          'is-unlocked': skin.isUnlocked && !skin.isEquipped,
          'is-locked': !skin.isUnlocked,
        }"
        :disabled="!skin.isUnlocked"
        :aria-pressed="skin.isEquipped"
        @click="handleSkinClick(skin)"
      >
        <div class="arm-preview-stage" aria-hidden="true">
          <div class="arm-preview-sleeve" :style="armPreviewStyle(skin)"></div>
          <img
            :src="skin.palmBackSrc"
            alt=""
            class="arm-preview-sprite arm-preview-back"
            draggable="false"
          />
          <div class="arm-preview-note"></div>
          <img
            :src="skin.thumbSrc"
            alt=""
            class="arm-preview-sprite arm-preview-front"
            draggable="false"
          />

          <span v-if="!skin.isUnlocked" class="lock-overlay">
            <AppIcon name="lock" :size="15" />
          </span>
        </div>

        <strong class="arm-name">{{ $t(skin.nameKey) }}</strong>

        <span v-if="skin.isEquipped" class="status-pill is-equipped">
          <AppIcon name="check" :size="12" />
          <span>{{ $t("customization.ui.equipped") }}</span>
        </span>
        <span v-else-if="skin.isUnlocked" class="status-pill is-available">
          {{ $t("customization.ui.equip") }}
        </span>
        <span v-else class="status-pill is-locked">
          {{ formatUnlockLabel(skin) }}
        </span>

        <div v-if="!skin.isUnlocked" class="unlock-progress-wrap">
          <div class="unlock-bar">
            <div
              class="unlock-bar-fill"
              :style="{ width: skin.unlock.progressPercent + '%' }"
            ></div>
          </div>
          <span class="unlock-bar-caption">
            {{
              $t("customization.ui.progress_xp", {
                current: Math.min(skin.unlock.current, skin.unlock.target),
                target: skin.unlock.target,
              })
            }}
          </span>
        </div>
      </button>
    </div>
  </AeroGlassCard>
</template>

<style scoped>
.arms-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.arms-title-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.arms-icon-badge {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  color: var(--lobby-badge-color, #ffffff);
  background: var(--lobby-badge-primary-bg);
  border: var(--lobby-badge-primary-border);
  box-shadow: var(--lobby-badge-primary-shadow);
}

.arms-title {
  margin: 0;
  font-size: 1.04rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--lobby-text-primary, #0f172a);
}

.arms-subtitle {
  margin: 2px 0 0;
  font-size: 0.8rem;
  line-height: 1.3;
  color: var(--lobby-text-secondary, #334155);
}

.arms-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

@media (max-width: 430px) {
  .arms-grid {
    grid-template-columns: 1fr;
  }
}

.arm-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 10px 8px;
  border-radius: 14px;
  border: 1.5px solid var(--lobby-surface-soft-border);
  background: var(--lobby-surface-soft-bg);
  box-shadow: var(--lobby-surface-soft-shadow);
  color: var(--lobby-text-primary, #0f172a);
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.arm-card.is-unlocked:hover,
.arm-card.is-unlocked:focus-visible {
  border-color: var(--lobby-card-hover-border);
  transform: translateY(-2px);
  box-shadow: var(--lobby-card-hover-shadow);
}

.arm-card.is-equipped {
  border-color: var(--lobby-arm-equipped-border);
  background: var(--lobby-arm-equipped-bg);
  box-shadow: var(--lobby-arm-equipped-shadow);
  cursor: default;
}

.arm-card.is-locked {
  opacity: 0.78;
  cursor: not-allowed;
  background: var(--lobby-surface-locked-bg);
}

.arm-card:focus-visible {
  outline: 2px solid var(--lobby-accent, #0284c7);
  outline-offset: 2px;
}

/* Miniature live sprite preview */
.arm-preview-stage {
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--lobby-arm-stage-bg);
  border: 1px solid var(--lobby-arm-stage-border);
  box-shadow: inset 0 2px 6px rgba(14, 74, 110, 0.08);
}

.arm-preview-sleeve {
  position: absolute;
  right: 8px;
  bottom: -14px;
  width: 24px;
  height: 38px;
  background-repeat: repeat-y;
  background-size: 100% auto;
  image-rendering: pixelated;
  border-left: 2px solid;
  border-right: 2px solid;
  transform: rotate(-22deg);
  z-index: 1;
}

.arm-preview-note {
  position: absolute;
  left: 11px;
  top: 12px;
  width: 34px;
  height: 34px;
  border-radius: 3px;
  background: #fef08a;
  border: 1px solid #eab308;
  box-shadow: 0 2px 4px rgba(15, 23, 42, 0.14);
  transform: rotate(-4deg);
  z-index: 2;
}

.arm-preview-sprite {
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 44px;
  height: 44px;
  object-fit: contain;
  image-rendering: pixelated;
  transform: rotate(-22deg);
}

.arm-preview-back {
  z-index: 1;
}

.arm-preview-front {
  z-index: 3;
}

.lock-overlay {
  position: absolute;
  top: 5px;
  right: 5px;
  z-index: 4;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.72);
  color: #ffffff;
}

.arm-name {
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  line-height: 1.1;
}

.status-pill.is-equipped {
  background: var(--lobby-arm-equipped-pill-bg);
  color: var(--lobby-badge-color, #ffffff);
}

.status-pill.is-available {
  background: var(--lobby-pill-accent-bg);
  border: 1px solid var(--lobby-pill-accent-border);
  color: var(--lobby-pill-accent-color);
}

.status-pill.is-locked {
  background: var(--lobby-rank-pos-bg);
  color: var(--lobby-text-muted, #475569);
}

.unlock-progress-wrap {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.unlock-bar {
  height: 6px;
  border-radius: 999px;
  background: var(--lobby-progress-track-bg);
  overflow: hidden;
}

.unlock-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--lobby-progress-fill-bg);
}

.unlock-bar-caption {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  text-align: center;
  color: var(--lobby-text-muted, #475569);
}

@media (prefers-reduced-motion: reduce) {
  .arm-card {
    transition: none;
  }
}
</style>
