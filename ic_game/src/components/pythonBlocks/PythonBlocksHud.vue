<script setup>
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import TimerDisplay from "./TimerDisplay.vue";
import CollapsibleSection from "./CollapsibleSection.vue";
import PauseButton from "../ui/PauseButton.vue";
import AppIcon from "../ui/AppIcon.vue";

const props = defineProps({
  titulo: { type: String, default: "" },
  resumo: { type: String, default: "" },
  cliente: { type: Object, default: () => ({}) },
  dica: { type: String, default: "" },
  respostas: { type: Array, default: () => [] },
  linha: { type: Number, default: 0 },
  modo: { type: String, default: "blocos" },
  concluidas: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  nivel: { type: Number, default: 0 },
  totalNiveis: { type: Number, default: 1 },
  totalNormais: { type: Number, default: 1 },
  hard: { type: Boolean, default: false },
  diaAtual: { type: Number, default: 1 },
  servicoNoDia: { type: Number, default: 1 },
  totalNoDia: { type: Number, default: 1 },
  restanteMs: { type: Number, default: 0 },
  cronRodando: { type: Boolean, default: false },
  pausado: { type: Boolean, default: false },
});

defineEmits(["open-picker", "open-pause", "verpedido", "pausa"]);

const { t } = useI18n();
const hintOpen = ref(false);
const showAnswer = ref(false);

const bloqueado = computed(() => props.modo !== "blocos" || props.pausado);

const porcentagem = computed(() =>
  props.total ? Math.round((props.concluidas / props.total) * 100) : 0,
);

const compactLabel = computed(() => {
  if (props.hard) {
    return t("pythonBlocks.hud.compactHard", {
      num: props.nivel - props.totalNormais + 1,
      total: props.totalNiveis - props.totalNormais,
    });
  }
  return t("pythonBlocks.hud.compactNormal", {
    day: props.diaAtual,
    num: props.servicoNoDia,
    total: props.totalNoDia,
  });
});

const respostaAtual = computed(() => props.respostas[props.linha]);

function toggleHint() {
  hintOpen.value = !hintOpen.value;
  if (!hintOpen.value) {
    showAnswer.value = false;
  }
}

watch(
  () => props.nivel,
  () => {
    hintOpen.value = false;
    showAnswer.value = false;
  },
);

watch(
  () => props.concluidas,
  () => {
    showAnswer.value = false;
  },
);
</script>

<template>
  <header class="pb-hud">
    <!-- Linha 1: Top bar minimalista (estilo GameHud) -->
    <div class="pb-top-bar">
      <button
        type="button"
        class="pb-progress-pill"
        :class="{ 'is-hard': hard }"
        :aria-label="$t('pythonBlocks.hud.chooseStageAria')"
        @click="$emit('open-picker')"
      >
        <span class="pb-progress-label">{{ compactLabel }}</span>
        <span class="pb-progress-track" aria-hidden="true">
          <span
            class="pb-progress-fill"
            :style="{ width: `${porcentagem}%` }"
          ></span>
        </span>
      </button>

      <div class="pb-top-actions">
        <button
          type="button"
          class="pb-icon-pill"
          :disabled="bloqueado"
          :aria-label="$t('pythonBlocks.hud.viewOrder')"
          @click="$emit('verpedido')"
        >
          <AppIcon name="mail" :size="15" />
          <span class="pb-pill-text">{{
            $t("pythonBlocks.hud.orderShort")
          }}</span>
        </button>

        <button
          type="button"
          class="pb-hint-btn"
          :class="{ 'is-open': hintOpen }"
          :disabled="bloqueado"
          :aria-expanded="hintOpen"
          :aria-label="$t('pythonBlocks.hud.hintShow')"
          @click="toggleHint"
        >
          <span class="pb-hint-q" aria-hidden="true">?</span>
          <span class="pb-pill-text">{{
            $t("pythonBlocks.hud.hintShow")
          }}</span>
        </button>

        <PauseButton @click="$emit('open-pause')" />
      </div>
    </div>

    <!-- Linha 2: Faixa fixa compacta de objetivo + dica expansível -->
    <div class="pb-context-strip">
      <div class="pb-mission-row">
        <p class="pb-mission-text">
          <strong class="pb-mission-sender">
            {{ cliente.contato }} · {{ titulo }}:
          </strong>
          <span>{{ resumo }}</span>
        </p>

        <div v-if="hard" class="pb-timer-wrap">
          <TimerDisplay
            :restante-ms="restanteMs"
            :pausado="pausado"
            :rodando="cronRodando"
            @alternar="$emit('pausa')"
          />
        </div>
      </div>

      <CollapsibleSection>
        <div
          v-if="hintOpen && modo === 'blocos'"
          class="pb-hint-drawer"
          role="note"
        >
          <div class="pb-hint-line">
            <p v-if="dica" class="pb-hint-copy">
              <strong>{{ $t("pythonBlocks.hud.hintLabel") }}</strong> {{ dica }}
            </p>
            <button
              v-if="!hard && respostas.length"
              type="button"
              class="pb-answer-toggle"
              @click="showAnswer = !showAnswer"
            >
              {{
                showAnswer
                  ? $t("pythonBlocks.hud.answerHideShort")
                  : $t("pythonBlocks.hud.answerShowShort")
              }}
            </button>
          </div>

          <div v-if="showAnswer && !hard && respostas.length" class="pb-answer">
            <ol class="pb-answer-list">
              <li
                v-for="(r, i) in respostas"
                :key="i"
                class="pb-answer-row"
                :class="{
                  'is-current': i === linha,
                  'is-done': i < linha,
                }"
              >
                <span class="pb-answer-num">{{ i + 1 }}</span>
                <code>{{ r.codigo }}</code>
              </li>
            </ol>
            <p v-if="respostaAtual" class="pb-answer-pieces">
              <span>{{
                $t("pythonBlocks.hud.answerLinePieces", { line: linha + 1 })
              }}</span>
              <span
                v-for="(p, i) in respostaAtual.pecas"
                :key="i"
                class="pb-piece-tag"
              >
                {{ p }}
              </span>
            </p>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  </header>
