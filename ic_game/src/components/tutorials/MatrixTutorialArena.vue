<script setup>
import { ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
  isSolved: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["step-solved", "step-error"]);

const { t } = useI18n();

const selectedKey = ref(null);
const wrongKey = ref(null);

watch(
  () => [props.note?.id, props.isSolved],
  ([, solved]) => {
    wrongKey.value = null;
    if (solved && props.note?.targetCoord) {
      selectedKey.value = props.note.targetCoord;
    } else if (!solved) {
      selectedKey.value = null;
    }
  },
  { immediate: true },
);

function handleCellClick(r, c) {
  if (props.isSolved) return;
  const key = `${r},${c}`;
  const target = props.note?.targetCoord;

  if (key === target) {
    wrongKey.value = null;
    selectedKey.value = key;
    emit("step-solved", key);
    return;
  }

  wrongKey.value = key;
  setTimeout(() => {
    if (wrongKey.value === key) {
      wrongKey.value = null;
    }
  }, 460);

  const errorKey =
    props.note?.swappedCoord === key
      ? props.note?.swappedErrorTipKey
      : props.note?.errorTipKey;
  emit("step-error", errorKey || null);
}
</script>

<template>
  <div class="matrix-arena-wrapper">
    <!-- MODO 1: ESPELHAMENTO VERTICAL (Topo ⇄ Base, como reflexo em um lago) -->
    <div v-if="note.arenaMode === 'mirror'" class="mirror-sandbox">
      <div class="sandbox-panel">
        <span class="sandbox-tag">{{ t("canvas.matrix.original") }}</span>
        <div class="sandbox-col">
          <div
            v-for="(val, idx) in [1, 0]"
            :key="`orig-${idx}`"
            class="sandbox-cell"
            :class="val === 1 ? 'is-original-on' : 'is-off'"
          >
            <span class="cell-coord">{{ idx + 1 }},1</span>
          </div>
        </div>
      </div>

      <div class="sandbox-mirror-bar" aria-hidden="true">
        <span class="mirror-line"></span>
        <span class="mirror-badge">⇅</span>
        <span class="mirror-line"></span>
      </div>

      <div class="sandbox-panel">
        <span class="sandbox-tag">{{ t("canvas.matrix.mirror") }}</span>
        <div class="sandbox-col">
          <button
            v-for="row in 2"
            :key="`play-${row}`"
            type="button"
            class="sandbox-cell sandbox-cell--interactive"
            :class="{
              'is-player-on': selectedKey === `${row},1`,
              'is-wrong': wrongKey === `${row},1`,
              'is-off': selectedKey !== `${row},1`,
            }"
            @click="handleCellClick(row, 1)"
          >
            <span class="cell-coord">{{ row }},1</span>
            <span v-if="selectedKey === `${row},1`" class="cell-check">✓</span>
          </button>
        </div>
      </div>
    </div>

    <!-- MODO 2: COORDENADAS (Linha, Coluna) -->
    <div v-else class="coord-sandbox">
      <div class="coord-grid-wrap">
        <div class="coord-col-headers" aria-hidden="true">
          <span></span>
          <span>{{ t("tutorials.matrix.col_short", { num: 1 }) }}</span>
          <span>{{ t("tutorials.matrix.col_short", { num: 2 }) }}</span>
        </div>

        <div v-for="r in 2" :key="`row-${r}`" class="coord-row">
          <span class="coord-row-header" aria-hidden="true">
            {{ t("tutorials.matrix.row_short", { num: r }) }}
          </span>
          <button
            v-for="c in 2"
            :key="`cell-${r}-${c}`"
            type="button"
            class="sandbox-cell sandbox-cell--interactive sandbox-cell--coord"
            :class="{
              'is-player-on': selectedKey === `${r},${c}`,
              'is-wrong': wrongKey === `${r},${c}`,
              'is-off': selectedKey !== `${r},${c}`,
            }"
            @click="handleCellClick(r, c)"
          >
            <span class="cell-coord cell-coord--lg">{{ r }},{{ c }}</span>
            <span v-if="selectedKey === `${r},${c}`" class="cell-check">✓</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.matrix-arena-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px 4px;
}

.mirror-sandbox {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.sandbox-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.08);
  border: 1.5px solid #cbd5e1;
}

.sandbox-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
}

.sandbox-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sandbox-cell {
  position: relative;
  width: 52px;
  height: 46px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-main);
  transition:
    transform 0.14s ease,
    background-color 0.14s ease,
    border-color 0.14s ease;
}

.sandbox-mirror-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(100%, 200px);
}

.mirror-line {
  flex: 1;
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(90deg, #7dd3fc, #0284c7, #7dd3fc);
}

.mirror-badge {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 22px;
  border-radius: 6px;
  background: #0f172a;
  color: #38bdf8;
  font-size: 0.85rem;
  font-weight: 700;
}

.sandbox-cell--coord {
  width: 66px;
  height: 60px;
}

.sandbox-cell--interactive {
  cursor: pointer;
}

.sandbox-cell--interactive:active {
  transform: scale(0.94);
}

.sandbox-cell.is-off {
  background: #f8fafc;
  border: 2px dashed #94a3b8;
  color: #64748b;
}

.sandbox-cell.is-original-on {
  background: #67e8f9;
  border: 2px solid #0891b2;
  color: #0f172a;
  box-shadow: inset 0 7px 0 #22d3ee;
}

.sandbox-cell.is-player-on {
  background: #fde047;
  border: 2px solid var(--color-valid-border);
  color: #0f172a;
  box-shadow:
    inset 0 7px 0 #facc15,
    0 0 0 3px rgba(22, 163, 74, 0.22);
}

.sandbox-cell.is-wrong {
  background: #fee2e2;
  border: 2px solid var(--color-invalid-border);
  color: #b91c1c;
  animation: cell-shake 0.35s ease;
}

.cell-coord {
  font-size: 0.78rem;
  font-weight: 700;
}

.cell-coord--lg {
  font-size: 0.95rem;
}

.cell-check {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 0.7rem;
  font-weight: 800;
  color: #15803d;
}

.coord-sandbox {
  display: flex;
  justify-content: center;
  width: 100%;
}

.coord-grid-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.06);
  border: 1.5px solid #cbd5e1;
}

.coord-col-headers {
  display: grid;
  grid-template-columns: 28px 66px 66px;
  gap: 8px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  color: #0284c7;
}

.coord-row {
  display: grid;
  grid-template-columns: 28px 66px 66px;
  gap: 8px;
  align-items: center;
}

.coord-row-header {
  text-align: right;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  color: #0f766e;
}

@keyframes cell-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-4px);
  }
  75% {
    transform: translateX(4px);
  }
}
</style>
