<script setup>
import AppIcon from "../ui/AppIcon.vue";
import LobbySectionHeader from "../ui/lobby/LobbySectionHeader.vue";
import AeroGlassCard from "../ui/lobby/AeroGlassCard.vue";
import { useLocalRanking } from "../../composables/useLocalRanking";

const MEDALS = ["medal1", "medal2", "medal3"];
const { ranking } = useLocalRanking();

function podiumClass(position) {
  if (position === 1) return "is-gold";
  if (position === 2) return "is-silver";
  if (position === 3) return "is-bronze";
  return "";
}
</script>

<template>
  <div class="tab-content">
    <LobbySectionHeader
      :title="$t('hub.ranking.title')"
      :subtitle="$t('hub.ranking.subtitle')"
    />

    <ol class="ranking-list">
      <li v-for="player in ranking" :key="player.id">
        <AeroGlassCard
          :variant="player.isMe ? 'accent' : 'default'"
          padding="sm"
          class="ranking-item"
          :class="[podiumClass(player.position), { 'is-me': player.isMe }]"
        >
          <span class="rank-pos" :class="podiumClass(player.position)">
            <AppIcon
              v-if="MEDALS[player.position - 1]"
              :name="MEDALS[player.position - 1]"
              :size="22"
            />
            <template v-else>#{{ player.position }}</template>
          </span>

          <div class="rank-avatar" aria-hidden="true">
            <img
              v-if="player.avatarSrc"
              :src="player.avatarSrc"
              alt=""
              class="rank-avatar-img"
            />
            <AppIcon v-else name="user" :size="18" />
          </div>

          <div class="rank-identity">
            <div class="rank-name-row">
              <strong class="rank-name">{{ player.name }}</strong>
              <span v-if="player.isMe" class="rank-you-pill">
                {{ $t("hub.ranking.you") }}
              </span>
            </div>
            <span v-if="player.roleLabel" class="rank-role">
              {{ player.roleLabel }}
            </span>
          </div>

          <span class="rank-score-pill">
            {{ $t("hub.ranking.xp", { xp: player.xp }) }}
          </span>
        </AeroGlassCard>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.ranking-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ranking-item.is-me {
  border-color: var(--lobby-rank-me-border);
  box-shadow: var(--lobby-rank-me-shadow);
}

.rank-pos {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--lobby-text-secondary, #334155);
  background: var(--lobby-rank-pos-bg);
}

.rank-pos.is-gold {
  background: var(--lobby-podium-gold-bg);
  color: var(--lobby-podium-gold-color);
  border: 1px solid var(--lobby-podium-gold-border);
}

.rank-pos.is-silver {
  background: var(--lobby-podium-silver-bg);
  color: var(--lobby-podium-silver-color);
  border: 1px solid var(--lobby-podium-silver-border);
}

.rank-pos.is-bronze {
  background: var(--lobby-podium-bronze-bg);
  color: var(--lobby-podium-bronze-color);
  border: 1px solid var(--lobby-podium-bronze-border);
}

.rank-avatar {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--lobby-rank-avatar-bg);
  border: 1.5px solid var(--lobby-rank-avatar-border);
  color: var(--lobby-rank-avatar-color);
  box-shadow: 0 3px 8px rgba(14, 74, 110, 0.12);
}

.rank-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: pixelated;
}

.rank-identity {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.rank-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.rank-name {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--lobby-text-primary, #0f172a);
  overflow-wrap: anywhere;
}

.rank-you-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--lobby-rank-you-bg);
  color: var(--lobby-badge-color, #ffffff);
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.rank-role {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--lobby-text-muted, #475569);
}

.rank-score-pill {
  flex-shrink: 0;
  padding: 5px 10px;
  border-radius: var(--lobby-pill-reward-radius, 999px);
  background: var(--lobby-pill-reward-bg);
  border: 1px solid var(--lobby-pill-reward-border);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--lobby-pill-reward-color);
}
</style>
