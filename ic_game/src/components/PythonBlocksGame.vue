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
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
} from "../game/data/pythonBlocks/constants";
import { isLevelUnlocked } from "../game/logic/pythonBlocksRules";
import { PythonBlocksScene } from "../game/scenes/PythonBlocksScene";
import { usePythonBlocksTimer } from "../composables/usePythonBlocksTimer";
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
import ConfigModal from "./pythonBlocks/ConfigModal.vue";
import ConfirmModal from "./pythonBlocks/ConfirmModal.vue";
import DayTransitionOverlay from "./pythonBlocks/DayTransitionOverlay.vue";

defineProps({
  storyMode: { type: Boolean, default: false },
});

const emit = defineEmits(["back", "quit"]);

const { t, tm } = useI18n();
const toque = isTouchDevice();
const cron = usePythonBlocksTimer();

const gameRoot = ref(null);
const game = shallowRef(null);
const sceneRef = shallowRef(null);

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
  rankingAberto: false,
  configAberta: false,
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
    freeMode: pythonBlocksConfig.modoLivre,
  });

const trancadas = computed(() =>
  ALL_LEVELS.map((_, indice) => !desbloqueada(indice)),
);
const limiteMs = computed(() => estado.tempoLimite * 1000);
const restanteMs = computed(() => limiteMs.value - cron.estado.decorrido);

const telaAberta = computed(
  () =>
    estado.emailAberto ||
    estado.rankingAberto ||
    estado.configAberta ||
    estado.tutorialAberto ||
    Boolean(estado.transicao),
);
const modalSobreEmail = computed(
  () =>
    estado.rankingAberto ||
    estado.configAberta ||
    estado.tutorialAberto ||
    Boolean(estado.confirmacao) ||
    Boolean(estado.transicao),
);
const modalSobreTransicao = computed(
  () =>
    estado.rankingAberto ||
    estado.configAberta ||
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
const pausaVisivel = computed(
  () =>
    estado.hard &&
    estado.modo === "blocos" &&
    cron.estado.pausado &&
    !estado.pausaPorTela,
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
const digitarAutomatico = () => sceneRef.value?.startAutoTyping();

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

const abrirTutorialDaConfig = () => {
  estado.configAberta = false;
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

const pedirApagarProgresso = () => {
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
      estado.configAberta = false;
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
  pythonBlocksProgress.marcar(estado.id);
  estado.concluidos = pythonBlocksProgress.listar();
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
  const startIndex = findNextPendingIndex(estado.concluidos);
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
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    backgroundColor: "#0f1722",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [scene],
  });

  window.addEventListener("keydown", aoTecla);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", aoTecla);
  cron.zerar();
  game.value?.destroy(true);
  game.value = null;
  sceneRef.value = null;
});
</script>

<template>
  <div class="pb-shell">
    <main class="pb-app" :class="{ 'pb-app--hard': estado.hard }">
      <p class="aviso-giro">{{ $t("pythonBlocks.rotateHint") }}</p>

      <div class="topo">
        <PythonBlocksHud
          :empresa="estado.empresa"
          :titulo="estado.titulo"
          :resumo="estado.resumo"
          :cliente="estado.cliente"
          :dica="estado.dica"
          :respostas="estado.respostas"
          :linha="estado.destaque"
          :mensagem="estado.mensagem"
          :modo="estado.modo"
          :concluidas="linhasConcluidas"
          :total="estado.totalLinhas"
          :nivel="estado.nivel"
          :total-niveis="estado.totalNiveis"
          :total-normais="estado.totalNormais"
          :hard="estado.hard"
          :dias="diasHud"
          :dia-atual="estado.dia"
          :semana="estado.semana"
          :horario="estado.horario"
          :servico-no-dia="estado.servicoNoDia"
          :total-no-dia="estado.totalNoDia"
          :ids-fases="idsFases"
          :concluidos="estado.concluidos"
          :trancadas="trancadas"
          :restante-ms="restanteMs"
          :cron-rodando="cron.estado.rodando"
          :pausado="cron.estado.pausado"
          :toque="toque"
          @validar="validar"
          @limpar="limpar"
          @irpara="irPara"
          @verpedido="estado.emailAberto = true"
          @ranking="estado.rankingAberto = true"
          @tutorial="estado.tutorialAberto = true"
          @config="estado.configAberta = true"
          @back="voltarAoLobby"
          @pausa="alternarPausa"
        />
      </div>

      <div class="palco">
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
          <div v-if="pausaVisivel" class="pausa">
            <p class="pausa__titulo">{{ $t("pythonBlocks.pause.title") }}</p>
            <p class="pausa__texto">{{ $t("pythonBlocks.pause.text") }}</p>
            <button class="pausa__btn" @click="alternarPausa">
              {{ $t("pythonBlocks.pause.resume") }}
            </button>
          </div>
        </Transition>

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

      <div class="lateral">
        <BlockLegend />
      </div>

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
        <ConfigModal
          v-if="estado.configAberta"
          @fechar="estado.configAberta = false"
          @tutorial="abrirTutorialDaConfig"
          @apagar="pedirApagarProgresso"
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

  min-height: 100vh;
  width: 100%;
  background: var(--pb-bg);
  color: var(--pb-texto);
  font-family: var(--pb-fonte-ui);
}

.pb-app {
  display: grid;
  grid-template-columns: minmax(0, 928px) 140px;
  justify-content: center;
  column-gap: 14px;
  align-items: start;
  max-width: 1180px;
  margin: 0 auto;
  padding: 16px;
}
.pb-app--hard {
  --pb-destaque: #ff6b6b;
}

.aviso-giro {
  display: none;
  grid-column: 1 / -1;
  margin: 0 0 12px;
  padding: 8px 12px;
  background: #2a2412;
  border-radius: 6px;
  color: #f3e3b3;
  font-size: 0.85rem;
  text-align: center;
}

.topo {
  grid-column: 1;
  grid-row: 2;
}
.palco {
  grid-column: 1;
  grid-row: 3;
  position: relative;
}
.lateral {
  grid-column: 2;
  grid-row: 3;
}

.pb-canvas {
  width: 100%;
  aspect-ratio: 960 / 480;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #1f2a37;
}
.pb-canvas :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

.digitacao {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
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

.pausa {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: #0b0f14;
  border: 1px solid #5a2a2f;
  border-radius: 10px;
}
.pausa__titulo {
  margin: 0;
  font-size: 1.8rem;
  font-weight: 700;
  color: var(--pb-destaque);
}
.pausa__texto {
  margin: 0 0 8px;
  color: var(--pb-texto-suave);
}
.pausa__btn {
  padding: 10px 26px;
  border: 0;
  border-radius: 8px;
  background: var(--pb-ok);
  color: #06210f;
  font-size: 1rem;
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

@media (max-width: 900px) {
  .pb-app {
    grid-template-columns: minmax(0, 1fr);
  }
  .topo,
  .palco {
    grid-column: 1;
  }
  .lateral {
    grid-column: 1;
    grid-row: 4;
    margin-top: 8px;
  }
}

@media (hover: none) and (pointer: coarse) and (orientation: portrait) {
  .aviso-giro {
    display: block;
    grid-row: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pb-fade-enter-active,
  .pb-fade-leave-active {
    transition: none;
  }
}
</style>
