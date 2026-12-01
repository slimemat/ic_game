<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { animateCount, isReducedMotion } from "../../utils/pythonBlocksMotion";

const props = defineProps({
  tipo: { type: String, default: "inicio" },
  dia: { type: Object, default: () => ({}) },
  aprendizados: { type: Array, default: () => [] },
  servicos: { type: Number, default: 0 },
  ultimoDia: { type: Boolean, default: false },
  temExtra: { type: Boolean, default: false },
  ativo: { type: Boolean, default: true },
});
const emit = defineEmits(["continuar", "secundaria", "percepcao"]);

const { t } = useI18n();
const FAIXAS = { inicio: [360, 480], almoco: [720, 810], fim: [1020, 1080] };

const estrelas = Array.from({ length: 28 }, () => ({
  x: Math.random() * 100,
  y: Math.random() * 55,
}));
const predios = Array.from({ length: 18 }, () => ({
  l: 46 + Math.random() * 46,
  a: 70 + Math.random() * 130,
}));

const indiceFala = ref(0);
const textoMostrado = ref("");
const digitando = ref(false);
const minutos = ref(FAIXAS[props.tipo][0]);
const respondida = ref("");
const scenePhase = ref("start");

let intervalo = null;
let temporizadorAvanco = null;
let temporizadorCena = null;
let cancelCount = () => {};

const falas = computed(() => {
  if (props.tipo === "almoco")
    return props.dia.almoco ? [props.dia.almoco] : [];
  if (props.tipo === "fim") return props.dia.fechamento || [];
  return props.dia.abertura || [];
});
const falaAtual = computed(() => falas.value[indiceFala.value]);
const ultimaFala = computed(() => indiceFala.value >= falas.value.length - 1);
const mostrarPergunta = computed(
  () =>
    props.tipo === "inicio" &&
    Boolean(props.dia.pergunta) &&
    indiceFala.value === 0,
);
const kicker = computed(
  () =>
    ({
      inicio: props.dia.semana,
      almoco: t("pythonBlocks.transition.kickerLunch"),
      fim: t("pythonBlocks.transition.kickerEnd"),
    })[props.tipo],
);
const titulo = computed(
  () =>
    ({
      inicio: t("pythonBlocks.transition.titleStart", {
        day: props.dia.numero,
      }),
      almoco: t("pythonBlocks.transition.titleLunch"),
      fim: t("pythonBlocks.transition.titleEnd", { day: props.dia.numero }),
    })[props.tipo],
);
const subtitulo = computed(() =>
  props.tipo === "inicio" ? props.dia.titulo : "",
);
const relogio = computed(() => {
  const total = Math.round(minutos.value);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});
const rotuloPrimario = computed(() => {
  if (!ultimaFala.value) return t("pythonBlocks.transition.continueBtn");
  if (props.tipo === "inicio") return t("pythonBlocks.transition.startDayBtn");
  if (props.tipo === "almoco")
    return t("pythonBlocks.transition.backToWorkBtn");
  return props.ultimoDia
    ? t("pythonBlocks.transition.backToLobbyBtn")
    : t("pythonBlocks.transition.nextDayBtn", { day: props.dia.numero + 1 });
});
const inicialFalante = computed(() =>
  falaAtual.value ? falaAtual.value.speaker[0] : "",
);

const skyState = computed(() => {
  const settled = scenePhase.value === "end";
  if (props.tipo === "inicio") {
    return {
      dia: settled ? 1 : 0,
      noite: settled ? 0 : 1,
      entardecer: 0,
      estrelas: settled ? 0 : 1,
      luzes: settled ? 0 : 0.9,
      solY: settled ? "14vh" : "50vh",
      solOpacity: settled ? 1 : 0,
      luaY: "50vh",
      luaOpacity: 0,
    };
  }
  if (props.tipo === "almoco") {
    return {
      dia: 1,
      noite: 0,
      entardecer: 0,
      estrelas: 0,
      luzes: 0,
      solY: "10vh",
      solOpacity: 1,
      luaY: "50vh",
      luaOpacity: 0,
    };
  }
  return {
    dia: settled ? 0 : 1,
    noite: settled ? 1 : 0,
    entardecer: settled ? 0.25 : 0,
    estrelas: settled ? 1 : 0,
    luzes: settled ? 0.9 : 0,
    solY: settled ? "66vh" : "14vh",
    solOpacity: settled ? 0 : 1,
    luaY: settled ? "12vh" : "50vh",
    luaOpacity: settled ? 1 : 0,
  };
});

const pararDigitacao = () => {
  if (intervalo) {
    window.clearInterval(intervalo);
    intervalo = null;
  }
  digitando.value = false;
};

const digitar = (texto) => {
  pararDigitacao();
  if (isReducedMotion()) {
    textoMostrado.value = texto;
    return;
  }
  textoMostrado.value = "";
  digitando.value = true;
  let escritos = 0;
  intervalo = window.setInterval(() => {
    escritos += 1;
    textoMostrado.value = texto.slice(0, escritos);
    if (escritos >= texto.length) pararDigitacao();
  }, 22);
};

