<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import Phaser from "phaser";
import {
  ALL_LEVELS,
  DAYS,
  HARD_LEVELS,
  NORMAL_LEVELS,
  TOTAL_NORMAL,
  resolveDayTexts,
  resolveLevelTexts,
} from "../game/data/pythonBlocks";
import { isLevelUnlocked } from "../game/logic/pythonBlocksRules";
import { PythonBlocksScene } from "../game/scenes/PythonBlocksScene";
import { usePythonBlocksTimer } from "../composables/usePythonBlocksTimer";
import { useProgressionStore } from "../stores/progression";
import { useGameSessionStore } from "../stores/gameSession";
import { getChallengeXpConfig } from "../game/data/challengesCatalog";
import {
  pythonBlocksConfig,
  pythonBlocksProgress,
  pythonBlocksRecords,
} from "../services/pythonBlocksStorage";
import { pythonBlocksAudio } from "../services/pythonBlocksAudio";
import { isTouchDevice } from "../utils/pythonBlocksMotion";

import PythonBlocksHud from "./pythonBlocks/PythonBlocksHud.vue";
import BlockLegend from "./pythonBlocks/BlockLegend.vue";
import EmailOrderModal from "./pythonBlocks/EmailOrderModal.vue";
import VictoryOverlay from "./pythonBlocks/VictoryOverlay.vue";
import RankingModal from "./pythonBlocks/RankingModal.vue";
import TutorialModal from "./pythonBlocks/TutorialModal.vue";
import ConfirmModal from "./pythonBlocks/ConfirmModal.vue";
import DayTransitionOverlay from "./pythonBlocks/DayTransitionOverlay.vue";
import StagePickerModal from "./pythonBlocks/StagePickerModal.vue";
import PauseModal from "./ui/PauseModal.vue";
import WarningCard from "./ui/WarningCard.vue";
import AppIcon from "./ui/AppIcon.vue";

const props = defineProps({
  storyMode: { type: Boolean, default: false },
  difficulty: { type: String, default: "normal" },
  unlockAllOverride: { type: Boolean, default: false },
});

const emit = defineEmits(["back", "quit"]);

const { t, tm } = useI18n();
const toque = isTouchDevice();
const cron = usePythonBlocksTimer();
const progression = useProgressionStore();
const session = useGameSessionStore();

const gameRoot = ref(null);
const game = shallowRef(null);
const sceneRef = shallowRef(null);
let warningTimer = null;

const idsFases = ALL_LEVELS.map((n) => n.id);
const desafios = computed(() =>
  HARD_LEVELS.map((n) => ({
    id: n.id,
    titulo: t(`pythonBlocks.levels.${n.id}.title`),
    limite: n.tempoLimite,
  })),
);
const diasHud = computed(() =>
  DAYS.map((d) => ({
    numero: d.numero,
    titulo: t(`pythonBlocks.days.${d.numero}.title`),
    indiceInicial: d.indiceInicial,
    quantidade: d.servicos.length,
  })),
);

const findNextPendingIndex = (completedIds) => {
  const pending = ALL_LEVELS.findIndex((n) => !completedIds.includes(n.id));
  return pending === -1 ? 0 : pending;
};

const initialCompleted = pythonBlocksProgress.listar();
const estado = reactive({
  id: "",
  empresa: t("pythonBlocks.company"),
  gerente: t("pythonBlocks.manager"),
  titulo: "",
  resumo: "",
  cliente: {},
  email: {},
  respostas: [],
  nivel: 0,
  totalNiveis: ALL_LEVELS.length,
  totalNormais: TOTAL_NORMAL,
  hard: false,
  tipoFase: "normal",
  dia: 1,
  semana: "",
  horario: "",
  servicoNoDia: 1,
  totalNoDia: 1,
  tempoLimite: 0,
  totalLinhas: 0,
  linha: 0,
  destaque: 0,
  dica: "",
  mensagem: "",
  modo: "blocos",
  digitado: 0,
  digitacaoAuto: false,
  saida: "",
  agradecimento: "",
  aprendizado: "",
  resultado: null,
  concluidos: initialCompleted,
  emailAberto: false,
  pausaAberta: false,
  seletorAberto: false,
  legendaAberta: false,
  rankingAberto: false,
  tutorialAberto: !pythonBlocksProgress.tutorialVisto(),
  confirmacao: null,
  transicao: null,
  diaApresentado: 0,
  versaoRecordes: 0,
  faseSolicitada: null,
  cronometroIniciado: false,
  pausaPorTela: false,
});

