<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({
  modelValue: { type: Number, required: true },
  tabs: { type: Array, required: true },
  tutorialHighlight: { type: Boolean, default: false },
});
defineEmits(["update:modelValue"]);
</script>

<template>
  <nav
    class="bottom-nav"
    data-tutorial-target="bottom-nav"
    :class="{ 'is-tutorial-highlighted': tutorialHighlight }"
    :aria-label="$t('hub.nav_aria_label')"
  >
    <button
      v-for="(tab, index) in tabs"
      :key="tab.label"
      type="button"
      class="nav-item"
      :class="{ active: modelValue === index }"
      :aria-current="modelValue === index ? 'page' : undefined"
      @click="$emit('update:modelValue', index)"
    >
      <span class="nav-pill">
        <span class="nav-icon" aria-hidden="true">
          <AppIcon :name="tab.icon" :size="22" />
        </span>
        <span class="nav-label">{{ tab.label }}</span>
      </span>
    </button>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: relative;
  z-index: 10;
  flex-shrink: 0;
  display: flex;
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
  background: var(--lobby-nav-bg);
  border-top: 1.5px solid var(--lobby-nav-border);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow: var(--lobby-nav-shadow);
  transition:
    box-shadow 0.25s ease,
    border-color 0.25s ease;
}

.bottom-nav.is-tutorial-highlighted {
  z-index: 25;
  border-top-color: var(--lobby-nav-highlight-border);
  box-shadow: var(--lobby-nav-highlight-shadow);
}

.nav-item {
  position: relative;
  flex: 1;
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  background: none;
  border: none;
  color: var(--lobby-text-muted, #475569);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color 0.2s ease;
}

.nav-pill {
  position: relative;
  width: 100%;
  max-width: 78px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 6px 4px;
  border-radius: 14px;
  border: 1px solid transparent;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.16s ease;
}

/* Crisp top indicator inside active dock pill */
.nav-item::before {
  content: "";
  position: absolute;
  top: -6px;
  left: 28%;
  width: 44%;
  height: 3px;
  border-radius: var(--lobby-nav-indicator-radius, 0 0 4px 4px);
  background: var(--lobby-nav-indicator-bg);
  transform: scaleX(0);
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.nav-item.active {
  color: var(--lobby-nav-active-color, #0284c7);
}

.nav-item.active::before {
  transform: scaleX(1);
}

.nav-item.active .nav-pill {
  background: var(--lobby-nav-active-pill-bg);
  border-color: var(--lobby-nav-active-pill-border);
  box-shadow: var(--lobby-nav-active-pill-shadow);
}

.nav-item:hover:not(.active) .nav-pill {
  background: var(--lobby-nav-hover-pill-bg);
}

.nav-icon {
  display: grid;
  place-items: center;
  transition: transform 0.2s ease;
}

.nav-item.active .nav-icon {
  transform: translateY(-1px) scale(1.08);
  filter: var(--lobby-nav-active-icon-filter);
}

.nav-item:active .nav-pill {
  transform: scale(0.94);
}

.nav-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.1;
  white-space: nowrap;
}

.nav-item:focus-visible {
  outline: 2px solid var(--lobby-accent, #0284c7);
  outline-offset: -3px;
  border-radius: 14px;
}

@media (prefers-reduced-motion: reduce) {
  .nav-item::before,
  .nav-pill,
  .nav-icon {
    transition: none;
  }
}
</style>
