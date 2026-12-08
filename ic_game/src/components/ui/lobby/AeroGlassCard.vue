<script setup>
defineProps({
  as: {
    type: String,
    default: "section",
  },
  variant: {
    type: String,
    default: "default",
    validator: (value) =>
      ["default", "elevated", "accent", "subtle"].includes(value),
  },
  padding: {
    type: String,
    default: "md",
    validator: (value) => ["none", "sm", "md", "lg"].includes(value),
  },
  interactive: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <component
    :is="as"
    class="aero-glass-card"
    :class="[
      `aero-glass-card--${variant}`,
      `aero-glass-card--pad-${padding}`,
      { 'is-interactive': interactive || as === 'button' },
    ]"
    :type="as === 'button' ? 'button' : undefined"
  >
    <slot />
  </component>
</template>

<style scoped>
.aero-glass-card {
  position: relative;
  border-radius: var(--lobby-card-radius, 18px);
  border: 1.5px solid var(--lobby-card-border, rgba(255, 255, 255, 0.85));
  background: var(--lobby-card-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: var(--lobby-card-shadow);
  color: var(--lobby-text-primary, #0f172a);
  text-align: left;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.aero-glass-card--elevated {
  background: var(--lobby-card-elevated-bg);
  box-shadow: var(--lobby-card-elevated-shadow);
}

.aero-glass-card--accent {
  border-color: var(--lobby-card-accent-border);
  background: var(--lobby-card-accent-bg);
  box-shadow: var(--lobby-card-accent-shadow);
}

.aero-glass-card--subtle {
  background: var(--lobby-card-subtle-bg);
  border-color: var(--lobby-card-subtle-border);
  box-shadow: var(--lobby-card-subtle-shadow);
}

.aero-glass-card--pad-none {
  padding: 0;
}

.aero-glass-card--pad-sm {
  padding: 12px 14px;
}

.aero-glass-card--pad-md {
  padding: 16px;
}

.aero-glass-card--pad-lg {
  padding: 20px;
}

.aero-glass-card.is-interactive {
  cursor: pointer;
}

.aero-glass-card.is-interactive:hover,
.aero-glass-card.is-interactive:focus-visible {
  border-color: var(--lobby-card-hover-border);
  transform: translateY(-2px);
  box-shadow: var(--lobby-card-hover-shadow);
}

.aero-glass-card.is-interactive:focus-visible {
  outline: 2px solid var(--lobby-accent, #0284c7);
  outline-offset: 2px;
}

.aero-glass-card.is-interactive:active {
  transform: scale(0.99);
}

@media (prefers-reduced-motion: reduce) {
  .aero-glass-card {
    transition: none;
  }
}
</style>