const desbloqueada = (index) =>
  isLevelUnlocked({
    index,
    completedIds: estado.concluidos,
    levels: ALL_LEVELS,
    days: DAYS,
    totalNormal: TOTAL_NORMAL,
    freeMode: pythonBlocksConfig.modoLivre || props.unlockAllOverride,
  });

const trancadas = computed(() =>
  ALL_LEVELS.map((_, indice) => !desbloqueada(indice)),
);
const limiteMs = computed(() => estado.tempoLimite * 1000);
const restanteMs = computed(() => limiteMs.value - cron.estado.decorrido);

const telaAberta = computed(
  () =>
    estado.emailAberto ||
    estado.pausaAberta ||
    estado.seletorAberto ||
    estado.legendaAberta ||
    estado.rankingAberto ||
    estado.tutorialAberto ||
    Boolean(estado.transicao),
);
const modalSobreEmail = computed(
  () =>
    estado.pausaAberta ||
    estado.seletorAberto ||
    estado.legendaAberta ||
    estado.rankingAberto ||
    estado.tutorialAberto ||
    Boolean(estado.confirmacao) ||
    Boolean(estado.transicao),
);
const modalSobreTransicao = computed(
  () =>
    estado.pausaAberta ||
    estado.seletorAberto ||
    estado.legendaAberta ||
    estado.rankingAberto ||
    estado.tutorialAberto ||
    Boolean(estado.confirmacao),
);

const ultimoHard = computed(() => estado.nivel === estado.totalNiveis - 1);
const ultimoDoDia = computed(
  () => !estado.hard && estado.servicoNoDia === estado.totalNoDia,
);
const almocoAgora = computed(() => {
  const dia = DAYS[estado.dia - 1];
  return (
    !estado.hard &&
    Boolean(dia) &&
    dia.intervaloApos === estado.servicoNoDia - 1
  );
});
const rotuloContador = computed(() =>
  estado.hard
    ? t("pythonBlocks.email.counterHard", {
        num: estado.nivel - estado.totalNormais + 1,
        total: estado.totalNiveis - estado.totalNormais,
      })
    : t("pythonBlocks.email.counterNormal", {
        day: estado.dia,
        num: estado.servicoNoDia,
        total: estado.totalNoDia,
      }),
);
const linhasConcluidas = computed(() =>
  estado.modo === "blocos" ? estado.linha : estado.totalLinhas,
);
const acoesBloqueadas = computed(
  () =>
    estado.modo !== "blocos" || telaAberta.value || Boolean(estado.confirmacao),
);
const remetente = computed(() =>
  estado.cliente.contato
    ? `${estado.cliente.contato} (${estado.cliente.empresa})`
    : "",
);

const rotuloPrimario = computed(() => {
  if (estado.hard) {
    return ultimoHard.value
      ? t("pythonBlocks.victory.primaryHardLast")
      : t("pythonBlocks.victory.primaryHardNext");
  }
  if (ultimoDoDia.value) return t("pythonBlocks.victory.primaryEndOfDay");
  if (almocoAgora.value) return t("pythonBlocks.victory.primaryLunch");
  return t("pythonBlocks.victory.primaryNext");
});
const rotuloSecundario = computed(() =>
  estado.hard && ultimoHard.value
    ? t("pythonBlocks.victory.secondaryRanking")
    : "",
);