const mostrarFala = () => {
  if (falaAtual.value) digitar(falaAtual.value.text);
};

const proximo = () => {
  if (digitando.value) {
    pararDigitacao();
    textoMostrado.value = falaAtual.value.text;
    return;
  }
  if (!ultimaFala.value) {
    indiceFala.value += 1;
    mostrarFala();
    return;
  }
  emit("continuar");
};

const responder = (valor) => {
  if (respondida.value) return;
  respondida.value = valor;
  emit("percepcao", valor);
  temporizadorAvanco = window.setTimeout(() => {
    if (!ultimaFala.value) {
      indiceFala.value += 1;
      mostrarFala();
    }
  }, 450);
};

const aoTecla = (e) => {
  if (!props.ativo || e.key !== "Enter" || e.repeat) return;
  e.preventDefault();
  proximo();
};

onMounted(() => {
  window.addEventListener("keydown", aoTecla);
  const [de, ate] = FAIXAS[props.tipo];

  if (isReducedMotion()) {
    scenePhase.value = "end";
    minutos.value = ate;
  } else {
    temporizadorCena = window.setTimeout(() => {
      scenePhase.value = "end";
    }, 150);
    cancelCount = animateCount(
      ate - de,
      props.tipo === "almoco" ? 1600 : 2600,
      (v) => {
        minutos.value = de + v;
      },
      200,
    );
  }
  mostrarFala();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", aoTecla);
  pararDigitacao();
  cancelCount();
  window.clearTimeout(temporizadorAvanco);
  window.clearTimeout(temporizadorCena);
});
</script>