</template>

<style scoped>
.pb-hud {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.pb-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pb-progress-pill {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--pb-pill-border, rgba(148, 163, 184, 0.35));
  background: var(--pb-pill-bg, rgba(15, 23, 42, 0.85));
  color: var(--pb-pill-text, #f1f5f9);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;
}

.pb-progress-pill:hover {
  border-color: var(--pb-destaque, rgba(76, 201, 240, 0.6));
  filter: brightness(1.04);
}

.pb-progress-pill.is-hard {
  border-color: rgba(248, 113, 113, 0.55);
}

.pb-progress-label {
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

.pb-progress-track {
  width: 48px;
  height: 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.25);
  overflow: hidden;
}

.pb-progress-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #38bdf8 0%, #22c55e 100%);
  transition: width 0.25s ease;
}

.pb-progress-pill.is-hard .pb-progress-fill {
  background: linear-gradient(90deg, #f97316 0%, #ef4444 100%);
}

.pb-top-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pb-icon-pill,
.pb-hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--pb-pill-border, rgba(148, 163, 184, 0.35));
  background: var(--pb-pill-bg, rgba(15, 23, 42, 0.85));
  color: var(--pb-pill-text, #e2e8f0);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease,
    transform 0.14s ease;
}

.pb-icon-pill:hover:not(:disabled),
.pb-hint-btn:hover:not(:disabled) {
  border-color: var(--pb-destaque, rgba(76, 201, 240, 0.55));
}

.pb-hint-btn.is-open {
  background: rgba(250, 204, 21, 0.22);
  border-color: rgba(217, 119, 6, 0.65);
  color: #b45309;
}

:global([data-ui-theme="tech-no-logic"]) .pb-hint-btn.is-open {
  background: rgba(250, 204, 21, 0.16);
  border-color: rgba(250, 204, 21, 0.55);
  color: #fde047;
}

.pb-icon-pill:disabled,
.pb-hint-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.pb-hint-q {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.24);
  color: #b45309;
  display: grid;
  place-items: center;
  font-size: 0.78rem;
  font-weight: 800;
}

:global([data-ui-theme="tech-no-logic"]) .pb-hint-q {
  background: rgba(250, 204, 21, 0.2);
  color: #fde047;
}

.pb-context-strip {
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--pb-painel, #0f1722);
  border: 1px solid var(--pb-strip-border, rgba(148, 163, 184, 0.28));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pb-mission-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.pb-mission-text {
  margin: 0;
  flex: 1 1 220px;
  font-size: 0.84rem;
  line-height: 1.38;
  color: var(--pb-texto, #cbd5e1);
}

.pb-mission-sender {
  color: var(--pb-destaque, #4cc9f0);
  margin-right: 4px;
}

.pb-timer-wrap {
  flex-shrink: 0;
}

.pb-hint-drawer {
  padding-top: 8px;
  border-top: 1px dashed rgba(148, 163, 184, 0.3);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pb-hint-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.pb-hint-copy {
  margin: 0;
  flex: 1 1 200px;
  font-size: 0.82rem;
  line-height: 1.4;
  color: #b45309;
}

:global([data-ui-theme="tech-no-logic"]) .pb-hint-copy {
  color: #fef08a;
}

.pb-answer-toggle {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--pb-strip-border, rgba(148, 163, 184, 0.35));
  background: var(--pb-pill-bg, rgba(30, 41, 59, 0.8));
  color: var(--pb-pill-text, #cbd5e1);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.pb-answer {
  padding: 8px 10px;
  border-radius: 8px;
  background: #0b111c;
  border: 1px solid #243347;
}

.pb-answer-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pb-answer-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--pb-fonte-codigo, monospace);
  font-size: 0.8rem;
  color: #94a3b8;
}

.pb-answer-row.is-current {
  color: #ffffff;
  font-weight: 700;
}

.pb-answer-row.is-done {
  color: #4ade80;
}

.pb-answer-num {
  width: 16px;
  text-align: right;
  opacity: 0.6;
}

.pb-answer-pieces {
  margin: 6px 0 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 0.75rem;
  color: #94a3b8;
}

.pb-piece-tag {
  padding: 2px 7px;
  border-radius: 5px;
  background: #172133;
  border: 1px solid #2d3e56;
  color: #e2e8f0;
  font-family: var(--pb-fonte-codigo, monospace);
}

@media (max-width: 440px) {
  .pb-pill-text {
    display: none;
  }

  .pb-icon-pill,
  .pb-hint-btn {
    padding: 0 9px;
  }

  .pb-progress-track {
    width: 34px;
  }
}
</style>