const diaDaTransicao = computed(() => {
  if (!estado.transicao) return null;
  const dayDef = DAYS[estado.transicao.dia - 1];
  return dayDef ? resolveDayTexts(dayDef, t, tm) : null;
});
const servicosNaTransicao = computed(() => {
  if (!estado.transicao) return 0;
  const dayDef = DAYS[estado.transicao.dia - 1];
  return dayDef ? dayDef.servicos.length : 0;
});

const irPara = (nivel) => {
  if (!desbloqueada(nivel)) return;
  estado.faseSolicitada = nivel;
  sceneRef.value?.loadLevel(nivel);
};

const validar = () => sceneRef.value?.validateLine();
const limpar = () => sceneRef.value?.clearCurrentLine();
const desfazer = () => sceneRef.value?.undoLastBlock();
const digitarAutomatico = () => sceneRef.value?.startAutoTyping();

const abrirPausa = () => {
  estado.pausaAberta = true;
};
const fecharPausa = () => {
  estado.pausaAberta = false;
};
const abrirSubModalDaPausa = (campo) => {
  estado.pausaAberta = false;
  estado[campo] = true;
};

const voltarAoLobby = () => {
  cron.zerar();
  emit("back");
};

const continuar = () => {
  if (estado.hard) {
    irPara(ultimoHard.value ? 0 : estado.nivel + 1);
    return;
  }
  if (ultimoDoDia.value) {
    estado.transicao = { tipo: "fim", dia: estado.dia };
    return;
  }
  if (almocoAgora.value) {
    estado.transicao = { tipo: "almoco", dia: estado.dia };
    return;
  }
  irPara(estado.nivel + 1);
};

const acaoSecundaria = () => {
  estado.rankingAberto = true;
};

const aoContinuarTransicao = () => {
  const transicao = estado.transicao;
  if (!transicao) return;

  if (transicao.tipo === "inicio") {
    estado.transicao = null;
    pythonBlocksAudio.play("email");
    return;
  }
  if (transicao.tipo === "almoco") {
    irPara(estado.nivel + 1);
    return;
  }
  if (transicao.dia === DAYS.length) {
    estado.transicao = null;
    voltarAoLobby();
    return;
  }
  irPara(DAYS[transicao.dia].indiceInicial);
};

const aoSecundariaTransicao = () => {
  estado.transicao = null;
  irPara(estado.totalNormais);
};

const aoPercepcao = (valor) => {
  if (
    estado.transicao &&
    diaDaTransicao.value &&
    diaDaTransicao.value.pergunta
  ) {
    pythonBlocksProgress.registrarPercepcao(
      diaDaTransicao.value.pergunta.dia,
      valor,
    );
  }
};

const alternarPausa = () => {
  if (!estado.hard || !cron.estado.rodando) return;
  if (cron.estado.pausado) cron.retomar();
  else cron.pausar();
};

const fecharTutorial = () => {
  pythonBlocksProgress.marcarTutorialVisto();
  estado.tutorialAberto = false;
};

const abrirTutorialDaConfig = (closeSettings) => {
  closeSettings?.();
  estado.pausaAberta = false;
  estado.tutorialAberto = true;
};

const pedirLimparRecordes = () => {
  estado.confirmacao = {
    titulo: t("pythonBlocks.confirm.clearRecordsTitle"),
    texto: t("pythonBlocks.confirm.clearRecordsText"),
    rotulo: t("pythonBlocks.confirm.clearRecordsConfirm"),
    acao: async () => {
      await pythonBlocksRecords.limpar();
      estado.versaoRecordes += 1;
    },
  };
};

const pedirApagarProgresso = (closeSettings) => {
  estado.confirmacao = {
    titulo: t("pythonBlocks.confirm.resetProgressTitle"),
    texto: t("pythonBlocks.confirm.resetProgressText"),
    rotulo: t("pythonBlocks.confirm.resetProgressConfirm"),
    acao: async () => {
      pythonBlocksProgress.limpar();
      await pythonBlocksRecords.limpar();
      estado.concluidos = [];
      estado.diaApresentado = 0;
      estado.versaoRecordes += 1;
      closeSettings?.();
      estado.pausaAberta = false;
      irPara(0);
    },
  };
};

