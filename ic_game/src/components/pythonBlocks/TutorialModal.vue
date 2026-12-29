<script setup>
import { computed, onMounted, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";

defineProps({
  toque: { type: Boolean, default: false },
});
const emit = defineEmits(["fechar"]);

const { tm } = useI18n();
const steps = computed(() => tm("pythonBlocks.tutorial.steps") || []);

const aoTecla = (e) => {
  if ((e.key === "Enter" || e.key === "Escape") && !e.repeat) {
    e.preventDefault();
    emit("fechar");
  }
};

onMounted(() => window.addEventListener("keydown", aoTecla));
onBeforeUnmount(() => window.removeEventListener("keydown", aoTecla));
</script>

<template>
  <div
    class="tut"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('pythonBlocks.tutorial.ariaLabel')"
  >
    <section class="tut__janela">
      <h2 class="tut__titulo">{{ $t("pythonBlocks.tutorial.title") }}</h2>

      <ol class="tut__lista">
        <li
          v-for="(passo, i) in steps"
          :key="i"
          class="tut__passo"
          :style="{ animationDelay: `${i * 45}ms` }"
        >
          <span class="tut__numero">{{ i + 1 }}</span>
          <div>
            <strong>{{ passo.title }}</strong>
            <p>{{ passo.text }}</p>
          </div>
        </li>
      </ol>

      <p v-if="toque" class="tut__dica">
        {{ $t("pythonBlocks.tutorial.touchTip") }}
      </p>

      <button class="tut__btn" autofocus @click="emit('fechar')">
        {{ $t("pythonBlocks.tutorial.confirmBtn") }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.tut {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(5, 8, 12, 0.9);
  backdrop-filter: blur(4px);
}
.tut__janela {
  display: flex;
  flex-direction: column;
  width: min(640px, 100%);
  max-height: 92vh;
  padding: 20px 24px;
  background: var(--os-window-body-bg, #ffffff);
  color: var(--os-text-primary, #0f172a);
  border: 2px solid var(--os-window-border, #cbd5e1);
  border-radius: 14px;
  overflow-y: auto;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  animation: pb-tut-in 0.28s ease-out;
}
.tut__titulo {
  margin: 0 0 12px;
  font-size: 1.3rem;
}
.tut__lista {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tut__passo {
  display: flex;
  gap: 12px;
  animation: pb-tut-step 0.3s ease-out both;
}
.tut__passo p {
  margin: 2px 0 0;
  color: var(--os-text-secondary, #475569);
  font-size: 0.92rem;
  line-height: 1.45;
}
.tut__numero {
  flex: none;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--os-card-border-accent, #0284c7);
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 800;
}
.tut__dica {
  margin: 14px 0 0;
  padding: 8px 12px;
  background: rgba(245, 158, 11, 0.14);
  border-radius: 6px;
  color: #92400e;
  font-size: 0.88rem;
}
:global([data-ui-theme="tech-no-logic"]) .tut__dica {
  background: #2a2412;
  color: #f3e3b3;
}
.tut__btn {
  align-self: center;
  margin-top: 16px;
  padding: 10px 28px;
  border: 0;
  border-radius: 8px;
  background: var(--os-card-border-accent, #0284c7);
  color: #ffffff;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
}

@keyframes pb-tut-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes pb-tut-step {
  from {
    opacity: 0;
    transform: translateX(-12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tut__janela,
  .tut__passo {
    animation: none;
  }
}
</style>
