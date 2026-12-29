<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { LOBBY_THEMES } from "../../../game/data/lobbyThemes";

const props = defineProps({
  theme: {
    type: Object,
    default: () => LOBBY_THEMES.chapter1,
  },
  cloudSpeed: {
    type: Number,
    default: 1,
  },
  blurred: {
    type: Boolean,
    default: false,
  },
});

const backdropRef = ref(null);
let currentPlaybackRate = Math.max(0.1, Number(props.cloudSpeed) || 1);
let speedRafId = null;

function applyCloudPlaybackRate(rate) {
  const root = backdropRef.value;
  if (!root) return;
  const animatedEls = root.querySelectorAll(".aero-cloud, .aero-orb");
  animatedEls.forEach((el) => {
    if (typeof el.getAnimations !== "function") return;
    el.getAnimations().forEach((anim) => {
      anim.playbackRate = rate;
    });
  });
}

function easeCloudPlaybackRate(targetRate, durationMs = 420) {
  if (speedRafId !== null) {
    cancelAnimationFrame(speedRafId);
    speedRafId = null;
  }
  const safeTarget = Math.max(0.1, Number(targetRate) || 1);
  const startRate = currentPlaybackRate;
  if (Math.abs(safeTarget - startRate) < 0.01) {
    currentPlaybackRate = safeTarget;
    applyCloudPlaybackRate(safeTarget);
    return;
  }

  const startTime = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    currentPlaybackRate = startRate + (safeTarget - startRate) * eased;
    applyCloudPlaybackRate(currentPlaybackRate);
    if (t < 1) {
      speedRafId = requestAnimationFrame(step);
    } else {
      currentPlaybackRate = safeTarget;
      speedRafId = null;
    }
  };
  speedRafId = requestAnimationFrame(step);
}

watch(
  () => props.cloudSpeed,
  (nextSpeed) => {
    easeCloudPlaybackRate(nextSpeed);
  },
);

onMounted(() => {
  applyCloudPlaybackRate(currentPlaybackRate);
});

onBeforeUnmount(() => {
  if (speedRafId !== null) {
    cancelAnimationFrame(speedRafId);
    speedRafId = null;
  }
});

const backdropStyle = computed(() => ({
  "--lobby-sky-top": props.theme.skyTop,
  "--lobby-sky-mid": props.theme.skyMid,
  "--lobby-sky-mid-stop": props.theme.skyMidStop || "54%",
  "--lobby-sky-bottom": props.theme.skyBottom,
  "--lobby-sun-glow": props.theme.sunGlow,
  "--lobby-horizon-glow": props.theme.horizonGlow,
  "--lobby-cloud-opacity": props.theme.cloudOpacity,
  "--lobby-orb-color": props.theme.orbColor,
  "--lobby-star-opacity": props.theme.starOpacity ?? 0.45,
}));
</script>

<template>
  <div
    ref="backdropRef"
    class="lobby-backdrop"
    :class="{ 'is-blurred': blurred }"
    :style="backdropStyle"
    aria-hidden="true"
  >
    <div class="sky-gradient"></div>
    <div v-if="theme.showStars" class="star-field"></div>
    <div class="sun-bloom"></div>
    <div class="horizon-wash"></div>

    <!-- Lightweight GPU-animated cloud sprites reused from src/assets/images/cloud.png -->
    <div v-if="theme.cloudSprite" class="cloud-layer">
      <img
        :src="theme.cloudSprite"
        alt=""
        draggable="false"
        class="aero-cloud cloud-1"
      />
      <img
        :src="theme.cloudSprite"
        alt=""
        draggable="false"
        class="aero-cloud cloud-2"
      />
      <img
        :src="theme.cloudSprite"
        alt=""
        draggable="false"
        class="aero-cloud cloud-3"
      />
    </div>

    <!-- Subtle Frutiger Aero translucent light bubbles -->
    <div class="aero-orb orb-1"></div>
    <div class="aero-orb orb-2"></div>
  </div>
</template>

<style scoped>
.lobby-backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  transition:
    filter 0.35s ease,
    transform 0.35s ease;
}