const confirmar = async () => {
  const { acao } = estado.confirmacao;
  estado.confirmacao = null;
  await acao();
};

const concluirFase = async () => {
  const isFirstCompletion = !estado.concluidos.includes(estado.id);
  pythonBlocksProgress.marcar(estado.id);
  estado.concluidos = pythonBlocksProgress.listar();

  if (isFirstCompletion && !session.challengeUnlockedByCheat) {
    const xpCfg = getChallengeXpConfig(
      "python-blocks",
      estado.hard ? "hard" : "normal",
    );
    if (xpCfg.perLevel > 0) {
      progression.addXp(xpCfg.perLevel, "python_blocks_service");
    }
  }

  if (!estado.hard) return;

  const tempoMs = Math.round(cron.parar());
  const noPrazo = tempoMs <= limiteMs.value;
  const registro = await pythonBlocksRecords.registrar(estado.id, {
    tempoMs,
    noPrazo,
  });
  estado.resultado = {
    tempoMs,
    noPrazo,
    atrasoMs: Math.max(0, tempoMs - limiteMs.value),
    recorde: registro.recorde,
  };
};

const aoFaseIniciada = (d) => {
  if (estado.faseSolicitada !== null && estado.faseSolicitada !== d.nivel) {
    sceneRef.value?.loadLevel(estado.faseSolicitada);
    return;
  }
  estado.faseSolicitada = null;

  const levelDef = ALL_LEVELS[d.nivel];
  const texts = resolveLevelTexts(levelDef, t, tm);

  cron.zerar();
  Object.assign(estado, {
    id: d.id,
    empresa: t("pythonBlocks.company"),
    gerente: t("pythonBlocks.manager"),
    titulo: texts.titulo,
    resumo: texts.resumo,
    cliente: texts.cliente,
    email: texts.email,
    respostas: d.respostas || [],
    nivel: d.nivel,
    totalNiveis: d.totalNiveis,
    totalNormais: d.totalNormais,
    hard: d.hard,
    tipoFase: d.tipo,
    dia: d.dia,
    semana: d.dia ? t(`pythonBlocks.days.${d.dia}.weekday`) : "",
    horario: d.horario,
    servicoNoDia: d.servicoNoDia,
    totalNoDia: d.totalNoDia,
    tempoLimite: d.tempoLimite,
    totalLinhas: d.totalLinhas,
    linha: 0,
    destaque: 0,
    dica: "",
    mensagem: "",
    modo: "blocos",
    digitado: 0,
    digitacaoAuto: false,
    saida: "",
    agradecimento: "",
    aprendizado: "",
    resultado: null,
    cronometroIniciado: false,
    pausaPorTela: false,
    pausaAberta: false,
    seletorAberto: false,
    legendaAberta: false,
    emailAberto: true,
  });

  const abreODia =
    d.dia > 0 && d.servicoNoDia === 1 && estado.diaApresentado !== d.dia;
  if (abreODia) estado.diaApresentado = d.dia;
  estado.transicao = abreODia ? { tipo: "inicio", dia: d.dia } : null;

  if (!abreODia && !estado.tutorialAberto) pythonBlocksAudio.play("email");
};

const aoLinhaIniciada = (d) => {
  const levelDef = ALL_LEVELS[estado.nivel];
  const texts = resolveLevelTexts(levelDef, t, tm);
  estado.linha = d.indice;
  estado.destaque = d.destaque !== undefined ? d.destaque : d.indice;
  estado.dica = d.isBugSearch
    ? texts.dicaBusca
    : texts.lineHints[estado.destaque] || "";
  estado.mensagem = "";
};

const aoMensagem = (texto) => {
  estado.mensagem = texto;
  clearTimeout(warningTimer);
  if (texto) {
    warningTimer = setTimeout(() => {
      estado.mensagem = "";
    }, 3200);
  }
};

