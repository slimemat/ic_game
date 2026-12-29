<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSettingsStore } from "../../stores/settings";
import {
  INTERN_SHIFT_END_MINUTES,
  formatWorkdayTime,
  resolveWorkdayPeriod,
} from "../../game/logic/workdayClock";
import { computeSkyStateForMinutes } from "../../game/utils/duskSky";
import cloudSprite from "../../assets/images/cloud.png";
import AudioManager from "../../game/managers/AudioManager";
import AppIcon from "../ui/AppIcon.vue";

const props = defineProps({
  transition: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["complete", "secondary"]);

const { t } = useI18n();
const settings = useSettingsStore();

const preciseMinutes = ref(
  props.transition?.fromMinutes ?? INTERN_SHIFT_END_MINUTES,
);
const selectedPerception = ref(null);
const isFading = ref(false);
const isClosing = ref(false);
const isTimelapseActive = ref(!settings.reducedMotion);
const overlayPhase = ref(settings.reducedMotion ? "card" : "timelapse");
const isSummaryExpanded = ref(false);
const cloudLayerEl = ref(null);

let clockTimer = null;
let fadeTimer = null;
let cardTimer = null;

const CLOUDS = [
  { id: 1, top: "10%", width: 150, duration: 38, delay: -6, opacity: 0.9 },
  { id: 2, top: "24%", width: 190, duration: 48, delay: -22, opacity: 0.78 },
  { id: 3, top: "38%", width: 130, duration: 34, delay: -14, opacity: 0.85 },
  { id: 4, top: "16%", width: 110, duration: 42, delay: -30, opacity: 0.7 },
];

const PERCEPTION_OPTIONS = ["easy", "challenging", "hard"];

const STARS = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 37 + 13) % 94) + 3,
  y: ((i * 23 + 7) % 50) + 4,
}));

const BUILDINGS = Array.from({ length: 18 }, (_, i) => ({
  w: 44 + ((i * 19) % 44),
  h: 64 + ((i * 31) % 120),
}));

const mode = computed(() => props.transition?.mode || "end_day");
const isOvertime = computed(() => props.transition?.period === "overtime");
const showPerception = computed(
  () => props.transition?.showPerception !== false,
);
const activePeriod = computed(() =>
  resolveWorkdayPeriod(Math.round(preciseMinutes.value), {
    forceOvertime: isOvertime.value,
  }),
);
const formattedClock = computed(() =>
  formatWorkdayTime(Math.round(preciseMinutes.value)),
);
const minuteAngle = computed(() => (preciseMinutes.value % 60) * 6);
const hourAngle = computed(() => ((preciseMinutes.value / 60) % 12) * 30);
const summary = computed(
  () =>
    props.transition?.summary || {
      day: props.transition?.fromDay || 1,
      totalXp: 0,
      tasksCount: 0,
      entries: [],
      learnedKeys: [],
      learnedTexts: [],
      choiceKeys: [],
    },
);

const skyState = computed(() =>
  computeSkyStateForMinutes(preciseMinutes.value, {
    isOvertime: isOvertime.value,
  }),
);

function setCloudPlaybackRate(rate) {
  const el = cloudLayerEl.value;
  if (!el || typeof el.getAnimations !== "function") return;
  const animations = el.getAnimations({ subtree: true });
  for (const anim of animations) {
    try {
      anim.playbackRate = rate;
    } catch {
      // fallback silencioso em navegadores sem suporte a playbackRate dinâmico
    }
  }
}

const hasSummaryDetails = computed(
  () =>
    Boolean(summary.value.totalXp > 0) ||
    Boolean(summary.value.entries?.length) ||
    Boolean(summary.value.choiceKeys?.length) ||
    Boolean(summary.value.learnedKeys?.length) ||
    Boolean(summary.value.learnedTexts?.length),
);

const headerTitle = computed(
  () =>
    props.transition?.kickerText || t("story.workday.transition_end_kicker"),
);

