<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import spritepaintImg from "../../assets/images/spritepaint.png";
import PostItSketchDiagram from "./PostItSketchDiagram.vue";

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
  showCaption: {
    type: Boolean,
    default: true,
  },
});

const { t } = useI18n();

const ROTATION_FRAMES = [0, 90, 180, 270];
const frameIndex = ref(0);
const isPlaying = ref(true);
let frameTimer = null;

const currentAngle = computed(() => ROTATION_FRAMES[frameIndex.value] ?? 0);

function stopTimer() {
  if (frameTimer) {
    clearInterval(frameTimer);
    frameTimer = null;
  }
}

function startTimer() {
  stopTimer();
  if (props.note?.demoMode !== "rotation_frames" || !isPlaying.value) return;
  frameTimer = setInterval(() => {
    frameIndex.value = (frameIndex.value + 1) % ROTATION_FRAMES.length;
  }, 1100);
}

function togglePlay() {
  isPlaying.value = !isPlaying.value;
  if (isPlaying.value) {
    startTimer();
  } else {
    stopTimer();
  }
}

function selectFrame(idx) {
  frameIndex.value = idx;
  if (isPlaying.value) {
    startTimer();
  }
}

watch(
  () => props.note?.id,
  () => {
    frameIndex.value = 0;
    isPlaying.value = true;
    startTimer();
  },
  { immediate: true },
);

onMounted(() => startTimer());
onBeforeUnmount(() => stopTimer());
</script>

<template>
  <div class="demo-stage-card">
    <!-- MODO 1: SIMULAÇÃO FRAME A FRAME DE ROTAÇÃO (90° em 90°) -->
    <template v-if="note.demoMode === 'rotation_frames'">
      <div class="frames-comparison">
        <div class="frame-box">
          <span class="frame-tag">{{
            t("tutorials.demo.original_label")
          }}</span>
          <div class="sprite-stage">
            <img :src="spritepaintImg" alt="" class="demo-sprite" />
          </div>
          <span class="frame-deg">0°</span>
        </div>

        <span class="frame-arrow" aria-hidden="true">➜</span>

        <div class="frame-box is-animated">
          <span class="frame-tag">{{
            t("tutorials.demo.rotating_label")
          }}</span>
          <div class="sprite-stage">
            <img
              :src="spritepaintImg"
              alt=""
              class="demo-sprite is-turning"
              :style="{ transform: `rotate(${currentAngle}deg)` }"
            />
          </div>
          <span class="frame-deg is-highlight">{{ currentAngle }}°</span>
        </div>
      </div>

      <div class="frame-steps-bar">
        <button
          v-for="(deg, idx) in ROTATION_FRAMES"
          :key="deg"
          type="button"
          class="frame-step-chip"
          :class="{ 'is-active': idx === frameIndex }"
          @click="selectFrame(idx)"
        >
          {{ deg }}°
        </button>
        <button
          type="button"
          class="frame-play-btn"
          :aria-label="
            isPlaying ? t('tutorials.demo.pause') : t('tutorials.demo.play')
          "
          @click="togglePlay"
        >
          {{ isPlaying ? "⏸" : "▶" }}
        </button>
      </div>
    </template>

    <!-- MODO 2: INTRODUÇÃO À SEQUÊNCIA COM "?" -->
    <template v-else-if="note.demoMode === 'sequence_intro'">
      <div class="sequence-preview">
        <div
          v-for="(deg, idx) in [0, 90, 180]"
          :key="deg"
          class="seq-mini-card"
        >
          <img
            :src="spritepaintImg"
            alt=""
            class="seq-mini-sprite"
            :style="{ transform: `rotate(${deg}deg)` }"
          />
          <span class="seq-mini-deg">{{ deg }}°</span>
          <span v-if="idx < 3" class="seq-plus" aria-hidden="true">→</span>
        </div>

        <div class="seq-mini-card is-target">
          <span class="seq-q-mark">?</span>
          <span class="seq-mini-deg">270°</span>
        </div>
      </div>
    </template>

    <!-- MODO 3: DIAGRAMA LIMPO (Espelho H/V, Espelho Lago, Coordenadas) -->
    <template v-else>
      <div class="diagram-demo-box">
        <PostItSketchDiagram :concept="note.actionKey" />
      </div>
    </template>

    <p v-if="showCaption && note.textKey" class="demo-caption">
      {{ t(note.textKey) }}
    </p>
  </div>
</template>

<style scoped>
.demo-stage-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 16px 14px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1.5px solid #cbd5e1;
}

.frames-comparison {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
}

.frame-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  min-width: 108px;
}

.frame-box.is-animated {
  border-color: #38bdf8;
  background: #f0f9ff;
}

.frame-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}

.sprite-stage {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
}

.demo-sprite {
  width: 54px;
  height: 54px;
  object-fit: contain;
  image-rendering: pixelated;
}

.demo-sprite.is-turning {
  transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.frame-deg {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  color: #475569;
}

.frame-deg.is-highlight {
  color: #0284c7;
}

.frame-arrow {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0284c7;
}

.frame-steps-bar {
  display: flex;
  align-items: center;
  gap: 6px;
}

.frame-step-chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: #475569;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.frame-step-chip.is-active {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}

.frame-play-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  display: grid;
  place-items: center;
  font-size: 0.75rem;
  cursor: pointer;
}

.sequence-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;
}

.seq-mini-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border-radius: 8px;
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  min-width: 58px;
}

.seq-mini-card.is-target {
  border-style: dashed;
  border-color: #0284c7;
  background: #e0f2fe;
}

.seq-mini-sprite {
  width: 36px;
  height: 36px;
  object-fit: contain;
  image-rendering: pixelated;
}

.seq-mini-deg {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: #475569;
}

.seq-q-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  font-size: 1.25rem;
  font-weight: 800;
  color: #0284c7;
}

.seq-plus {
  position: absolute;
  right: -11px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
  z-index: 2;
}

.diagram-demo-box {
  width: 100%;
  max-width: 240px;
  padding: 10px;
  border-radius: 8px;
  background: #fef9c3;
  border: 1px solid rgba(30, 64, 175, 0.2);
}

.demo-caption {
  margin: 0;
  font-family: var(--font-main);
  font-size: 0.92rem;
  font-weight: 500;
  line-height: 1.38;
  color: #1e293b;
  text-align: center;
}
</style>