const aoModo = (modo) => {
  estado.modo = modo;
  if (modo === "transicao") concluirFase();
};

const aoProgresso = ({ atual, total }) => {
  estado.digitado = total ? Math.round((atual / total) * 100) : 0;
};

const aoDigitacaoAuto = (ativa) => {
  estado.digitacaoAuto = ativa;
};

const aoVitoria = (d) => {
  const levelDef = ALL_LEVELS[estado.nivel];
  const texts = resolveLevelTexts(levelDef, t, tm);
  estado.saida = d.saida;
  estado.agradecimento = texts.agradecimento;
  estado.aprendizado = texts.aprendizado;
  estado.modo = "vitoria";
  pythonBlocksAudio.play("vitoria");
};

watch(telaAberta, (aberta) => {
  if (!estado.hard || estado.modo !== "blocos") return;

  if (aberta) {
    if (cron.estado.rodando && !cron.estado.pausado) {
      cron.pausar();
      estado.pausaPorTela = true;
    }
    return;
  }

  if (!estado.cronometroIniciado) {
    cron.iniciar();
    estado.cronometroIniciado = true;
    return;
  }

  if (estado.pausaPorTela) {
    cron.retomar();
    estado.pausaPorTela = false;
  }
});

const aoTecla = (e) => {
  const livre =
    estado.modo === "blocos" &&
    !telaAberta.value &&
    !estado.confirmacao &&
    !cron.estado.pausado;
  if (!livre) return;

  if (e.key === "Enter" && !e.repeat) {
    e.preventDefault();
    validar();
  } else if (e.key === "Backspace") {
    e.preventDefault();
    sceneRef.value?.undoLastBlock();
  }
};

onMounted(() => {
  const startIndex =
    props.difficulty === "hard" && desbloqueada(TOTAL_NORMAL)
      ? TOTAL_NORMAL
      : findNextPendingIndex(estado.concluidos);
  const scene = new PythonBlocksScene({
    initialLevel: startIndex,
    translate: t,
    callbacks: {
      onPhaseStarted: aoFaseIniciada,
      onLineStarted: aoLinhaIniciada,
      onLineMessage: aoMensagem,
      onModeChanged: aoModo,
      onTypingProgress: aoProgresso,
      onAutoTyping: aoDigitacaoAuto,
      onVictory: aoVitoria,
    },
  });
  sceneRef.value = scene;

  game.value = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot.value,
    backgroundColor: "#0f1722",
    render: {
      antialias: true,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: "100%",
      height: "100%",
    },
    scene: [scene],
  });

  window.addEventListener("keydown", aoTecla);
});

onBeforeUnmount(() => {
  clearTimeout(warningTimer);
  window.removeEventListener("keydown", aoTecla);
  cron.zerar();
  game.value?.destroy(true);
  game.value = null;
  sceneRef.value = null;
});
</script>