const mainTitle = computed(
  () =>
    props.transition?.titleText ||
    t("story.workday.transition_end_title", {
      day: props.transition?.fromDay || 1,
    }),
);

const primaryButtonText = computed(
  () =>
    props.transition?.primaryLabel ||
    `${t("story.workday.btn_next_day", { day: props.transition?.toDay || 2 })} ➔`,
);

function revealSummaryCard() {
  clearTimeout(cardTimer);
  const to = Number(props.transition?.toMinutes ?? INTERN_SHIFT_END_MINUTES);
  if (clockTimer !== null) {
    cancelAnimationFrame(clockTimer);
    clockTimer = null;
  }
  preciseMinutes.value = to;
  isTimelapseActive.value = false;
  setCloudPlaybackRate(1);
  overlayPhase.value = "card";
}

function startClockAnimation() {
  const from = Number(
    props.transition?.fromMinutes ?? INTERN_SHIFT_END_MINUTES,
  );
  const to = Number(props.transition?.toMinutes ?? INTERN_SHIFT_END_MINUTES);

  if (settings.reducedMotion || to <= from) {
    preciseMinutes.value = to;
    isTimelapseActive.value = false;
    overlayPhase.value = "card";
    return;
  }

  isTimelapseActive.value = true;
  setCloudPlaybackRate(4.5);

  const duration = mode.value === "lunch" ? 1200 : 1650;
  const startTime = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    preciseMinutes.value = from + (to - from) * eased;
    // Desacelera suavemente as nuvens acompanhando o fim do timelapse
    setCloudPlaybackRate(4.5 - eased * 3.5);
    if (progress < 1) {
      clockTimer = requestAnimationFrame(tick);
    } else {
      preciseMinutes.value = to;
      clockTimer = null;
      isTimelapseActive.value = false;
      setCloudPlaybackRate(1);
      cardTimer = setTimeout(() => {
        overlayPhase.value = "card";
      }, 380);
    }
  };
  clockTimer = requestAnimationFrame(tick);
}

function handleContinue() {
  if (isClosing.value) return;
  if (props.transition?.skipFadeOut) {
    emit("complete", selectedPerception.value);
    return;
  }

  isClosing.value = true;
  isFading.value = true;

  if (mode.value === "end_day") {
    AudioManager.play("morning_cock", { volume: 0.7 });
  }

  const waitMs = settings.reducedMotion ? 350 : 1450;
  fadeTimer = setTimeout(() => {
    emit("complete", selectedPerception.value);
  }, waitMs);
}

onMounted(() => {
  startClockAnimation();
});

onBeforeUnmount(() => {
  if (clockTimer !== null) cancelAnimationFrame(clockTimer);
  clearTimeout(fadeTimer);
  clearTimeout(cardTimer);
});
</script>

