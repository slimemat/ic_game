<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSettingsStore } from "../../stores/settings";
import {
  WORKDAY_PERIODS,
  WORKDAY_PRE_START_MINUTES,
  WORKDAY_START_MINUTES,
  formatWorkdayTime,
} from "../../game/logic/workdayClock";

const props = defineProps({
  day: {
    type: Number,
    default: 1,
  },
  fromMinutes: {
    type: Number,
    default: WORKDAY_PRE_START_MINUTES,
  },
  minutes: {
    type: Number,
    default: WORKDAY_START_MINUTES,
  },
  period: {
    type: String,
    default: WORKDAY_PERIODS.MORNING,
  },
  timelapseMs: {
    type: Number,
    default: 1500,
  },
  autoAdvanceMs: {
    type: Number,
    default: 4500,
  },
  paused: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["complete", "timelapse-state"]);

const settings = useSettingsStore();
const isVisible = ref(true);
const isCompleted = ref(false);
const isSettled = ref(false);
const preciseMinutes = ref(props.fromMinutes);
const progressRatio = ref(0);

let rafId = null;
let leaveTimer = null;
let elapsedMs = 0;
let lastFrameTime = null;

const formattedTime = computed(() =>
  formatWorkdayTime(Math.round(preciseMinutes.value)),
);
const minuteAngle = computed(() => (preciseMinutes.value % 60) * 6);
const hourAngle = computed(() => ((preciseMinutes.value / 60) % 12) * 30);
const isTechTheme = computed(() => settings.uiThemeId === "tech-no-logic");

const effectiveTotalMs = computed(() =>
  settings.reducedMotion
    ? Math.min(props.autoAdvanceMs || 1200, 1200)
    : props.autoAdvanceMs,
);

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastFrameTime = null;
}

function tick(now) {
  if (props.paused || isCompleted.value) {
    stopLoop();
    return;
  }

  if (lastFrameTime === null) {
    lastFrameTime = now;
  }
  elapsedMs += now - lastFrameTime;
  lastFrameTime = now;

  // 1. Timelapse do relógio (fromMinutes -> minutes)
  if (!isSettled.value) {
    const canAnimateClock =
      !settings.reducedMotion &&
      props.timelapseMs > 0 &&
      props.minutes > props.fromMinutes;

    if (!canAnimateClock || elapsedMs >= props.timelapseMs) {
      preciseMinutes.value = props.minutes;
      isSettled.value = true;
      emit("timelapse-state", false);
    } else {
      const t = Math.min(1, elapsedMs / props.timelapseMs);
      const eased = 1 - Math.pow(1 - t, 3);
      preciseMinutes.value =
        props.fromMinutes + (props.minutes - props.fromMinutes) * eased;
    }
  }

  // 2. Progresso para auto-avanço
  if (effectiveTotalMs.value > 0) {
    progressRatio.value = Math.min(1, elapsedMs / effectiveTotalMs.value);
    if (elapsedMs >= effectiveTotalMs.value) {
      completeBeat();
      return;
    }
  }

  rafId = requestAnimationFrame(tick);
}

function startLoop() {
  if (props.paused || isCompleted.value || rafId !== null) return;
  lastFrameTime = null;
  rafId = requestAnimationFrame(tick);
}

function completeBeat() {
  if (isCompleted.value) return;
  isCompleted.value = true;
  stopLoop();
  if (!isSettled.value) {
    isSettled.value = true;
    emit("timelapse-state", false);
  }
  isVisible.value = false;
  const fadeMs = settings.reducedMotion ? 80 : 280;
  leaveTimer = setTimeout(() => {
    emit("complete");
  }, fadeMs);
}

function handleKeydown(event) {
  if (props.paused || isCompleted.value) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    completeBeat();
  }
}

watch(
  () => props.paused,
  (paused) => {
    if (paused) {
      stopLoop();
    } else {
      startLoop();
    }
  },
);

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  const willAnimateClock =
    !settings.reducedMotion &&
    props.timelapseMs > 0 &&
    props.minutes > props.fromMinutes;
  if (willAnimateClock) {
    preciseMinutes.value = props.fromMinutes;
    emit("timelapse-state", true);
  } else {
    preciseMinutes.value = props.minutes;
    isSettled.value = true;
    emit("timelapse-state", false);
  }
  startLoop();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
  stopLoop();
  clearTimeout(leaveTimer);
  emit("timelapse-state", false);
});
</script>