<template>
  <div class="pb-shell">
    <WarningCard
      :isVisible="Boolean(estado.mensagem)"
      :message="estado.mensagem"
      type="error"
    />

    <main class="pb-app" :class="{ 'pb-app--hard': estado.hard }">
      <PythonBlocksHud
        :titulo="estado.titulo"
        :resumo="estado.resumo"
        :cliente="estado.cliente"
        :dica="estado.dica"
        :respostas="estado.respostas"
        :linha="estado.destaque"
        :modo="estado.modo"
        :concluidas="linhasConcluidas"
        :total="estado.totalLinhas"
        :nivel="estado.nivel"
        :total-niveis="estado.totalNiveis"
        :total-normais="estado.totalNormais"
        :hard="estado.hard"
        :dia-atual="estado.dia"
        :servico-no-dia="estado.servicoNoDia"
        :total-no-dia="estado.totalNoDia"
        :restante-ms="restanteMs"
        :cron-rodando="cron.estado.rodando"
        :pausado="cron.estado.pausado"
        @open-picker="estado.seletorAberto = true"
        @open-pause="abrirPausa"
        @verpedido="estado.emailAberto = true"
        @pausa="alternarPausa"
      />

      <div class="pb-stage-row">
        <div class="pb-workspace">
          <div
            ref="gameRoot"
            class="pb-canvas"
            :aria-label="$t('games.python-blocks.title')"
          ></div>

          <div v-if="estado.modo === 'digitando'" class="digitacao">
            <p class="digitacao__texto">
              {{
                estado.digitacaoAuto
                  ? $t("pythonBlocks.typing.auto")
                  : $t("pythonBlocks.typing.prompt")
              }}
              ({{ estado.digitado }}%)
            </p>
            <button
              v-if="!estado.digitacaoAuto"
              class="digitacao__auto"
              @click="digitarAutomatico"
            >
              {{ $t("pythonBlocks.typing.autoBtn") }}
            </button>
          </div>

          <Transition name="pb-fade">
            <VictoryOverlay
              v-if="estado.modo === 'vitoria'"
              :hard="estado.hard"
              :tipo="estado.tipoFase"
              :remetente="remetente"
              :saida="estado.saida"
              :agradecimento="estado.agradecimento"
              :aprendizado="estado.aprendizado"
              :resultado="estado.resultado"
              :rotulo-primario="rotuloPrimario"
              :rotulo-secundario="rotuloSecundario"
              @continuar="continuar"
              @secundaria="acaoSecundaria"
            />
          </Transition>
        </div>

        <aside class="pb-desktop-legend">
          <BlockLegend />
        </aside>
      </div>

      <!-- Barra de Ações Tátil Inferior (padrão MatrixMirrorGame) -->
      <footer class="pb-bottom-actions">
        <button
          type="button"
          class="btn-tactile btn-tactile--ghost-dark btn-tactile--lg pb-btn-clear"
          :disabled="acoesBloqueadas"
          @click="limpar"
        >
          {{ $t("pythonBlocks.hud.clear") }}
        </button>

        <button
          type="button"
          class="btn-tactile btn-tactile--ghost-dark btn-tactile--lg pb-btn-undo"
          :disabled="acoesBloqueadas"
          :aria-label="$t('pythonBlocks.hud.undo')"
          @click="desfazer"
        >
          <AppIcon name="undo" :size="18" />
          <span class="pb-undo-label">{{ $t("pythonBlocks.hud.undo") }}</span>
        </button>

        <button
          type="button"
          class="btn-tactile btn-tactile--primary btn-tactile--gloss btn-tactile--lg pb-btn-validate"
          :disabled="acoesBloqueadas"
          @click="validar"
        >
          {{
            toque
              ? $t("pythonBlocks.hud.validate")
              : $t("pythonBlocks.hud.validateKey")
          }}
        </button>
      </footer>

      <!-- PauseModal Compartilhado com menus secundários centralizados -->
      <PauseModal
        :isOpen="estado.pausaAberta"
        :description="estado.titulo"
        :show-restart="false"
        :game-settings-title="$t('pythonBlocks.config.title')"
        @resume="fecharPausa"
        @quit="voltarAoLobby"
      >
        <template #game-actions>
          <button
            type="button"
            class="btn-tactile btn-tactile--secondary btn-tactile--lg btn-tactile--block"
            @click="abrirSubModalDaPausa('seletorAberto')"
          >
            <span>{{ $t("pythonBlocks.hud.stagesBtn") }}</span>
          </button>

          <div class="pb-pause-grid">
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary"
              @click="abrirSubModalDaPausa('tutorialAberto')"
            >
              <span>{{ $t("pythonBlocks.hud.tutorialBtn") }}</span>
            </button>
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary"
              @click="abrirSubModalDaPausa('rankingAberto')"
            >
              <span>{{ $t("pythonBlocks.hud.rankingTab") }}</span>
            </button>
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary pb-grid-span"
              @click="abrirSubModalDaPausa('legendaAberta')"
            >
              <span>{{ $t("pythonBlocks.hud.legendBtn") }}</span>
            </button>
          </div>
        </template>

        <template #game-settings>
          <div class="setting-row">
            <div class="setting-copy">
              <span class="setting-label">
                {{ $t("pythonBlocks.config.freeModeTitle") }}
              </span>
              <p class="setting-desc">
                {{ $t("pythonBlocks.config.freeModeDesc") }}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              class="aero-switch"
              :class="{ 'is-on': pythonBlocksConfig.modoLivre }"
              :aria-checked="pythonBlocksConfig.modoLivre"
              :aria-label="$t('pythonBlocks.config.freeModeTitle')"
              @click="
                pythonBlocksConfig.modoLivre = !pythonBlocksConfig.modoLivre
              "
            >
              <span class="aero-switch-thumb" />
            </button>
          </div>
        </template>

        <template #game-actions-settings="{ closeSettings }">
          <button
            type="button"
            class="btn-tactile btn-tactile--secondary btn-tactile--sm"
            @click="abrirTutorialDaConfig(closeSettings)"
          >
            {{ $t("pythonBlocks.config.tutorialBtn") }}
          </button>
          <button
            type="button"
            class="btn-tactile btn-tactile--danger-soft btn-tactile--sm"
            @click="pedirApagarProgresso(closeSettings)"
          >
            {{ $t("pythonBlocks.config.resetBtn") }}
          </button>
        </template>
      </PauseModal>

      <Transition name="pb-fade">
        <StagePickerModal
          v-if="estado.seletorAberto"
          :dias="diasHud"
          :dia-atual="estado.dia"
          :hard="estado.hard"
          :nivel="estado.nivel"
          :total-niveis="estado.totalNiveis"
          :total-normais="estado.totalNormais"
          :ids-fases="idsFases"
          :concluidos="estado.concluidos"
          :trancadas="trancadas"
          @select="irPara"
          @close="estado.seletorAberto = false"
        />
      </Transition>

      <Transition name="pb-fade">
        <div
          v-if="estado.legendaAberta"
          class="pb-legend-backdrop"
          role="dialog"
          aria-modal="true"
          :aria-label="$t('pythonBlocks.legend.ariaLabel')"
          @click.self="estado.legendaAberta = false"
        >
          <div class="pb-legend-modal">
            <BlockLegend />
            <button
              type="button"
              class="btn-tactile btn-tactile--secondary btn-tactile--block"
              @click="estado.legendaAberta = false"
            >
              {{ $t("pythonBlocks.hud.pickerClose") }}
            </button>
          </div>
        </div>
      </Transition>

      <Transition name="pb-fade">
        <EmailOrderModal
          v-if="estado.emailAberto"
          :empresa="estado.empresa"
          :gerente="estado.gerente"
          :cliente="estado.cliente"
          :email="estado.email"
          :contador="rotuloContador"
          :hard="estado.hard"
          :tempo-limite="estado.tempoLimite"
          :ativo="!modalSobreEmail"
          @comecar="estado.emailAberto = false"
        />
      </Transition>

      <Transition name="pb-fade">
        <DayTransitionOverlay
          v-if="estado.transicao && diaDaTransicao"
          :key="estado.transicao.tipo + estado.transicao.dia"
          :tipo="estado.transicao.tipo"
          :dia="diaDaTransicao"
          :aprendizados="diaDaTransicao.aprendizados"
          :servicos="servicosNaTransicao"
          :ultimo-dia="estado.transicao.dia === DAYS.length"
          :tem-extra="estado.transicao.dia === 1"
          :ativo="!modalSobreTransicao"
          @continuar="aoContinuarTransicao"
          @secundaria="aoSecundariaTransicao"
          @percepcao="aoPercepcao"
        />
      </Transition>

      <Transition name="pb-fade">
        <RankingModal
          v-if="estado.rankingAberto"
          :key="estado.versaoRecordes"
          :desafios="desafios"
          @fechar="estado.rankingAberto = false"
          @limpar="pedirLimparRecordes"
        />
      </Transition>

      <Transition name="pb-fade">
        <TutorialModal
          v-if="estado.tutorialAberto"
          :toque="toque"
          @fechar="fecharTutorial"
        />
      </Transition>

      <Transition name="pb-fade">
        <ConfirmModal
          v-if="estado.confirmacao"
          :titulo="estado.confirmacao.titulo"
          :texto="estado.confirmacao.texto"
          :rotulo="estado.confirmacao.rotulo"
          @confirmar="confirmar"
          @cancelar="estado.confirmacao = null"
        />
      </Transition>
    </main>
  </div>