<template>
  <div
    class="workday-overlay"
    :class="{ 'is-overtime': isOvertime, 'is-reduced': settings.reducedMotion }"
    role="dialog"
    aria-modal="true"
    :aria-label="mainTitle"
  >
    <div class="sky-backdrop" aria-hidden="true">
      <div
        class="sky-layer sky-layer--dia"
        :style="{ opacity: skyState.dia }"
      ></div>
      <div
        class="sky-layer sky-layer--entardecer"
        :style="{ opacity: skyState.entardecer }"
      ></div>
      <div
        class="sky-layer sky-layer--noite"
        :style="{ opacity: skyState.noite }"
      ></div>

      <div class="sky-stars" :style="{ opacity: skyState.estrelas }">
        <i
          v-for="(star, i) in STARS"
          :key="i"
          class="sky-star"
          :style="{ left: `${star.x}%`, top: `${star.y}%` }"
        ></i>
      </div>

      <div
        class="sky-astro sky-astro--sun"
        :style="{
          left: `${skyState.solX}vw`,
          transform: `translate(-50%, ${skyState.solY}vh)`,
          opacity: skyState.solOpacity,
        }"
      ></div>
      <div
        class="sky-astro sky-astro--moon"
        :style="{
          transform: `translateY(${skyState.luaY}vh)`,
          opacity: skyState.luaOpacity,
        }"
      ></div>

      <div
        ref="cloudLayerEl"
        class="sky-clouds"
        :style="{ opacity: skyState.cloudsOpacity }"
      >
        <img
          v-for="cloud in CLOUDS"
          :key="cloud.id"
          :src="cloudSprite"
          alt=""
          class="sky-cloud"
          :style="{
            top: cloud.top,
            width: `${cloud.width}px`,
            opacity: cloud.opacity,
            animationDuration: `${cloud.duration}s`,
            animationDelay: `${cloud.delay}s`,
          }"
        />
      </div>

      <div class="sky-city" :style="{ opacity: skyState.cityOpacity }">
        <span
          v-for="(b, i) in BUILDINGS"
          :key="i"
          class="city-building"
          :style="{ width: `${b.w}px`, height: `${b.h}px` }"
        >
          <i class="city-lights" :style="{ opacity: skyState.luzes }"></i>
        </span>
      </div>
    </div>

    <!-- Momento 1: Timelapse limpo no céu com relógio analógico no topo -->
    <Transition name="timelapse-fade">
      <div
        v-if="overlayPhase === 'timelapse'"
        class="timelapse-stage"
        @click="revealSummaryCard"
      >
        <div class="timelapse-clock-card">
          <span class="timelapse-clock-meta">
            {{ $t("story.workday.day_label", { day: summary.day }) }}
            &middot;
            {{ $t(`story.workday.periods.${activePeriod}`) }}
          </span>

          <div class="timelapse-clock-row">
            <svg
              class="timelapse-clock-analog"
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
            <span class="timelapse-clock-time">{{ formattedClock }}</span>
          </div>

          <p class="timelapse-clock-hint">
            {{ $t("story.workday.tap_to_continue") }}
          </p>
        </div>
      </div>
    </Transition>

    <!-- Momento 2: Card enxuto com resumo do dia opcional -->
    <Transition name="summary-pop">
      <article
        v-if="overlayPhase === 'card'"
        class="summary-window os-window-chrome"
      >
        <header class="os-window-bar">
          <div class="os-window-dots" aria-hidden="true">
            <span class="os-dot os-dot--red"></span>
            <span class="os-dot os-dot--yellow"></span>
            <span class="os-dot os-dot--green"></span>
          </div>
          <span class="os-window-bar-title">
            {{ headerTitle }}
          </span>
        </header>

        <div class="summary-body">
          <div class="clock-banner">
            <span class="clock-pill">
              <AppIcon name="clock" :size="16" />
              <span>{{ formattedClock }}</span>
            </span>
            <span class="period-pill">
              {{ $t(`story.workday.periods.${activePeriod}`) }}
            </span>
          </div>

          <h2 class="summary-title">
            {{ mainTitle }}
          </h2>
          <p v-if="transition.subtitleText" class="summary-subtitle">
            {{ transition.subtitleText }}
          </p>

          <div v-if="summary.totalXp > 0" class="xp-earned-banner">
            <span>{{
              $t("story.workday.summary_xp_earned", { xp: summary.totalXp })
            }}</span>
          </div>

          <!-- Detalhes completos (opcionais, recolhidos por padrão) -->
          <div
            v-if="hasSummaryDetails && isSummaryExpanded"
            class="summary-details-group"
          >
            <!-- O que foi concluído no dia -->
            <section v-if="summary.entries?.length" class="summary-section">
              <h3 class="section-heading">
                {{ $t("story.workday.summary_tasks_title") }}
              </h3>
              <ul class="summary-list">
                <li
                  v-for="entry in summary.entries"
                  :key="entry.id"
                  class="summary-item"
                >
                  <span class="item-title">{{ $t(entry.titleKey) }}</span>
                  <span class="item-meta">
                    {{ entry.stars || 3 }}★ · +{{ entry.xpEarned || 0 }} XP
                  </span>
                </li>
              </ul>
            </section>

            <!-- Escolhas marcantes do dia -->
            <section v-if="summary.choiceKeys?.length" class="summary-section">
              <h3 class="section-heading">
                {{ $t("story.workday.summary_choices_title") }}
              </h3>
              <ul class="choice-list">
                <li
                  v-for="key in summary.choiceKeys"
                  :key="key"
                  class="choice-pill"
                >
                  {{ $t(key) }}
                </li>
              </ul>
            </section>

            <!-- O que aprendeu hoje -->
            <section
              v-if="summary.learnedKeys?.length || summary.learnedTexts?.length"
              class="summary-section"
            >
              <h3 class="section-heading">
                {{ $t("story.workday.summary_learned_title") }}
              </h3>
              <ul class="learned-list">
                <li v-for="key in summary.learnedKeys || []" :key="`k-${key}`">
                  {{ $t(key) }}
                </li>
                <li
                  v-for="(txt, idx) in summary.learnedTexts || []"
                  :key="`t-${idx}`"
                >
                  {{ txt }}
                </li>
              </ul>
            </section>
          </div>

          <div
            v-if="!hasSummaryDetails && mode === 'lunch'"
            class="summary-section"
          >
            <p class="summary-note">
              {{ $t("story.workday.lunch_break_note") }}
            </p>
          </div>

          <!-- Percepção rápida do dia (preparada para telemetria futura) -->
          <section v-if="showPerception" class="perception-section">
            <p class="perception-question">
              {{ $t("story.workday.perception_question") }}
            </p>
            <div class="perception-chips" role="group">
              <button
                v-for="opt in PERCEPTION_OPTIONS"
                :key="opt"
                type="button"
                class="perception-chip"
                :class="{ 'is-selected': selectedPerception === opt }"
                :aria-pressed="selectedPerception === opt"
                @click="selectedPerception = opt"
              >
                {{ $t(`story.workday.perception_options.${opt}`) }}
              </button>
            </div>
          </section>

          <div class="summary-actions">
            <button
              v-if="hasSummaryDetails"
              type="button"
              class="btn-tactile btn-tactile--secondary btn-tactile--block"
              :disabled="isClosing"
              :aria-expanded="isSummaryExpanded"
              @click="isSummaryExpanded = !isSummaryExpanded"
            >
              {{
                isSummaryExpanded
                  ? $t("story.workday.btn_hide_summary")
                  : $t("story.workday.btn_view_summary")
              }}
            </button>

            <button
              type="button"
              class="btn-tactile btn-tactile--primary btn-tactile--lg btn-tactile--block"
              :disabled="isClosing"
              @click="handleContinue"
            >
              {{ primaryButtonText }}
            </button>

            <button
              v-if="transition.secondaryLabel"
              type="button"
              class="btn-tactile btn-tactile--secondary btn-tactile--block"
              :disabled="isClosing"
              @click="emit('secondary', selectedPerception)"
            >
              {{ transition.secondaryLabel }}
            </button>
          </div>
        </div>
      </article>
    </Transition>

    <!-- Fade-out unificado de virada de dia -->
    <div
      v-if="!transition.skipFadeOut"
      class="day-fade-overlay"
      :class="{ 'is-faded': isFading }"
    >
      <span v-if="isFading" class="day-fade-title">
        {{ $t("story.workday.day_fade_title", { day: transition.toDay }) }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.workday-overlay {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: var(--font-main);
  overflow: hidden;
  background: #050a18;
}

.sky-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.sky-layer {
  position: absolute;
  inset: 0;
  transition: opacity 2.2s ease;
}

.sky-layer--dia {
  background: linear-gradient(180deg, #3a86c8 0%, #a8d8f0 100%);
}

.sky-layer--entardecer {
  background: linear-gradient(180deg, #2a1f4d 0%, #c2455a 60%, #ff9f43 100%);
}

.sky-layer--noite {
  background: linear-gradient(180deg, #050a18 0%, #14264a 100%);
}

.sky-stars {
  position: absolute;
  inset: 0;
  transition: opacity 1.8s ease;
}

.sky-star {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #ffffff;
}

.sky-astro {
  position: absolute;
  left: calc(50% - 45px);
  top: 0;
  border-radius: 50%;
  transition:
    transform 2.4s ease,
    opacity 1.8s ease;
}

.sky-astro--sun {
  left: 0;
  width: 84px;
  height: 84px;
  background: radial-gradient(circle, #fff3b0 0%, #ffd166 60%, #ffb347 100%);
  box-shadow: 0 0 80px 24px rgba(255, 209, 102, 0.45);
  transition: opacity 0.4s ease;
}

.sky-clouds {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: opacity 0.8s ease;
}

.sky-cloud {
  position: absolute;
  left: 0;
  height: auto;
  image-rendering: pixelated;
  animation: workday-cloud-drift linear infinite;
  will-change: transform;
}

@keyframes workday-cloud-drift {
  from {
    transform: translateX(-220px);
  }
  to {
    transform: translateX(calc(100vw + 220px));
  }
}

.sky-astro--moon {
  left: calc(50% + 90px);
  width: 60px;
  height: 60px;
  background: #e8eef7;
  box-shadow:
    inset -14px -6px 0 #c3cee0,
    0 0 40px 8px rgba(200, 220, 255, 0.25);
}

.sky-city {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
  opacity: 0.92;
}

.city-building {
  position: relative;
  background: #0a1220;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
  flex-shrink: 0;
}

.city-lights {
  position: absolute;
  inset: 8px 6px;
  background-image: radial-gradient(circle, #ffd166 1.6px, transparent 2.4px);
  background-size: 12px 15px;
  transition: opacity 1.8s ease;
}

.timelapse-stage {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding: max(76px, calc(env(safe-area-inset-top, 0px) + 12vh)) 20px 24px;
  cursor: pointer;
}

.timelapse-clock-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: min(260px, 84vw);
  padding: 20px 28px 18px;
  border-radius: 26px;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.88) 0%,
    rgba(224, 242, 254, 0.74) 55%,
    rgba(186, 230, 253, 0.8) 100%
  );
  border: 1.5px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    0 20px 44px rgba(14, 74, 110, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  color: #0f172a;
  text-align: center;
}

:global([data-ui-theme="tech-no-logic"]) .timelapse-clock-card {
  background: rgba(10, 15, 24, 0.88);
  border-color: rgba(56, 189, 248, 0.45);
  box-shadow:
    0 20px 44px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(56, 189, 248, 0.2);
  color: #f1f5f9;
}

:global([data-ui-theme="tech-no-logic"]) .timelapse-clock-meta,
:global([data-ui-theme="tech-no-logic"]) .timelapse-clock-analog {
  color: #38bdf8;
}

:global([data-ui-theme="tech-no-logic"]) .timelapse-clock-hint {
  color: #94a3b8;
}

.timelapse-clock-meta {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #0369a1;
}

.timelapse-clock-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.timelapse-clock-analog {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  color: #0284c7;
}

.timelapse-clock-time {
  font-family: var(--font-mono);
  font-size: clamp(2.1rem, 8vw, 2.8rem);
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.timelapse-clock-hint {
  margin: 2px 0 0;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  color: #475569;
  opacity: 0.8;
}

.summary-details-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.timelapse-fade-leave-active {
  transition:
    opacity 0.24s ease,
    transform 0.24s ease;
}

.timelapse-fade-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.summary-pop-enter-active {
  transition:
    opacity 0.28s ease,
    transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.summary-pop-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.96);
}

.summary-window {
  position: relative;
  z-index: 2;
  width: min(460px, 100%);
  max-height: 90dvh;
  display: flex;
  flex-direction: column;
  background: var(--os-window-body-bg, #f8fafc);
  border-radius: 16px;
  border: 2px solid var(--os-window-border, #cbd5e1);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.summary-body {
  padding: 16px 18px 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.clock-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.clock-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: #0f172a;
  color: #fde047;
  font-family: var(--font-mono);
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.period-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--os-surface-subtle, #e0f2fe);
  border: 1px solid var(--os-surface-subtle-border, #7dd3fc);
  color: var(--os-card-border-accent, #0369a1);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
}

.summary-title {
  margin: 0;
  font-size: 1.32rem;
  font-weight: 800;
  color: var(--os-text-primary, #0f172a);
}

.summary-subtitle {
  margin: -4px 0 0;
  font-size: 0.88rem;
  line-height: 1.45;
  color: var(--os-text-secondary, #334155);
}

.summary-note {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.45;
  color: var(--os-text-secondary, #334155);
}

.xp-earned-banner {
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.38);
  color: #047857;
  font-family: var(--font-mono);
  font-size: 0.88rem;
  font-weight: 800;
  text-align: center;
}

:global([data-ui-theme="tech-no-logic"]) .xp-earned-banner {
  color: #4ade80;
}

.summary-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--os-stats-bg, #ffffff);
  border: 1px solid var(--os-stats-border, #e2e8f0);
}

.section-heading {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--os-text-muted, #64748b);
}

.summary-list,
.learned-list,
.choice-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.86rem;
}

.item-title {
  font-weight: 700;
  color: var(--os-text-primary, #0f172a);
}

.item-meta {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--os-card-border-accent, #0284c7);
}

.choice-pill {
  padding: 5px 9px;
  border-radius: 8px;
  background: var(--os-surface-subtle, rgba(56, 189, 248, 0.12));
  border-left: 3px solid var(--os-card-border-accent, #0284c7);
  font-size: 0.83rem;
  color: var(--os-text-secondary, #334155);
}

.learned-list {
  padding-left: 16px;
  list-style: disc;
  font-size: 0.84rem;
  line-height: 1.4;
  color: var(--os-text-secondary, #334155);
}

.perception-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.perception-question {
  margin: 0;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--os-text-secondary, #334155);
  text-align: center;
}

.perception-chips {
  display: flex;
  gap: 6px;
}

.perception-chip {
  flex: 1;
  min-height: 36px;
  padding: 6px 8px;
  border-radius: 999px;
  border: 1.5px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
  color: var(--os-text-secondary, #334155);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.perception-chip.is-selected {
  background: var(--os-card-border-accent, #0284c7);
  border-color: var(--os-card-border-accent, #0284c7);
  color: #ffffff;
}

.summary-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.day-fade-overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
  background: #000000;
  opacity: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.6s ease-in-out;
}

.day-fade-overlay.is-faded {
  opacity: 1;
  pointer-events: auto;
}

.day-fade-title {
  color: #fef08a;
  font-size: clamp(2rem, 8vw, 3.2rem);
  font-weight: 900;
  letter-spacing: 0.25em;
  text-transform: uppercase;
}

.workday-overlay.is-reduced .sky-layer,
.workday-overlay.is-reduced .sky-stars,
.workday-overlay.is-reduced .sky-astro,
.workday-overlay.is-reduced .city-lights,
.workday-overlay.is-reduced .day-fade-overlay,
.workday-overlay.is-reduced .perception-chip {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .sky-layer,
  .sky-stars,
  .sky-astro,
  .sky-clouds,
  .city-lights,
  .day-fade-overlay,
  .perception-chip {
    transition: none;
  }

  .sky-cloud {
    animation: none;
    transform: translateX(18vw);
  }
}
</style>