.lobby-backdrop.is-blurred {
  filter: blur(4px);
  transform: scale(1.03);
}

.sky-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    var(--lobby-sky-top, #67c8f8) 0%,
    var(--lobby-sky-mid, #bae6fd) var(--lobby-sky-mid-stop, 54%),
    var(--lobby-sky-bottom, #f0f9ff) 100%
  );
}

.star-field {
  position: absolute;
  inset: 0;
  opacity: var(--lobby-star-opacity, 0.45);
  background-image:
    radial-gradient(1px 1px at 12% 18%, #ffffff 99%, transparent),
    radial-gradient(1.5px 1.5px at 35% 42%, #ffffff 99%, transparent),
    radial-gradient(1px 1px at 58% 15%, #ffffff 99%, transparent),
    radial-gradient(1px 1px at 76% 32%, #ffffff 99%, transparent),
    radial-gradient(1.5px 1.5px at 89% 68%, #ffffff 99%, transparent),
    radial-gradient(1px 1px at 22% 78%, #ffffff 99%, transparent),
    radial-gradient(1px 1px at 48% 85%, #ffffff 99%, transparent);
  pointer-events: none;
}

.sun-bloom {
  position: absolute;
  top: -12%;
  right: -10%;
  width: 340px;
  height: 340px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    var(--lobby-sun-glow, rgba(255, 250, 214, 0.85)) 0%,
    rgba(255, 255, 255, 0.25) 45%,
    transparent 72%
  );
}

.horizon-wash {
  position: absolute;
  inset: auto 0 0 0;
  height: 44%;
  background: radial-gradient(
    ellipse at 50% 100%,
    var(--lobby-horizon-glow, rgba(160, 236, 208, 0.42)) 0%,
    transparent 72%
  );
}

.cloud-layer {
  position: absolute;
  inset: 0;
  opacity: var(--lobby-cloud-opacity, 0.9);
}

.aero-cloud {
  position: absolute;
  height: auto;
  display: block;
  image-rendering: pixelated;
  filter: drop-shadow(0 8px 16px rgba(14, 116, 144, 0.14));
  will-change: transform;
}

.cloud-1 {
  top: 11%;
  left: -18%;
  width: 150px;
  animation: cloudDriftSlow 46s linear infinite;
}

.cloud-2 {
  top: 26%;
  left: -24%;
  width: 190px;
  opacity: 0.82;
  animation: cloudDriftMed 62s linear infinite;
  animation-delay: -26s;
}

.cloud-3 {
  top: 44%;
  left: -16%;
  width: 124px;
  opacity: 0.68;
  animation: cloudDriftSlow 54s linear infinite;
  animation-delay: -14s;
}

.aero-orb {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: radial-gradient(
    circle at 30% 30%,
    rgba(255, 255, 255, 0.8),
    var(--lobby-orb-color, rgba(255, 255, 255, 0.35)) 60%,
    rgba(255, 255, 255, 0.05) 100%
  );
  will-change: transform, opacity;
}

.orb-1 {
  width: 110px;
  height: 110px;
  bottom: 20%;
  left: -24px;
  opacity: 0.48;
  animation: orbFloat 11s ease-in-out infinite;
}

.orb-2 {
  width: 72px;
  height: 72px;
  top: 56%;
  right: -12px;
  opacity: 0.42;
  animation: orbFloat 9s ease-in-out infinite reverse;
}

@keyframes cloudDriftSlow {
  0% {
    transform: translate3d(-10vw, 0, 0);
  }
  100% {
    transform: translate3d(135vw, 0, 0);
  }
}

@keyframes cloudDriftMed {
  0% {
    transform: translate3d(-15vw, 0, 0);
  }
  100% {
    transform: translate3d(140vw, 0, 0);
  }
}

@keyframes orbFloat {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -10px, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .aero-cloud,
  .aero-orb {
    animation: none;
  }
  .cloud-1 {
    transform: translate3d(28vw, 0, 0);
  }
  .cloud-2 {
    transform: translate3d(62vw, 0, 0);
  }
  .cloud-3 {
    transform: translate3d(14vw, 0, 0);
  }
}
</style>