</template>

<style scoped>
.pb-shell {
  --pb-bg: #0b0f14;
  --pb-painel: #0f1722;
  --pb-texto: #e6edf3;
  --pb-texto-suave: #8b98a5;
  --pb-ok: #2ecc71;
  --pb-erro: #ff6b6b;
  --pb-destaque: #4cc9f0;
  --pb-fonte-codigo: var(--font-mono, "DM Mono", "Courier New", monospace);
  --pb-fonte-ui: var(--font-main, "Space Grotesk", system-ui, sans-serif);

  height: 100svh;
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--pb-bg);
  color: var(--pb-texto);
  font-family: var(--pb-fonte-ui);
}

:global([data-ui-theme="tech-no-logic"]) .pb-shell {
  --pb-bg: #141418;
  --pb-painel: #1d1d23;
  --pb-ok: #12f423;
  --pb-erro: #f51161;
  --pb-destaque: #f51161;
}

.pb-app {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: max(10px, env(safe-area-inset-top)) 12px
    max(12px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pb-app--hard {
  --pb-destaque: #ff6b6b;
}

.pb-stage-row {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
  gap: 14px;
}

.pb-workspace {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.pb-canvas {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #1f2a37;
  background: var(--pb-painel);
}

.pb-canvas :deep(canvas) {
  display: block;
}

.pb-desktop-legend {
  flex: 0 0 144px;
  align-self: flex-start;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--pb-painel);
  border: 1px solid #1f2a37;
}

:global([data-ui-theme="tech-no-logic"]) .pb-canvas,
:global([data-ui-theme="tech-no-logic"]) .pb-desktop-legend {
  border-color: rgba(255, 255, 255, 0.16);
}

.pb-bottom-actions {
  flex-shrink: 0;
  width: min(100%, 560px);
  margin: 0 auto;
  display: flex;
  gap: 8px;
}

.pb-btn-clear {
  flex: 0.28;
}

.pb-btn-undo {
  flex: 0.28;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.pb-btn-validate {
  flex: 0.44;
}

.pb-pause-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.pb-grid-span {
  grid-column: 1 / -1;
}

.pb-legend-backdrop {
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

.pb-legend-modal {
  width: min(340px, 100%);
  padding: 18px;
  border-radius: 14px;
  background: #111927;
  border: 1px solid #263448;
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.digitacao {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.digitacao__texto {
  margin: 0;
  color: var(--pb-texto-suave);
  font-family: var(--pb-fonte-codigo);
}

.digitacao__auto {
  padding: 6px 14px;
  border: 1px solid var(--pb-ok);
  border-radius: 8px;
  background: transparent;
  color: var(--pb-ok);
  font-weight: 700;
  cursor: pointer;
}

.pb-fade-enter-active,
.pb-fade-leave-active {
  transition: opacity 0.22s ease;
}

.pb-fade-enter-from,
.pb-fade-leave-to {
  opacity: 0;
}

@media (max-width: 1079px) {
  .pb-desktop-legend {
    display: none;
  }
}

@media (max-width: 440px) {
  .pb-undo-label {
    display: none;
  }

  .pb-btn-undo {
    flex: 0.2;
  }

  .pb-btn-clear {
    flex: 0.3;
  }

  .pb-btn-validate {
    flex: 0.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pb-fade-enter-active,
  .pb-fade-leave-active {
    transition: none;
  }
}
</style>
