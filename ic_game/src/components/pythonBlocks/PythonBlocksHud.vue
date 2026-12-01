<script setup>
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import TimerDisplay from "./TimerDisplay.vue";
import CollapsibleSection from "./CollapsibleSection.vue";

const props = defineProps({
  empresa: { type: String, default: "" },
  titulo: { type: String, default: "" },
  resumo: { type: String, default: "" },
  cliente: { type: Object, default: () => ({}) },
  dica: { type: String, default: "" },
  respostas: { type: Array, default: () => [] },
  linha: { type: Number, default: 0 },
  mensagem: { type: String, default: "" },
  modo: { type: String, default: "blocos" },
  concluidas: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  nivel: { type: Number, default: 0 },
  totalNiveis: { type: Number, default: 1 },
  totalNormais: { type: Number, default: 1 },
  hard: { type: Boolean, default: false },
  dias: { type: Array, default: () => [] },
  diaAtual: { type: Number, default: 1 },
  semana: { type: String, default: "" },
  horario: { type: String, default: "" },
  servicoNoDia: { type: Number, default: 1 },
  totalNoDia: { type: Number, default: 1 },
  idsFases: { type: Array, default: () => [] },
  concluidos: { type: Array, default: () => [] },
  trancadas: { type: Array, default: () => [] },
  restanteMs: { type: Number, default: 0 },
  cronRodando: { type: Boolean, default: false },
  pausado: { type: Boolean, default: false },
  toque: { type: Boolean, default: false },
});

defineEmits([
  "validar",
  "limpar",
  "irpara",
  "verpedido",
  "ranking",
  "tutorial",
  "config",
  "back",
  "pausa",
]);

const { t } = useI18n();
const painel = ref(null);
const shakeMsg = ref(false);

const bloqueado = computed(() => props.modo !== "blocos" || props.pausado);

const porcentagem = computed(() =>
  props.total ? Math.round((props.concluidas / props.total) * 100) : 0,
);

const indices = computed(() => {
  if (props.hard) {
    return Array.from(
      { length: props.totalNiveis - props.totalNormais },
      (_, i) => props.totalNormais + i,
    );
  }
  const dia = props.dias[props.diaAtual - 1];
  return dia
    ? Array.from({ length: dia.quantidade }, (_, i) => dia.indiceInicial + i)
    : [];
});

const rotuloFase = computed(() => {
  if (props.hard) {
    const numero = props.nivel - props.totalNormais + 1;
    return t("pythonBlocks.hud.phaseLabelHard", {
      num: numero,
      total: props.totalNiveis - props.totalNormais,
    });
  }
  return t("pythonBlocks.hud.phaseLabelNormal", {
    company: props.empresa,
    day: props.diaAtual,
    weekday: props.semana,
    time: props.horario,
    num: props.servicoNoDia,
    total: props.totalNoDia,
  });
});

const respostaAtual = computed(() => props.respostas[props.linha]);
const concluido = (indice) => props.concluidos.includes(props.idsFases[indice]);
const trancada = (indice) => Boolean(props.trancadas[indice]);
const alternar = (nome) => {
  painel.value = painel.value === nome ? null : nome;
};

watch(
  () => props.mensagem,
  (texto) => {
    if (!texto) return;
    shakeMsg.value = false;
    window.requestAnimationFrame(() => {
      shakeMsg.value = true;
    });
  },
);

watch(
  () => props.nivel,
  () => {
    painel.value = null;
  },
);
watch(
  () => props.concluidas,
  () => {
    if (painel.value === "dica") painel.value = null;
  },
);
</script>