<template>
  <Transition name="clock-beat-fade">
    <div
      v-if="isVisible"
      class="clock-beat-overlay"
      role="status"
      aria-live="polite"
      @click="completeBeat"
    >
      <div
        class="clock-beat-card"
        :class="[
          `is-${period}`,
          { 'is-tech-theme': isTechTheme, 'is-settled': isSettled },
        ]"
      >
        <div class="clock-beat-meta">
          <span class="clock-beat-day">
            {{ $t("story.workday.day_label", { day }) }}
          </span>
          <span class="clock-beat-sep" aria-hidden="true">·</span>
          <span class="clock-beat-period">
            {{ $t(`story.workday.periods.${period}`) }}
          </span>
        </div>

        <div class="clock-beat-time-row">
          <svg
            class="clock-beat-analog"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="18"
              cy="18"
              r="15.5"
              stroke="currentColor"
              stroke-width="2.2"
              opacity="0.9"
            />
            <!-- Marcações cardeais 12, 3, 6, 9 -->
            <line
              x1="18"
              y1="4.5"
              x2="18"
              y2="6.8"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              opacity="0.55"
            />
            <line
              x1="31.5"
              y1="18"
              x2="29.2"
              y2="18"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              opacity="0.55"
            />
            <line
              x1="18"
              y1="31.5"
              x2="18"
              y2="29.2"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              opacity="0.55"
            />
            <line
              x1="4.5"
              y1="18"
              x2="6.8"
              y2="18"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              opacity="0.55"
            />
            <!-- Ponteiro pequeno (horas) -->
            <line
              x1="18"
              y1="18"
              x2="18"
              y2="10.2"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              :transform="`rotate(${hourAngle} 18 18)`"
            />
            <!-- Ponteiro grande (minutos) -->
            <line
              x1="18"
              y1="18"
              x2="18"
              y2="6.8"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              :transform="`rotate(${minuteAngle} 18 18)`"
            />
            <circle cx="18" cy="18" r="1.9" fill="currentColor" />
          </svg>
          <span class="clock-beat-time">{{ formattedTime }}</span>
        </div>

        <p class="clock-beat-hint">
          {{ $t("story.workday.tap_to_continue") }}
        </p>

        <div
          v-if="autoAdvanceMs > 0"
          class="clock-beat-progress"
          aria-hidden="true"
        >
          <span
            class="clock-beat-progress-fill"
            :style="{ transform: `scaleX(${progressRatio})` }"
          ></span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.clock-beat-overlay {
  position: absolute;
  inset: 0;
  z-index: 25;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: max(76px, calc(env(safe-area-inset-top, 0px) + 12vh)) 20px 24px;
  cursor: pointer;
}

.clock-beat-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  min-width: min(268px, 84vw);
  padding: 24px 32px 22px;
  border-radius: 26px;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.88) 0%,
    rgba(224, 242, 254, 0.72) 55%,
    rgba(186, 230, 253, 0.78) 100%
  );
  border: 1.5px solid var(--aero-glass-border, rgba(255, 255, 255, 0.92));
  box-shadow:
    0 20px 44px rgba(14, 74, 110, 0.18),
    0 4px 12px rgba(14, 74, 110, 0.1),
    var(--aero-glass-highlight, inset 0 1px 0 rgba(255, 255, 255, 0.98));
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  color: var(--aero-text-primary, #0f172a);
  text-align: center;
  animation: clock-beat-in 0.42s cubic-bezier(0.16, 1, 0.3, 1);
}

.clock-beat-meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.clock-beat-day {
  color: var(--aero-text-primary, #0f172a);
}

.clock-beat-sep {
  opacity: 0.45;
  color: var(--aero-accent, #0284c7);
}

.clock-beat-period {
  color: var(--aero-accent, #0284c7);
}

.clock-beat-time-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.clock-beat-analog {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  color: var(--aero-accent, #0284c7);
}

.clock-beat-time {
  font-family: var(--font-mono);
  font-size: clamp(2.2rem, 8vw, 3rem);
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.clock-beat-hint {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--aero-text-muted, #475569);
  opacity: 0.45;
  transition: opacity 0.28s ease;
}

.clock-beat-card.is-settled .clock-beat-hint {
  opacity: 0.88;
}

.clock-beat-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(14, 165, 233, 0.14);
}

.clock-beat-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #38bdf8, #0284c7);
  transform-origin: left center;
}

.clock-beat-card.is-tech-theme,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-card {
  background: linear-gradient(
    180deg,
    rgba(26, 26, 32, 0.9) 0%,
    rgba(14, 14, 18, 0.88) 100%
  );
  border-color: rgba(255, 255, 255, 0.24);
  box-shadow:
    0 20px 44px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  color: #f4f4f4;
}

.clock-beat-card.is-tech-theme .clock-beat-day,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-day {
  color: #f4f4f4;
}

.clock-beat-card.is-tech-theme .clock-beat-period,
.clock-beat-card.is-tech-theme .clock-beat-analog,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-period,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-analog {
  color: #12f423;
}

.clock-beat-card.is-tech-theme .clock-beat-hint,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-hint {
  color: #a1a1aa;
}

.clock-beat-card.is-tech-theme .clock-beat-progress,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-progress {
  background: rgba(255, 255, 255, 0.08);
}

.clock-beat-card.is-tech-theme .clock-beat-progress-fill,
:global([data-ui-theme="tech-no-logic"]) .clock-beat-progress-fill {
  background: #12f423;
}

@keyframes clock-beat-in {
  from {
    opacity: 0.72;
    transform: translateY(-12px) scale(0.86);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.clock-beat-fade-leave-active {
  transition:
    opacity 0.26s ease,
    transform 0.26s ease;
}

.clock-beat-fade-leave-to {
  opacity: 0;
  transform: scale(0.97);
}
</style>
