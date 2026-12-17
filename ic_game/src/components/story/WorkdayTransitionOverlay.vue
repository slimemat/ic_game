<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSettingsStore } from "../../stores/settings";
import { formatWorkdayTime } from "../../game/logic/workdayClock";
import AudioManager from "../../game/managers/AudioManager";
import AppIcon from "../ui/AppIcon.vue";

const props = defineProps({
  transition: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["complete"]);

const { t } = useI18n();
const settings = useSettingsStore();

const animatedMinutes = ref(props.transition?.fromMinutes ?? 1020);
const selectedPerception = ref(null);
const isFading = ref(false);
const isClosing = ref(false);

let clockTimer = null;
let fadeTimer = null;

const PERCEPTION_OPTIONS = ["easy", "challenging", "hard"];

const isOvertime = computed(() => props.transition?.period === "overtime");
const formattedClock = computed(() => formatWorkdayTime(animatedMinutes.value));
const summary = computed(
  () =>
    props.transition?.summary || {
      day: props.transition?.fromDay || 1,
      totalXp: 0,
      tasksCount: 0,
      entries: [],
      learnedKeys: [],
      choiceKeys: [],
    },
);

function startClockAnimation() {
  const from = Number(props.transition?.fromMinutes ?? 1020);
  const to = Number(props.transition?.toMinutes ?? 1080);

  if (settings.reducedMotion || to <= from) {
    animatedMinutes.value = to;
    return;
  }

  const duration = 1200;
  const startTime = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    animatedMinutes.value = Math.round(from + (to - from) * eased);
    if (progress < 1) {
      clockTimer = requestAnimationFrame(tick);
    }
  };
  clockTimer = requestAnimationFrame(tick);
}

function handleContinue() {
  if (isClosing.value) return;
  isClosing.value = true;
  isFading.value = true;

  AudioManager.play("morning_cock", { volume: 0.7 });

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
});
</script>

<template>
  <div
    class="workday-overlay"
    :class="{ 'is-overtime': isOvertime }"
    role="dialog"
    aria-modal="true"
    :aria-label="
      $t('story.workday.transition_end_title', { day: transition.fromDay })
    "
  >
    <div class="sky-backdrop" aria-hidden="true">
      <div class="sky-stars" v-if="isOvertime"></div>
      <div class="sky-orb"></div>
    </div>

    <article class="summary-window os-window-chrome">
      <header class="os-window-bar">
        <div class="os-window-dots" aria-hidden="true">
          <span class="os-dot os-dot--red"></span>
          <span class="os-dot os-dot--yellow"></span>
          <span class="os-dot os-dot--green"></span>
        </div>
        <span class="os-window-bar-title">
          {{ $t("story.workday.transition_end_kicker") }}
        </span>
      </header>

      <div class="summary-body">
        <div class="clock-banner">
          <span class="clock-pill">
            <AppIcon name="clock" :size="16" />
            <span>{{ formattedClock }}</span>
          </span>
          <span class="period-pill">
            {{
              $t(`story.workday.periods.${transition.period || "afternoon"}`)
            }}
          </span>
        </div>

        <h2 class="summary-title">
          {{
            $t("story.workday.transition_end_title", {
              day: transition.fromDay,
            })
          }}
        </h2>

        <div class="xp-earned-banner">
          <span>{{
            $t("story.workday.summary_xp_earned", { xp: summary.totalXp })
          }}</span>
        </div>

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
        <section v-if="summary.learnedKeys?.length" class="summary-section">
          <h3 class="section-heading">
            {{ $t("story.workday.summary_learned_title") }}
          </h3>
          <ul class="learned-list">
            <li v-for="key in summary.learnedKeys" :key="key">
              {{ $t(key) }}
            </li>
          </ul>
        </section>

        <!-- Percepção rápida do dia (preparada para telemetria futura) -->
        <section class="perception-section">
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

        <button
          type="button"
          class="btn-tactile btn-tactile--primary btn-tactile--lg btn-tactile--block"
          :disabled="isClosing"
          @click="handleContinue"
        >
          {{ $t("story.workday.btn_next_day", { day: transition.toDay }) }} ➔
        </button>
      </div>
    </article>

    <!-- Fade-out unificado de virada de dia -->
    <div class="day-fade-overlay" :class="{ 'is-faded': isFading }">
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
}

.sky-backdrop {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #1e1b4b 0%, #9a3412 52%, #fb923c 100%);
}

.workday-overlay.is-overtime .sky-backdrop {
  background: linear-gradient(180deg, #050a18 0%, #1e1b4b 60%, #312e81 100%);
}

.sky-stars {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(2px 2px at 20% 25%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 72% 18%, #e0e7ff, transparent),
    radial-gradient(2px 2px at 45% 40%, #fff, transparent),
    radial-gradient(1.5px 1.5px at 85% 35%, #c7d2fe, transparent);
  opacity: 0.7;
}

.sky-orb {
  position: absolute;
  top: 8vh;
  right: 14vw;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle, #fef08a 0%, #f97316 100%);
  box-shadow: 0 0 50px rgba(251, 146, 60, 0.55);
  opacity: 0.85;
}

.workday-overlay.is-overtime .sky-orb {
  background: #e2e8f0;
  box-shadow:
    inset -14px -6px 0 #94a3b8,
    0 0 36px rgba(199, 210, 254, 0.35);
}

.summary-window {
  position: relative;
  z-index: 2;
  width: min(460px, 100%);
  max-height: 90vh;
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

@media (prefers-reduced-motion: reduce) {
  .day-fade-overlay,
  .perception-chip {
    transition: none;
  }
}
</style>