<template>
  <header class="hud">
    <div class="hud__abas">
      <div class="hud__back-wrap">
        <button class="hud__back" @click="$emit('back')">
          ← {{ $t("pythonBlocks.hud.backToLobby") }}
        </button>
      </div>

      <div class="hud__grupo" role="tablist">
        <button
          v-for="dia in dias"
          :key="dia.numero"
          class="aba"
          :class="{
            'aba--ativa': !hard && diaAtual === dia.numero,
            'aba--trancada': trancada(dia.indiceInicial),
          }"
          role="tab"
          :aria-selected="!hard && diaAtual === dia.numero"
          :disabled="trancada(dia.indiceInicial)"
          :title="
            trancada(dia.indiceInicial)
              ? $t('pythonBlocks.hud.unlockPrevDayHint')
              : dia.titulo
          "
          @click="$emit('irpara', dia.indiceInicial)"
        >
          {{ $t("pythonBlocks.hud.dayTab", { day: dia.numero }) }}
        </button>
        <button
          class="aba aba--hard"
          :class="{
            'aba--ativa': hard,
            'aba--trancada': trancada(totalNormais),
          }"
          role="tab"
          :aria-selected="hard"
          :disabled="trancada(totalNormais)"
          :title="
            trancada(totalNormais) ? $t('pythonBlocks.hud.unlockHardHint') : ''
          "
          @click="$emit('irpara', totalNormais)"
        >
          {{ $t("pythonBlocks.hud.hardTab") }}
        </button>
        <button class="aba aba--ranking" @click="$emit('ranking')">
          {{ $t("pythonBlocks.hud.rankingTab") }}
        </button>
      </div>

      <div class="hud__utils">
        <button class="hud__link" @click="$emit('tutorial')">
          {{ $t("pythonBlocks.hud.tutorialBtn") }}
        </button>
        <button class="hud__link" @click="$emit('config')">
          {{ $t("pythonBlocks.hud.configBtn") }}
        </button>
      </div>
    </div>

    <div
      class="hud__fases"
      :aria-label="$t('pythonBlocks.hud.chooseStageAria')"
    >
      <button
        v-for="(indice, posicao) in indices"
        :key="indice"
        class="hud__fase"
        :class="{
          'hud__fase--atual': indice === nivel,
          'hud__fase--feita': concluido(indice),
          'hud__fase--trancada': trancada(indice),
        }"
        :disabled="trancada(indice)"
        :title="
          trancada(indice) ? $t('pythonBlocks.hud.unlockPrevStageHint') : ''
        "
        :aria-label="
          hard
            ? $t('pythonBlocks.hud.goToChallengeAria', { num: posicao + 1 })
            : $t('pythonBlocks.hud.goToServiceAria', { num: posicao + 1 })
        "
        @click="$emit('irpara', indice)"
      >
        {{ posicao + 1 }}
      </button>
    </div>

    <div class="hud__topo">
      <div>
        <p class="hud__empresa">{{ rotuloFase }}</p>
        <h1 class="hud__titulo">{{ titulo }}</h1>
      </div>

      <div class="hud__acoes">
        <button
          class="btn btn--dica"
          :disabled="bloqueado"
          @click="alternar('dica')"
        >
          {{
            painel === "dica"
              ? $t("pythonBlocks.hud.hintHide")
              : $t("pythonBlocks.hud.hintShow")
          }}
        </button>
        <button
          v-if="!hard"
          class="btn btn--resposta"
          :disabled="bloqueado"
          @click="alternar('resposta')"
        >
          {{
            painel === "resposta"
              ? $t("pythonBlocks.hud.answerHide")
              : $t("pythonBlocks.hud.answerShow")
          }}
        </button>
        <button
          class="btn btn--ghost"
          :disabled="bloqueado"
          @click="$emit('verpedido')"
        >
          {{ $t("pythonBlocks.hud.viewOrder") }}
        </button>
        <button
          class="btn btn--ok"
          :disabled="bloqueado"
          @click="$emit('validar')"
        >
          {{
            toque
              ? $t("pythonBlocks.hud.validate")
              : $t("pythonBlocks.hud.validateKey")
          }}
        </button>
        <button class="btn" :disabled="bloqueado" @click="$emit('limpar')">
          {{ $t("pythonBlocks.hud.clear") }}
        </button>
      </div>
    </div>

    <div v-if="hard" class="hud__cron">
      <TimerDisplay
        :restante-ms="restanteMs"
        :pausado="pausado"
        :rodando="cronRodando"
        @alternar="$emit('pausa')"
      />
    </div>

    <div class="hud__missao">
      <strong class="hud__cliente">
        {{ cliente.contato }} · {{ cliente.empresa }}:
      </strong>
      {{ resumo }}
    </div>

    <CollapsibleSection>
      <div
        v-if="painel === 'dica' && modo === 'blocos' && dica"
        class="hud__dica"
        role="note"
      >
        <strong>{{ $t("pythonBlocks.hud.hintLabel") }}</strong> {{ dica }}
      </div>
    </CollapsibleSection>

    <CollapsibleSection>
      <div
        v-if="painel === 'resposta' && modo === 'blocos' && respostas.length"
        class="hud__resposta"
        role="note"
      >
        <strong class="resp__titulo">
          {{ $t("pythonBlocks.hud.answerTitle") }}
        </strong>
        <ol class="resp__lista">
          <li
            v-for="(r, i) in respostas"
            :key="i"
            class="resp__linha"
            :class="{
              'resp__linha--atual': i === linha,
              'resp__linha--feita': i < linha,
            }"
          >
            <span class="resp__n">{{ i + 1 }}</span>
            <code>{{ r.codigo }}</code>
          </li>
        </ol>
        <p v-if="respostaAtual" class="resp__pecas">
          <span>
            {{ $t("pythonBlocks.hud.answerLinePieces", { line: linha + 1 }) }}
          </span>
          <span
            v-for="(p, i) in respostaAtual.pecas"
            :key="i"
            class="resp__peca"
          >
            {{ p }}
          </span>
        </p>
      </div>
    </CollapsibleSection>

    <div
      class="hud__progresso"
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="porcentagem"
    >
      <div class="hud__barra" :style="{ width: porcentagem + '%' }"></div>
    </div>

    <p
      class="hud__mensagem"
      :class="{ 'hud__mensagem--shake': shakeMsg }"
      aria-live="polite"
    >
      {{ mensagem || "\u00A0" }}
    </p>
  </header>
