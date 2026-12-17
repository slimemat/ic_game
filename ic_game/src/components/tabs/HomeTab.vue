<script setup>
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import AeroActionButton from "../ui/lobby/AeroActionButton.vue";
import AppIcon from "../ui/AppIcon.vue";
import { useRestSummary } from "../../composables/useRestSummary";

defineEmits(["start-story", "open-challenges"]);

const { summary } = useRestSummary();
</script>

<template>
  <div class="tab-content home-hero">
    <!-- 1. Compact Top Status Card (Glass) -->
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

    <!-- 2. Airy Center Space showcasing Chapter Sky Backdrop -->
    <div class="hero-spacer">
      <span class="chapter-pill">
        <AppIcon name="clock" :size="14" />
        <span>
          {{
            $t("hub.home.chapter_badge_clock", {
              chapter: summary.chapterNumber,
              day: summary.currentDay,
              time: summary.workdayTime,
            })
          }}
        </span>
      </span>
    </div>

    <!-- 3. Bottom Floating Primary Play Card -->
    <AeroGlassCard
      variant="elevated"
      padding="md"
      class="play-card"
      data-tutorial-target="play-card"
    >
      <template v-if="summary.mission">
        <div class="mission-row">
          <div class="mission-icon-badge" aria-hidden="true">
            <AppIcon name="story" :size="22" />
          </div>
          <div class="mission-copy">
            <div class="mission-meta-line">
              <span class="mission-eyebrow">
                {{
                  $t("story.dashboard.ticket_eyebrow", {
                    num: summary.mission.number,
                  })
                }}
                &middot;
                {{
                  $t("story.dashboard.task_goal", {
                    count: summary.mission.goal,
                  })
                }}
              </span>
              <span class="reward-pill">
                {{
                  $t("story.dashboard.reward_short", {
                    xp: summary.mission.reward,
                  })
                }}
              </span>
            </div>
            <h2 class="mission-title">{{ summary.mission.title }}</h2>
          </div>
        </div>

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
</template>

<style scoped>
.home-hero {
  min-height: 100%;
  justify-content: space-between;
  gap: 14px;
}

/* ── Top Status Card ── */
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

/* ── Airy Center Hero Space ── */
.hero-spacer {
  flex: 1;
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chapter-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: var(--lobby-chapter-pill-radius, 999px);
  background: var(--lobby-chapter-pill-bg);
  border: 1px solid var(--lobby-chapter-pill-border);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: var(--lobby-chapter-pill-shadow);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--lobby-chapter-pill-color);
}

/* ── Bottom Floating Play Card ── */
.play-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.mission-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mission-icon-badge {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: var(--lobby-badge-color, #ffffff);
  background: var(--lobby-badge-secondary-bg);
  border: var(--lobby-badge-secondary-border);
  box-shadow: var(--lobby-badge-secondary-shadow);
}

.mission-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.mission-meta-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mission-eyebrow {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--lobby-accent, #0284c7);
}

.reward-pill {
  padding: 2px 8px;
  border-radius: var(--lobby-pill-reward-radius, 999px);
  background: var(--lobby-pill-reward-bg);
  border: 1px solid var(--lobby-pill-reward-border);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--lobby-pill-reward-color);
}

.mission-title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--lobby-text-primary, #0f172a);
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
