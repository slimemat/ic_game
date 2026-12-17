<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

const props = defineProps({
  dias: { type: Array, default: () => [] },
  diaAtual: { type: Number, default: 1 },
  hard: { type: Boolean, default: false },
  nivel: { type: Number, default: 0 },
  totalNiveis: { type: Number, default: 1 },
  totalNormais: { type: Number, default: 1 },
  idsFases: { type: Array, default: () => [] },
  concluidos: { type: Array, default: () => [] },
  trancadas: { type: Array, default: () => [] },
});

const emit = defineEmits(["select", "close"]);

const selectedTab = ref(props.hard ? "hard" : props.diaAtual);

const trancada = (indice) => Boolean(props.trancadas[indice]);
const concluido = (indice) => props.concluidos.includes(props.idsFases[indice]);

const indices = computed(() => {
  if (selectedTab.value === "hard") {
    return Array.from(
      { length: props.totalNiveis - props.totalNormais },
      (_, i) => props.totalNormais + i,
    );
  }
  const dia = props.dias[selectedTab.value - 1];
  return dia
    ? Array.from({ length: dia.quantidade }, (_, i) => dia.indiceInicial + i)
    : [];
});

const selectedDayTitle = computed(() => {
  if (selectedTab.value === "hard") {
    return null;
  }
  return props.dias[selectedTab.value - 1]?.titulo || null;
});

function selectStage(indice) {
  if (trancada(indice)) return;
  emit("select", indice);
  emit("close");
}

function onKeydown(e) {
  if (e.key === "Escape") {
    emit("close");
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <div
    class="picker-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('pythonBlocks.hud.pickerTitle')"
    @click.self="$emit('close')"
  >
    <article class="picker-window">
      <header class="picker-bar">
        <span class="picker-title">{{
          $t("pythonBlocks.hud.pickerTitle")
        }}</span>
        <button
          type="button"
          class="picker-close"
          :aria-label="$t('pythonBlocks.hud.pickerClose')"
          @click="$emit('close')"
        >
          &times;
        </button>
      </header>

      <div class="picker-body">
        <div class="picker-tabs" role="tablist">
          <button
            v-for="dia in dias"
            :key="dia.numero"
            type="button"
            class="picker-tab"
            :class="{
              'is-active': selectedTab === dia.numero,
              'is-locked': trancada(dia.indiceInicial),
            }"
            role="tab"
            :aria-selected="selectedTab === dia.numero"
            :disabled="trancada(dia.indiceInicial)"
            :title="
              trancada(dia.indiceInicial)
                ? $t('pythonBlocks.hud.unlockPrevDayHint')
                : dia.titulo
            "
            @click="selectedTab = dia.numero"
          >
            {{ $t("pythonBlocks.hud.dayTab", { day: dia.numero }) }}
          </button>

          <button
            type="button"
            class="picker-tab is-hard"
            :class="{
              'is-active': selectedTab === 'hard',
              'is-locked': trancada(totalNormais),
            }"
            role="tab"
            :aria-selected="selectedTab === 'hard'"
            :disabled="trancada(totalNormais)"
            :title="
              trancada(totalNormais)
                ? $t('pythonBlocks.hud.unlockHardHint')
                : ''
            "
            @click="selectedTab = 'hard'"
          >
            Hard
          </button>
        </div>

        <p v-if="selectedDayTitle" class="picker-day-title">
          {{ selectedDayTitle }}
        </p>

        <div
          class="picker-grid"
          :aria-label="$t('pythonBlocks.hud.chooseStageAria')"
        >
          <button
            v-for="(indice, pos) in indices"
            :key="indice"
            type="button"
            class="picker-stage-btn"
            :class="{
              'is-current': indice === nivel,
              'is-done': concluido(indice),
              'is-locked': trancada(indice),
            }"
            :disabled="trancada(indice)"
            :title="
              trancada(indice) ? $t('pythonBlocks.hud.unlockPrevStageHint') : ''
            "
            :aria-label="
              selectedTab === 'hard'
                ? $t('pythonBlocks.hud.goToChallengeAria', { num: pos + 1 })
                : $t('pythonBlocks.hud.goToServiceAria', { num: pos + 1 })
            "
            @click="selectStage(indice)"
          >
            <span class="stage-num">{{ pos + 1 }}</span>
            <span
              v-if="concluido(indice)"
              class="stage-check"
              aria-hidden="true"
              >✓</span
            >
          </button>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.picker-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(8, 12, 20, 0.72);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.picker-window {
  width: min(440px, 100%);
  border-radius: 14px;
  overflow: hidden;
  background: var(--os-window-body-bg, #ffffff);
  border: 2px solid var(--os-window-border, #cbd5e1);
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.45);
  color: var(--os-text-primary, #0f172a);
}

.picker-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--os-surface-subtle, #f1f5f9);
  border-bottom: 1px solid var(--os-divider, rgba(148, 163, 184, 0.3));
}

.picker-title {
  font-size: 0.96rem;
  font-weight: 700;
}

.picker-close {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
  color: var(--os-text-secondary, #334155);
  font-size: 1.2rem;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.picker-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.picker-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.picker-tab {
  flex: 1 1 auto;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #f8fafc);
  color: var(--os-text-secondary, #475569);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
}

.picker-tab.is-active {
  background: var(--os-card-border-accent, #0284c7);
  border-color: var(--os-card-border-accent, #0284c7);
  color: #ffffff;
}

.picker-tab.is-hard.is-active {
  background: #dc2626;
  border-color: #f87171;
}

.picker-tab.is-locked {
  opacity: 0.45;
  cursor: not-allowed;
}

.picker-day-title {
  margin: 0;
  font-size: 0.84rem;
  color: var(--os-text-muted, #64748b);
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
  gap: 8px;
}

.picker-stage-btn {
  position: relative;
  height: 48px;
  border-radius: 10px;
  border: 1px solid var(--os-window-border, #cbd5e1);
  background: var(--os-stats-bg, #ffffff);
  color: var(--os-text-primary, #0f172a);
  font-family: var(--font-mono, monospace);
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.picker-stage-btn.is-done {
  border-color: #16a34a;
  background: rgba(22, 163, 74, 0.14);
  color: #15803d;
}

:global([data-ui-theme="tech-no-logic"]) .picker-stage-btn.is-done {
  color: #86efac;
}

.picker-stage-btn.is-current {
  border-color: var(--os-card-border-accent, #0284c7);
  background: rgba(14, 165, 233, 0.16);
  color: var(--os-card-border-accent, #0369a1);
  box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.28);
}

:global([data-ui-theme="tech-no-logic"]) .picker-stage-btn.is-current {
  color: #ffffff;
}

.picker-stage-btn.is-locked {
  opacity: 0.35;
  cursor: not-allowed;
}

.stage-check {
  position: absolute;
  top: 4px;
  right: 6px;
  font-size: 0.68rem;
  line-height: 1;
}
</style>
