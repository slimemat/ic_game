<script setup>
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import spritepaintImg from "../../assets/images/spritepaint.png";
import AudioManager from "../../game/managers/AudioManager";

const props = defineProps({
  targetAngle: {
    type: Number,
    default: 180,
  },
  isSolved: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["step-solved", "step-error"]);

const { t } = useI18n();

const dialRef = ref(null);
const currentAngle = ref(0);
const isDragging = ref(false);

const normalizedTarget = computed(
  () => ((props.targetAngle % 360) + 360) % 360,
);
const isAtTarget = computed(
  () => currentAngle.value === normalizedTarget.value,
);

watch(
  () => [props.targetAngle, props.isSolved],
  ([, solved]) => {
    if (solved) {
      currentAngle.value = normalizedTarget.value;
    } else {
      currentAngle.value = 0;
    }
  },
  { immediate: true },
);

function updateAngleFromPointer(clientX, clientY) {
  if (!dialRef.value || props.isSolved) return;
  const rect = dialRef.value.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  if (Math.hypot(dx, dy) < 10) return;

  // 0° no topo (12h), aumentando no sentido horário
  const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const normalized = ((rawDeg % 360) + 360) % 360;
  const snapped = (Math.round(normalized / 45) * 45) % 360;

  if (snapped !== currentAngle.value) {
    currentAngle.value = snapped;
    try {
      AudioManager.play("swipe", { volume: 0.35 });
    } catch (e) {}
  }
}

function handlePointerDown(event) {
  if (props.isSolved) return;
  isDragging.value = true;
  event.currentTarget.setPointerCapture?.(event.pointerId);
  updateAngleFromPointer(event.clientX, event.clientY);
}

function handlePointerMove(event) {
  if (!isDragging.value || props.isSolved) return;
  updateAngleFromPointer(event.clientX, event.clientY);
}

function handlePointerUp() {
  if (!isDragging.value) return;
  isDragging.value = false;
  if (isAtTarget.value && !props.isSolved) {
    emit("step-solved", `dial_${normalizedTarget.value}`);
  }
}

function stepAngle(delta) {
  if (props.isSolved) return;
  const next = (((currentAngle.value + delta) % 360) + 360) % 360;
  currentAngle.value = next;
  try {
    AudioManager.play("swipe", { volume: 0.35 });
  } catch (e) {}
  if (next === normalizedTarget.value) {
    emit("step-solved", `dial_${normalizedTarget.value}`);
  }
}

function confirmAngle() {
  if (props.isSolved) return;
  if (isAtTarget.value) {
    emit("step-solved", `dial_${normalizedTarget.value}`);
  } else {
    emit("step-error", "tutorials.rotation_dial.wrong_angle");
  }
}
</script>

<template>
  <div class="touch-rotation-arena">
    <div class="rotation-pair">
      <!-- Referência Fixa -->
      <div class="ref-card">
        <span class="card-tag">{{ t("tutorials.demo.original_label") }}</span>
        <div class="ref-sprite-wrap">
          <img :src="spritepaintImg" alt="" class="ref-sprite" />
        </div>
        <span class="angle-readout">0°</span>
      </div>

      <!-- Disco Tátil Interativo -->
      <div class="dial-column">
        <div
          ref="dialRef"
          class="touch-dial"
          :class="{
            'is-dragging': isDragging,
            'is-solved': isSolved || isAtTarget,
          }"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @pointercancel="handlePointerUp"
        >
          <span class="dial-tick tick-0" aria-hidden="true">0°</span>
          <span class="dial-tick tick-90" aria-hidden="true">90°</span>
          <span class="dial-tick tick-180" aria-hidden="true">180°</span>
          <span class="dial-tick tick-270" aria-hidden="true">270°</span>

          <div
            class="dial-sprite-holder"
            :style="{ transform: `rotate(${currentAngle}deg)` }"
          >
            <span class="dial-pointer" aria-hidden="true">▲</span>
            <img
              :src="spritepaintImg"
              alt=""
              class="dial-sprite"
              draggable="false"
            />
          </div>
        </div>

        <div class="dial-controls">
          <button
            type="button"
            class="btn-nudge"
            :disabled="isSolved"
            @click="stepAngle(-45)"
          >
            -45°
          </button>
          <span class="angle-readout is-live">{{ currentAngle }}°</span>
          <button
            type="button"
            class="btn-nudge"
            :disabled="isSolved"
            @click="stepAngle(45)"
          >
            +45°
          </button>
        </div>
      </div>
    </div>

    <button
      v-if="!isSolved"
      type="button"
      class="btn-tactile btn-tactile--secondary btn-tactile--sm"
      @click="confirmAngle"
    >
      {{ t("tutorials.rotation_dial.btn_check", { angle: currentAngle }) }}
    </button>
  </div>
</template>

<style scoped>
.touch-rotation-arena {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.rotation-pair {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
}

.ref-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1.5px solid #cbd5e1;
}

.card-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}

.ref-sprite-wrap {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
}

.ref-sprite {
  width: 48px;
  height: 48px;
  object-fit: contain;
  image-rendering: pixelated;
}

.dial-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.touch-dial {
  position: relative;
  width: 148px;
  height: 148px;
  border-radius: 50%;
  background: radial-gradient(circle, #f0f9ff 0%, #e0f2fe 100%);
  border: 2.5px dashed #0284c7;
  display: grid;
  place-items: center;
  touch-action: none;
  user-select: none;
  cursor: grab;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.touch-dial.is-dragging {
  cursor: grabbing;
  border-style: solid;
  box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.22);
}

.touch-dial.is-solved {
  border-style: solid;
  border-color: var(--color-valid-border);
  background: #f0fdf4;
  box-shadow: 0 0 0 4px rgba(22, 163, 74, 0.2);
}

.dial-tick {
  position: absolute;
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  color: #0369a1;
  pointer-events: none;
}

.tick-0 {
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
}
.tick-90 {
  right: 5px;
  top: 50%;
  transform: translateY(-50%);
}
.tick-180 {
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
}
.tick-270 {
  left: 5px;
  top: 50%;
  transform: translateY(-50%);
}

.dial-sprite-holder {
  position: relative;
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  transition: transform 0.12s ease-out;
}

.dial-pointer {
  position: absolute;
  top: -10px;
  font-size: 0.72rem;
  color: #0284c7;
}

.dial-sprite {
  width: 58px;
  height: 58px;
  object-fit: contain;
  image-rendering: pixelated;
}

.dial-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-nudge {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
  cursor: pointer;
}

.btn-nudge:disabled {
  opacity: 0.5;
  cursor: default;
}

.angle-readout {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  font-weight: 700;
  color: #475569;
}

.angle-readout.is-live {
  min-width: 42px;
  text-align: center;
  color: #0284c7;
  font-size: 0.95rem;
}
</style>