<template>
  <div class="td" role="dialog" aria-modal="true" :aria-label="titulo">
    <div class="td__ceu td__ceu--dia" :style="{ opacity: skyState.dia }"></div>
    <div
      class="td__ceu td__ceu--entardecer"
      :style="{ opacity: skyState.entardecer }"
    ></div>
    <div
      class="td__ceu td__ceu--noite"
      :style="{ opacity: skyState.noite }"
    ></div>

    <div
      class="td__estrelas"
      :style="{ opacity: skyState.estrelas }"
      aria-hidden="true"
    >
      <i
        v-for="(e, i) in estrelas"
        :key="i"
        class="td__estrela"
        :style="{ left: e.x + '%', top: e.y + '%' }"
      ></i>
    </div>

    <div
      class="td__astro td__sol"
      :style="{
        transform: `translateY(${skyState.solY})`,
        opacity: skyState.solOpacity,
      }"
      aria-hidden="true"
    ></div>
    <div
      class="td__astro td__lua"
      :style="{
        transform: `translateY(${skyState.luaY})`,
        opacity: skyState.luaOpacity,
      }"
      aria-hidden="true"
    ></div>

    <div class="td__cidade" aria-hidden="true">
      <span
        v-for="(p, i) in predios"
        :key="i"
        class="td__predio"
        :style="{ width: p.l + 'px', height: p.a + 'px' }"
      >
        <i class="td__luz" :style="{ opacity: skyState.luzes }"></i>
      </span>
    </div>

    <div class="td__conteudo">
      <p class="td__kicker">{{ kicker }}</p>
      <h2 class="td__titulo">{{ titulo }}</h2>
      <p v-if="subtitulo" class="td__subtitulo">{{ subtitulo }}</p>
      <p class="td__relogio" role="timer">{{ relogio }}</p>

      <div v-if="falaAtual" class="td__fala">
        <span class="td__avatar" aria-hidden="true">{{ inicialFalante }}</span>
        <div>
          <strong class="td__falante">{{ falaAtual.speaker }}</strong>
          <p class="td__texto">{{ textoMostrado }}</p>
        </div>
      </div>

      <div v-if="mostrarPergunta" class="td__pergunta">
        <span class="td__pergunta-texto">{{ dia.pergunta.texto }}</span>
        <div class="td__chips">
          <button
            v-for="opcao in dia.pergunta.opcoes"
            :key="opcao"
            class="td__chip"
            :class="{ 'td__chip--ativo': respondida === opcao }"
            :disabled="Boolean(respondida) && respondida !== opcao"
            @click="responder(opcao)"
          >
            {{ opcao }}
          </button>
        </div>
      </div>

      <div v-if="tipo === 'fim'" class="td__resumo">
        <p class="td__resumo-titulo">
          {{ $t("pythonBlocks.transition.summaryTitle", { count: servicos }) }}
        </p>
        <ul class="td__lista">
          <li v-for="(a, i) in aprendizados" :key="i">{{ a }}</li>
        </ul>
        <p v-if="ultimaFala && ultimoDia && dia.continua" class="td__continua">
          {{ dia.continua }}
        </p>
      </div>

      <div class="td__acoes">
        <button class="td__btn" autofocus @click="proximo">
          {{ rotuloPrimario }}
        </button>
        <button
          v-if="tipo === 'fim' && ultimaFala && temExtra"
          class="td__btn td__btn--sec"
          @click="emit('secundaria')"
        >
          {{ $t("pythonBlocks.transition.extraChallengeBtn") }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.td {
  position: fixed;
  inset: 0;
  z-index: 57;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #050a18;
}

.td__ceu {
  position: absolute;
  inset: 0;
  transition: opacity 2.2s ease;
}
.td__ceu--dia {
  background: linear-gradient(180deg, #3a86c8 0%, #a8d8f0 100%);
}
.td__ceu--entardecer {
  background: linear-gradient(180deg, #2a1f4d 0%, #c2455a 60%, #ff9f43 100%);
}
.td__ceu--noite {
  background: linear-gradient(180deg, #050a18 0%, #14264a 100%);
}

.td__estrelas {
  position: absolute;
  inset: 0;
  transition: opacity 1.8s ease;
}
.td__estrela {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #fff;
}

.td__astro {
  position: absolute;
  left: calc(50% - 45px);
  top: 0;
  border-radius: 50%;
  transition:
    transform 2.4s ease,
    opacity 1.8s ease;
}
.td__sol {
  width: 90px;
  height: 90px;
  background: radial-gradient(circle, #fff3b0 0%, #ffd166 60%, #ffb347 100%);
  box-shadow: 0 0 80px 24px rgba(255, 209, 102, 0.45);
}
.td__lua {
  left: calc(50% + 120px);
  width: 64px;
  height: 64px;
  background: #e8eef7;
  box-shadow:
    inset -14px -6px 0 #c3cee0,
    0 0 40px 8px rgba(200, 220, 255, 0.25);
}

.td__cidade {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}
.td__predio {
  position: relative;
  background: #0a1220;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
}
.td__luz {
  position: absolute;
  inset: 8px 6px;
  background-image: radial-gradient(circle, #ffd166 1.6px, transparent 2.4px);
  background-size: 12px 15px;
  transition: opacity 1.8s ease;
}

.td__conteudo {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: min(580px, 92vw);
  max-height: 88vh;
  margin-bottom: 40px;
  padding: 24px 26px;
  overflow-y: auto;
  text-align: center;
  background: rgba(8, 12, 20, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  backdrop-filter: blur(8px);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
}
.td__kicker {
  margin: 0;
  color: var(--pb-destaque);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.td__titulo {
  margin: 0;
  font-size: clamp(1.8rem, 5vw, 2.6rem);
  letter-spacing: -0.02em;
}
.td__subtitulo {
  margin: 0;
  color: var(--pb-texto-suave);
}
.td__relogio {
  margin: 0;
  font-family: var(--pb-fonte-codigo);
  font-size: 2.8rem;
  font-weight: 700;
  color: #ffd166;
}

.td__fala {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  text-align: left;
  background: #14202e;
  border-left: 4px solid var(--pb-destaque);
  border-radius: 8px;
}
.td__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--pb-destaque);
  color: #06212b;
  font-weight: 800;
}
.td__falante {
  color: var(--pb-destaque);
  font-size: 0.85rem;
}
.td__texto {
  margin: 2px 0 0;
  min-height: 3em;
  line-height: 1.5;
}

.td__pergunta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.td__pergunta-texto {
  color: var(--pb-texto-suave);
  font-size: 0.9rem;
}
.td__chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.td__chip {
  padding: 8px 18px;
  border: 1px solid #3a4b5e;
  border-radius: 999px;
  background: transparent;
  color: var(--pb-texto);
  font-weight: 700;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    opacity 0.15s ease;
}
.td__chip:hover:not(:disabled) {
  border-color: var(--pb-destaque);
}
.td__chip--ativo {
  background: var(--pb-destaque);
  border-color: var(--pb-destaque);
  color: #06212b;
}
.td__chip:disabled {
  opacity: 0.35;
  cursor: default;
}

.td__resumo {
  width: 100%;
  text-align: left;
}
.td__resumo-titulo {
  margin: 0 0 6px;
  color: var(--pb-ok);
  font-weight: 700;
}
.td__lista {
  margin: 0;
  padding-left: 18px;
  color: var(--pb-texto-suave);
  font-size: 0.85rem;
  line-height: 1.45;
}
.td__lista li {
  margin-bottom: 4px;
}
.td__continua {
  margin: 10px 0 0;
  color: #ffd166;
  font-weight: 700;
  text-align: center;
}

.td__acoes {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 4px;
}
.td__btn {
  padding: 12px 28px;
  border: 0;
  border-radius: 10px;
  background: var(--pb-ok);
  color: #06210f;
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    filter 0.15s ease;
}
.td__btn:hover {
  transform: translateY(-2px);
  filter: brightness(1.08);
}
.td__btn--sec {
  background: transparent;
  border: 1px solid #ff6b6b;
  color: #ff8a8a;
}

@media (prefers-reduced-motion: reduce) {
  .td__ceu,
  .td__estrelas,
  .td__astro,
  .td__luz {
    transition: none;
  }
}
</style>
