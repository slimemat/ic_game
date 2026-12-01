<script setup>
import { computed, watch } from "vue";
import { useI18n } from "vue-i18n";
import { formatRemaining } from "../../game/logic/pythonBlocksRules";
import { isReducedMotion } from "../../utils/pythonBlocksMotion";
import { pythonBlocksAudio } from "../../services/pythonBlocksAudio";

const props = defineProps({
  restanteMs: { type: Number, default: 0 },
  pausado: { type: Boolean, default: false },
  rodando: { type: Boolean, default: false },
});
defineEmits(["alternar"]);

const { t } = useI18n();

const estourou = computed(() => props.restanteMs < 0);
const alerta = computed(
  () =>
    props.rodando &&
    !props.pausado &&
    props.restanteMs > 0 &&
    props.restanteMs <= 15000 &&
    !isReducedMotion(),
);
const texto = computed(() => formatRemaining(props.restanteMs));
const rotulo = computed(() => {
  if (estourou.value) return t("pythonBlocks.timer.expired");
  if (props.pausado) return t("pythonBlocks.timer.paused");
  return t("pythonBlocks.timer.remaining");
});

watch(estourou, (valor) => {
  if (!valor || !props.rodando) return;
  pythonBlocksAudio.play("erro");
});

watch(
  () => Math.ceil(props.restanteMs / 1000),
  (segundos) => {
    if (props.rodando && !props.pausado && segundos > 0 && segundos <= 10) {
      pythonBlocksAudio.play("alerta");
    }
  },
);
</script>

<template>
  <div
    class="cron"
    :class="{
      'cron--estourou': estourou,
      'cron--pausado': pausado,
      'cron--alerta': alerta,
      'cron--shake': estourou && rodando,
    }"
    role="timer"
  >
    <span class="cron__rotulo">{{ rotulo }}</span>
    <span class="cron__tempo">{{ texto }}</span>
    <button class="cron__btn" :disabled="!rodando" @click="$emit('alternar')">
      {{
        pausado
          ? $t("pythonBlocks.timer.resume")
          : $t("pythonBlocks.timer.pause")
      }}
    </button>
  </div>
</template>

<style scoped>
.cron {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 6px 12px;
  background: #1c1416;
  border: 1px solid #5a2a2f;
  border-radius: 10px;
  transition:
    background 0.3s ease,
    border-color 0.3s ease;
}
.cron__rotulo {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--pb-texto-suave);
}
.cron__tempo {
  min-width: 4ch;
  font-family: var(--pb-fonte-codigo);
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--pb-texto);
}
.cron__btn {
  padding: 4px 12px;
  border: 1px solid #5a2a2f;
  border-radius: 6px;
  background: transparent;
  color: var(--pb-texto);
  font-weight: 700;
  cursor: pointer;
}
.cron__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.cron--pausado .cron__tempo {
  color: var(--pb-texto-suave);
}
.cron--alerta {
  animation: pb-pulso 1s ease-in-out infinite;
}
.cron--alerta .cron__tempo {
  color: #ffd166;
}
.cron--estourou {
  background: #3a1216;
  border-color: var(--pb-erro);
}
.cron--shake {
  animation: pb-shake 0.4s ease;
}
.cron--estourou .cron__rotulo,
.cron--estourou .cron__tempo {
  color: var(--pb-erro);
}

@keyframes pb-pulso {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(255, 209, 102, 0);
  }
  50% {
    box-shadow: 0 0 0 5px rgba(255, 209, 102, 0.22);
  }
}

@keyframes pb-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-8px);
  }
  40% {
    transform: translateX(8px);
  }
  60% {
    transform: translateX(-5px);
  }
  80% {
    transform: translateX(5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cron--alerta,
  .cron--shake {
    animation: none;
  }
}
</style>
