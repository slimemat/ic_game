<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useSettingsStore } from "../../../stores/settings";
import { getUiTheme } from "../../../game/data/uiThemes";
import AppIcon from "../AppIcon.vue";

const props = defineProps({
  variant: {
    type: String,
    default: "primary",
    validator: (value) =>
      ["primary", "secondary", "danger", "danger-soft", "ghost-link"].includes(
        value,
      ),
  },
  size: {
    type: String,
    default: "md",
    validator: (value) => ["sm", "md", "lg"].includes(value),
  },
  block: {
    type: Boolean,
    default: false,
  },
  icon: {
    type: String,
    default: "",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  type: {
    type: String,
    default: "button",
  },
  label: {
    type: String,
    default: null,
  },
});

const settings = useSettingsStore();
const activeTheme = computed(() => getUiTheme(settings.uiThemeId));
const isTechButton = computed(
  () =>
    activeTheme.value.buttonEffect === "scramble" &&
    props.variant === "primary",
);

const iconSize = computed(() => {
  if (props.size === "sm") return 15;
  if (props.size === "lg") return 19;
  return 17;
});

const buttonClasses = computed(() => [
  "btn-tactile",
  `btn-tactile--${props.variant}`,
  props.variant !== "ghost-link" && !isTechButton.value
    ? "btn-tactile--gloss"
    : "",
  isTechButton.value ? "aero-btn--tech" : "",
  props.size !== "md" ? `btn-tactile--${props.size}` : "",
  props.block ? "btn-tactile--block" : "",
]);

const SCRAMBLE_CHARS = "!<>-_\\/[]{}—=+*^?#";
const animatedLabel = ref(props.label ?? "");
const isAnimating = ref(false);
let animationInterval = null;

function stopScramble() {
  if (animationInterval !== null) {
    clearInterval(animationInterval);
    animationInterval = null;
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

function randomCharacters(text) {
  return Array.from(text)
    .map((character) =>
      character === " "
        ? " "
        : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
    )
    .join("");
}

function animateLabel(text) {
  stopScramble();

  if (!text) {
    animatedLabel.value = "";
    isAnimating.value = false;
    return;
  }

  if (!isTechButton.value || prefersReducedMotion()) {
    animatedLabel.value = text;
    isAnimating.value = false;
    return;
  }

  const characters = Array.from(text);
  const duration = 1200;
  const interval = 35;
  const startTime = Date.now();

  isAnimating.value = true;
  animatedLabel.value = randomCharacters(text);

  animationInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const revealed = Math.floor(progress * characters.length);

    const remainingText = characters
      .slice(revealed)
      .map((character) =>
        character === " "
          ? " "
          : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
      )
      .join("");

    animatedLabel.value =
      characters.slice(0, revealed).join("") + remainingText;

    if (progress >= 1) {
      stopScramble();
      animatedLabel.value = text;
      isAnimating.value = false;
    }
  }, interval);
}

watch(
  [() => props.label, isTechButton],
  ([newLabel]) => {
    if (newLabel !== null) {
      animateLabel(newLabel);
    } else {
      stopScramble();
      isAnimating.value = false;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  stopScramble();
});
</script>

<template>
  <button
    :type="type"
    :class="buttonClasses"
    :disabled="disabled"
    :aria-label="label !== null ? label : undefined"
  >
    <AppIcon v-if="icon" :name="icon" :size="iconSize" class="aero-btn-icon" />
    <span
      class="aero-btn-label"
      :class="{ 'is-scrambling': isAnimating }"
      :aria-hidden="label !== null ? 'true' : undefined"
    >
      <template v-if="label !== null">
        {{ animatedLabel }}
      </template>
      <slot v-else />
    </span>
  </button>
</template>

<style scoped>
.btn-tactile--primary {
  --btn-bg: var(--lobby-btn-primary-bg, #14b8a6);
  --btn-bg-hover: var(--lobby-btn-primary-bg-hover, #0d9488);
  --btn-border: var(--lobby-btn-primary-border, #0f766e);
  --btn-shadow: var(--lobby-btn-primary-shadow, #0f766e);
  --btn-color: var(--lobby-btn-primary-color, #ffffff);
}

.btn-tactile--secondary {
  --btn-bg: var(--lobby-btn-secondary-bg, #f1f5f9);
  --btn-bg-hover: var(--lobby-btn-secondary-bg-hover, #e2e8f0);
  --btn-border: var(--lobby-btn-secondary-border, #94a3b8);
  --btn-shadow: var(--lobby-btn-secondary-shadow, #94a3b8);
  --btn-color: var(--lobby-btn-secondary-color, #1e293b);
}

.btn-tactile--ghost-link {
  --btn-color: var(--lobby-btn-ghost-link-color, #b91c1c);
}

.aero-btn-icon,
.aero-btn-label {
  position: relative;
  z-index: 1;
}

.aero-btn-icon {
  flex-shrink: 0;
}

.aero-btn--tech {
  color: #1b1b1b;
  border-width: 1px;
  border-radius: 6px;
  box-shadow: var(--lobby-badge-secondary-shadow);
  gap: 10px;
  transition: background-color 0.25s ease;
}

.aero-btn--tech:hover:not(:disabled) {
  transform: none;
  color: #f1f5f9;
  box-shadow: none;
}

.aero-btn--tech:active:not(:disabled) {
  transform: scale(0.99);
  box-shadow: none;
}

.aero-btn--tech .aero-btn-label {
  letter-spacing: 0.08rem;
  white-space: nowrap;
  transition: color 0.2s ease;
}

.aero-btn--tech .aero-btn-label.is-scrambling {
  color: var(--lobby-btn-scramble-color, #12f423);
}

@media (prefers-reduced-motion: reduce) {
  .aero-btn--tech,
  .aero-btn--tech .aero-btn-label {
    transition: none;
  }
}
</style>
