<script setup>
import { computed, ref, watch, onBeforeUnmount } from "vue";
import AppIcon from "../AppIcon.vue";

const props = defineProps({
  variant: {
    type: String,
    default: "primary",
    validator: (value) =>
      [
        "primary",
        "secondary",
        "danger",
        "danger-soft",
        "ghost-link",
        "tech",
      ].includes(value),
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

const iconSize = computed(() => {
  if (props.size === "sm") return 15;
  if (props.size === "lg") return 19;
  return 17;
});

const buttonClasses = computed(() => [
  "btn-tactile",
  `btn-tactile--${props.variant}`,
  props.variant !== "ghost-link" && props.variant !== "tech"
    ? "btn-tactile--gloss"
    : "",
  props.size !== "md" ? `btn-tactile--${props.size}` : "",
  props.block ? "btn-tactile--block" : "",
]);

const animatedLabel = ref("");
const isAnimating = ref(false);

let animationInterval = null;

const scrambleCharacters = "!<>-_\\/[]{}—=+*^?#";

function randomCharacters(text) {
  return Array.from(text)
    .map((character) => {
      // Preserva os espaços entre as palavras
      if (character === " ") return " ";

      return scrambleCharacters[
        Math.floor(Math.random() * scrambleCharacters.length)
      ];
    })
    .join("");
}

function animateLabel(text) {
  // Interrompe uma animação anterior, caso exista
  clearInterval(animationInterval);

  if (!text) {
    animatedLabel.value = "";
    isAnimating.value = false;
    return;
  }

  const characters = Array.from(text);

  isAnimating.value = true;

  const duration = 1200;
  const interval = 35;
  const startTime = Date.now();

  animatedLabel.value = randomCharacters(text);

  animationInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Revela os caracteres gradualmente, da esquerda para a direita
    const revealed = Math.floor(progress * characters.length);

    const remainingText = characters
      .slice(revealed)
      .map((character) =>
        character === " "
          ? " "
          : scrambleCharacters[
              Math.floor(Math.random() * scrambleCharacters.length)
            ],
      )
      .join("");

    animatedLabel.value =
      characters.slice(0, revealed).join("") + remainingText;

    if (progress >= 1) {
      clearInterval(animationInterval);

      animatedLabel.value = text;
      isAnimating.value = false;
    }
  }, interval);
}

watch(
  () => props.label,
  (newLabel) => {
    if (newLabel !== null) {
      animateLabel(newLabel);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  clearInterval(animationInterval);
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
.aero-btn-icon,
.aero-btn-label {
  position: relative;
  z-index: 1;
}

.aero-btn-icon {
  flex-shrink: 0;
}

.btn-tactile--tech {
  --btn-default-bg: rgb(41, 41, 41);
  --btn-hover-bg: rgb(51, 51, 51);

  box-sizing: border-box;
  padding: 15px 20px;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;

  color: #fff;
  background: var(--btn-default-bg);

  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;

  font-family: var(--font-main);
  font-size: 16px;
  font-weight: 600;

  cursor: pointer;
  overflow: hidden;

  transition: background 0.3s;
}

.btn-tactile--tech:hover,
.btn-tactile--tech:focus-visible {
  background: var(--btn-hover-bg);
}

.btn-tactile--tech .aero-btn-label {
  letter-spacing: 0.1rem;
  white-space: nowrap;
  transition: color 0.2s;
}

.btn-tactile--tech .aero-btn-label.is-scrambling {
  color: #12f423;
}

.btn-tactile--tech:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .btn-tactile--tech {
    transition: none;
  }
}
</style>
