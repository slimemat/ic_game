<script setup>
import { computed } from "vue";
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import AeroActionButton from "../ui/lobby/AeroActionButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useRestSummary } from "../../composables/useRestSummary";

defineEmits(["start-story", "open-challenges"]);

const { summary } = useRestSummary();

const minuteAngle = computed(() => (summary.value.workdayMinutes % 60) * 6);
const hourAngle = computed(
  () => ((summary.value.workdayMinutes / 60) % 12) * 30,
);
</script>

<template>
  <div class="tab-content home-hero">
    <!-- 1. Relógio no Topo (consistente com a abertura e estilo celular) -->
    <div class="home-clock-hero">
      <div class="home-clock-card">
        <span class="home-clock-meta">
          {{
            $t("hub.home.chapter_badge", {
              chapter: summary.chapterNumber,
              day: summary.currentDay,
            })
          }}
        </span>

        <div class="home-clock-time-row">
          <svg
            class="home-clock-analog"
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
          <span class="home-clock-time">{{ summary.workdayTime }}</span>
        </div>
      </div>
    </div>

    <!-- 2. Espaço aberto para valorizar o céu/papel de parede -->
    <div class="hero-spacer" aria-hidden="true"></div>

    <!-- 3. Grupo Inferior Compacto (Proximidade + Zona do Polegar) -->
    <div class="home-bottom-stack">
      <AeroGlassCard
        padding="sm"
        class="status-card"
        data-tutorial-target="xp-card"
      >
        <div class="status-top-row">
          <div class="role-emblem" aria-hidden="true">
            <AppIcon name="briefcase" :size="20" />
          </div>
          <div class="role-meta">
            <span class="role-eyebrow">{{ $t("restPanel.rank_label") }}</span>
            <strong class="role-title">{{ summary.rank.title }}</strong>
          </div>
          <span class="xp-total-pill">
            {{ $t("hub.ranking.xp", { xp: summary.totalXp }) }}
          </span>
        </div>

        <div class="xp-progress-block">
          <div
            class="aero-xp-bar"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="summary.xp.percent"
            :aria-label="$t('story.dashboard.career_title')"
          >
            <div
              class="aero-xp-fill"
              :style="{ width: summary.xp.percent + '%' }"
            ></div>
          </div>
          <p class="xp-caption">
            <template v-if="summary.xp.isMax">
              {{ $t("story.dashboard.max_rank") }}
            </template>
            <template v-else>
              {{
                $t("story.dashboard.xp_progress", {
                  current: summary.xp.current,
                  target: summary.xp.target,
                })
              }}
            </template>
          </p>
        </div>
      </AeroGlassCard>

      <AeroGlassCard
        variant="elevated"
        padding="sm"
        class="play-card"
        data-tutorial-target="play-card"
      >
        <template v-if="summary.mission">
          <AeroActionButton
            variant="primary"
            size="lg"
            block
            icon="play"
            :label="
              summary.hasProgress
                ? $t('hub.home.btn_continue')
                : $t('hub.home.btn_start')
            "
            @click="$emit('start-story')"
          />
        </template>

        <div v-else class="all-done-block">
          <div class="all-done-header">
            <AppIcon name="sparkles" :size="16" />
            <strong>{{ $t("hub.home.grind_title") }}</strong>
          </div>
          <p class="all-done-copy">
            {{
              summary.xp.isMax
                ? $t("hub.home.all_done")
                : $t("hub.home.grind_desc", {
                    xp: Math.max(0, summary.xp.target - summary.xp.current),
                    rank: summary.xp.nextRankTitle,
                  })
            }}
          </p>
          <AeroActionButton
            variant="primary"
            size="lg"
            block
            icon="challenges"
            @click="$emit('open-challenges')"
          >
            {{ $t("hub.home.grind_btn_challenges") }}
          </AeroActionButton>
          <AeroActionButton
            variant="secondary"
            size="md"
            block
            icon="play"
            @click="$emit('start-story')"
          >
            {{ $t("hub.home.btn_continue") }}
          </AeroActionButton>
        </div>
      </AeroGlassCard>
    </div>
  </div>
</template>

<style scoped>
.home-hero {
  min-height: 100%;
  justify-content: space-between;
  gap: 12px;
}

/* ── Top Lockscreen Clock Hero ── */
.home-clock-hero {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}

.home-clock-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 24px 14px;
  border-radius: 22px;
  background: var(--lobby-chapter-pill-bg, rgba(255, 255, 255, 0.72));
  border: 1.5px solid
    var(--lobby-chapter-pill-border, rgba(255, 255, 255, 0.88));
  backdrop-filter: blur(14px) saturate(135%);
  -webkit-backdrop-filter: blur(14px) saturate(135%);
  box-shadow: var(--lobby-chapter-pill-shadow);
  color: var(--lobby-text-primary, #0f172a);
}

.home-clock-meta {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--lobby-text-muted, #475569);
}

.home-clock-time-row {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.home-clock-analog {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  color: var(--lobby-accent, #0284c7);
}

.home-clock-time {
  font-family: var(--font-mono);
  font-size: clamp(1.75rem, 6.5vw, 2.25rem);
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

/* ── Airy Center Sky Space ── */
.hero-spacer {
  flex: 1;
  min-height: 28px;
}

/* ── Bottom Compact Action & Progress Stack ── */
.home-bottom-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-top-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.role-emblem {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: var(--lobby-badge-color, #ffffff);
  background: var(--lobby-badge-primary-bg);
  border: var(--lobby-badge-primary-border);
  box-shadow: var(--lobby-badge-primary-shadow);
}

.role-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.role-eyebrow {
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--lobby-text-muted, #475569);
}

.role-title {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--lobby-text-primary, #0f172a);
}

.xp-total-pill {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: var(--lobby-pill-reward-radius, 999px);
  background: var(--lobby-pill-reward-bg);
  border: 1px solid var(--lobby-pill-reward-border);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--lobby-pill-reward-color);
}

.xp-progress-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.aero-xp-bar {
  height: 10px;
  border-radius: 999px;
  background: var(--lobby-progress-track-bg);
  border: 1px solid var(--lobby-progress-track-border);
  box-shadow: var(--lobby-progress-track-shadow);
  overflow: hidden;
}

.aero-xp-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--lobby-progress-fill-bg);
  box-shadow: var(--lobby-progress-fill-shadow);
  transition: width 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.xp-caption {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--lobby-text-secondary, #334155);
}

.play-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.all-done-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.all-done-header {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--lobby-accent, #0284c7);
  font-size: 0.96rem;
}

.all-done-copy {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.4;
  color: var(--lobby-text-secondary, #334155);
}

@media (prefers-reduced-motion: reduce) {
  .aero-xp-fill {
    transition: none;
  }
}
</style>