</template>

<style scoped>
.hud {
  margin-bottom: 12px;
}

.hud__abas {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.hud__back-wrap {
  justify-self: start;
}
.hud__back {
  padding: 6px 12px;
  border: 1px solid #2a3a4c;
  border-radius: 8px;
  background: #14202e;
  color: var(--pb-texto);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}
.hud__back:hover {
  border-color: var(--pb-destaque);
  background: #1b2a3a;
}

.hud__grupo {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.hud__utils {
  justify-self: end;
  display: flex;
  gap: 4px;
}

.hud__link {
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--pb-texto-suave);
  font-size: 0.8rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    background 0.15s ease;
}
.hud__link:hover {
  color: var(--pb-texto);
  background: #14202e;
}

.aba {
  padding: 7px 14px;
  border: 1px solid #2a3a4c;
  border-radius: 8px;
  background: transparent;
  color: var(--pb-texto-suave);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    background 0.2s ease,
    border-color 0.2s ease;
}
.aba:hover {
  color: var(--pb-texto);
}
.aba--ativa {
  background: var(--pb-destaque);
  border-color: var(--pb-destaque);
  color: #06212b;
}
.aba--hard {
  border-color: #7a2f35;
  color: #ff8a8a;
}
.aba--hard:hover {
  color: #ffb0b0;
  border-color: #ff6b6b;
}
.aba--hard.aba--ativa {
  background: #ff6b6b;
  border-color: #ff6b6b;
  color: #2a0709;
}
.aba--trancada {
  opacity: 0.45;
  cursor: not-allowed;
}
.aba--ranking {
  color: #ffd166;
  border-color: #5c4a1f;
}
.aba--ranking:hover {
  border-color: #ffd166;
}

.hud__fases {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-bottom: 14px;
}
.hud__fase {
  width: 32px;
  height: 32px;
  border: 1px solid #2a3a4c;
  border-radius: 8px;
  background: transparent;
  color: var(--pb-texto-suave);
  font-weight: 700;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease,
    transform 0.15s ease;
}
.hud__fase:hover:not(:disabled) {
  border-color: var(--pb-destaque);
  color: var(--pb-texto);
  transform: translateY(-2px);
}
.hud__fase--feita {
  box-shadow: inset 0 -3px 0 var(--pb-ok);
}
.hud__fase--atual {
  background: var(--pb-destaque);
  border-color: var(--pb-destaque);
  color: #06212b;
}
.hud__fase--trancada {
  opacity: 0.35;
  cursor: not-allowed;
}

.hud__topo {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.hud__empresa {
  margin: 0 0 2px;
  color: var(--pb-destaque);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.hud__titulo {
  margin: 0;
  font-size: 1.4rem;
}
.hud__acoes {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.hud__cron {
  margin-top: 12px;
}

.hud__missao {
  margin-top: 12px;
  padding: 10px 14px;
  background: #14202e;
  border-left: 4px solid var(--pb-destaque);
  border-radius: 6px;
  font-size: 0.95rem;
  line-height: 1.4;
}
.hud__cliente {
  color: var(--pb-destaque);
}

.hud__dica {
  margin-top: 8px;
  padding: 10px 14px;
  background: #2a2412;
  border-left: 4px solid #ffd166;
  border-radius: 6px;
  font-size: 0.93rem;
  line-height: 1.45;
  color: #f3e3b3;
}
.hud__dica strong {
  color: #ffd166;
}

.hud__resposta {
  margin-top: 8px;
  padding: 10px 14px;
  background: #12261a;
  border-left: 4px solid var(--pb-ok);
  border-radius: 6px;
  font-size: 0.9rem;
}
.resp__titulo {
  color: var(--pb-ok);
}
.resp__lista {
  margin: 8px 0;
  padding: 0;
  list-style: none;
  font-family: var(--pb-fonte-codigo);
}
.resp__linha {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  transition:
    background 0.2s ease,
    opacity 0.2s ease;
}
.resp__linha code {
  white-space: pre;
  font-family: var(--pb-fonte-codigo);
}
.resp__n {
  flex: none;
  width: 1.2em;
  color: #5c6b7a;
  text-align: right;
}
.resp__linha--feita {
  opacity: 0.45;
}
.resp__linha--atual {
  background: rgba(46, 204, 113, 0.18);
  outline: 1px solid rgba(46, 204, 113, 0.5);
}
.resp__pecas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--pb-texto-suave);
  font-size: 0.85rem;
}
.resp__peca {
  padding: 1px 8px;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 4px;
  color: var(--pb-texto);
  font-family: var(--pb-fonte-codigo);
}
.resp__peca + .resp__peca::before {
  content: "→";
  margin-right: 6px;
  color: var(--pb-texto-suave);
  font-family: system-ui, sans-serif;
}

.btn {
  padding: 8px 16px;
  border: 0;
  border-radius: 8px;
  background: #5c6b7a;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition:
    filter 0.15s ease,
    transform 0.1s ease;
}
.btn:hover:not(:disabled) {
  filter: brightness(1.12);
}
.btn:active:not(:disabled) {
  transform: scale(0.97);
}
.btn--ok {
  background: var(--pb-ok);
  color: #06210f;
}
.btn--dica {
  background: #ffd166;
  color: #2a2006;
}
.btn--resposta {
  background: transparent;
  border: 1px solid var(--pb-ok);
  color: var(--pb-ok);
}
.btn--ghost {
  background: transparent;
  border: 1px solid #3a4b5e;
  color: var(--pb-texto);
}
.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hud__progresso {
  height: 6px;
  margin-top: 12px;
  background: #1b2a3a;
  border-radius: 3px;
  overflow: hidden;
}
.hud__barra {
  height: 100%;
  background: var(--pb-ok);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.hud__mensagem {
  min-height: 1.4em;
  margin: 8px 0 0;
  color: var(--pb-erro);
  font-size: 0.95rem;
}
.hud__mensagem--shake {
  animation: pb-msg-shake 0.3s ease;
}

@keyframes pb-msg-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-6px);
  }
  50% {
    transform: translateX(6px);
  }
  75% {
    transform: translateX(-3px);
  }
}

@media (max-width: 780px) {
  .hud__abas {
    grid-template-columns: 1fr;
    justify-items: center;
  }
  .hud__back-wrap,
  .hud__grupo,
  .hud__utils {
    justify-self: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hud__mensagem--shake {
    animation: none;
  }
}
</style>
