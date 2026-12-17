<script setup>
import { computed, onMounted, onBeforeUnmount } from "vue";
import { formatDuration } from "../../game/logic/pythonBlocksRules";

const props = defineProps({
  empresa: { type: String, default: "" },
  gerente: { type: String, default: "" },
  cliente: { type: Object, default: () => ({}) },
  email: { type: Object, default: () => ({}) },
  contador: { type: String, default: "" },
  hard: { type: Boolean, default: false },
  tempoLimite: { type: Number, default: 0 },
  toque: { type: Boolean, default: false },
  ativo: { type: Boolean, default: true },
});
const emit = defineEmits(["comecar"]);

const iniciais = computed(() =>
  (props.cliente.contato || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase(),
);
const limiteTexto = computed(() => formatDuration(props.tempoLimite * 1000));

let enviado = false;
const comecar = () => {
  if (enviado) return;
  enviado = true;
  emit("comecar");
};
const aoTecla = (e) => {
  if (!props.ativo || e.key !== "Enter" || e.repeat) return;
  e.preventDefault();
  comecar();
};

onMounted(() => {
  window.addEventListener("keydown", aoTecla);
});

onBeforeUnmount(() => window.removeEventListener("keydown", aoTecla));
</script>

<template>
  <div
    class="mail"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('pythonBlocks.email.ariaLabel')"
  >
    <article class="os-window-chrome mail__janela">
      <header class="os-window-bar mail__barra">
        <div class="os-window-dots" aria-hidden="true">
          <span class="os-dot os-dot--red" />
          <span class="os-dot os-dot--yellow" />
          <span class="os-dot os-dot--green" />
        </div>
        <span class="os-window-bar-title mail__app">
          {{ $t("pythonBlocks.email.inbox", { company: empresa }) }}
        </span>
        <span class="mail__contador">{{ contador }}</span>
      </header>

      <div class="mail__corpo">
        <aside v-if="hard" class="mail__hard">
          <span class="mail__hard-titulo">
            {{ $t("pythonBlocks.email.hardTitle") }}
          </span>
          {{ $t("pythonBlocks.email.hardText", { limit: limiteTexto }) }}
        </aside>

        <aside v-if="email.notaGerente" class="mail__nota">
          <span class="mail__nota-titulo">
            {{
              $t("pythonBlocks.email.managerNoteTitle", { manager: gerente })
            }}
          </span>
          {{ email.notaGerente }}
        </aside>

        <h2 class="mail__assunto">{{ email.assunto }}</h2>

        <div class="mail__remetente">
          <div
            class="mail__avatar"
            :style="{ background: cliente.cor }"
            aria-hidden="true"
          >
            {{ iniciais }}
          </div>
          <div class="mail__meta">
            <div class="mail__meta-linha">
              <strong>{{ cliente.contato }}</strong>
              <span class="mail__empresa">
                · {{ cliente.empresa }} ({{ cliente.setor }})
              </span>
            </div>
            <div class="mail__para">
              {{ $t("pythonBlocks.email.toLabel") }}
              <template v-if="!email.interno">
                {{ $t("pythonBlocks.email.ccLabel", { manager: gerente }) }}
              </template>
            </div>
          </div>
          <time class="mail__hora">{{ email.hora }}</time>
        </div>

        <div class="mail__texto">
          <p v-for="(p, i) in email.paragrafos" :key="i">{{ p }}</p>

          <div v-if="email.obtido !== undefined" class="mail__saidas">
            <div class="mail__saida mail__saida--erro">
              <span class="mail__saida-rotulo">
                {{ $t("pythonBlocks.email.outputActual") }}
              </span>
              <code>
                {{ email.obtido || $t("pythonBlocks.email.outputEmpty") }}
              </code>
            </div>
            <div class="mail__saida mail__saida--ok">
              <span class="mail__saida-rotulo">
                {{ $t("pythonBlocks.email.outputExpected") }}
              </span>
              <code>{{ email.esperado }}</code>
            </div>
          </div>

          <div class="mail__pedidos">
            <strong>{{ $t("pythonBlocks.email.todoTitle") }}</strong>
            <ol>
              <li v-for="(item, i) in email.pedidos" :key="i">{{ item }}</li>
            </ol>
          </div>

          <p class="mail__assinatura">{{ email.assinatura }}</p>
        </div>
      </div>

      <footer class="mail__rodape">
        <button
          type="button"
          class="btn-tactile btn-tactile--primary btn-tactile--lg mail__btn"
          autofocus
          @click="comecar"
        >
          {{
            hard
              ? $t("pythonBlocks.email.acceptHard")
              : $t("pythonBlocks.email.acceptNormal")
          }}
        </button>
        <span v-if="!toque" class="mail__atalho">
          {{ $t("pythonBlocks.email.enterShortcut") }}
        </span>
      </footer>
    </article>
  </div>
</template>

<style scoped>
.mail {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) 12px
    max(12px, env(safe-area-inset-bottom));
  background: var(--overlay-scrim, rgba(15, 23, 42, 0.72));
  backdrop-filter: blur(8px);
}

.mail__janela {
  display: flex;
  flex-direction: column;
  width: min(680px, 100%);
  max-height: 92dvh;
  background: var(--os-window-body-bg, #ffffff);
  color: var(--os-text-primary, #0f172a);
  overflow: hidden;
  animation: pb-mail-in 0.25s ease-out;
}

.mail__barra {
  justify-content: space-between;
}

.mail__app {
  flex: 1;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mail__contador {
  flex-shrink: 0;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--os-surface-subtle, rgba(14, 165, 233, 0.14));
  border: 1px solid var(--os-surface-subtle-border, rgba(14, 165, 233, 0.3));
  color: var(--os-card-border-accent, #0284c7);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 800;
}

.mail__corpo {
  padding: 18px 20px 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.mail__hard {
  margin-bottom: 12px;
  padding: 10px 13px;
  background: rgba(239, 68, 68, 0.1);
  border-left: 4px solid #ef4444;
  border-radius: 8px;
  font-size: 0.88rem;
  line-height: 1.45;
  color: #b91c1c;
}

:global([data-ui-theme="tech-no-logic"]) .mail__hard {
  background: rgba(245, 17, 97, 0.14);
  border-left-color: #f51161;
  color: #ffd0d0;
}

.mail__hard-titulo {
  display: block;
  margin-bottom: 2px;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #dc2626;
}

:global([data-ui-theme="tech-no-logic"]) .mail__hard-titulo {
  color: #ff6b8b;
}

.mail__nota {
  margin-bottom: 14px;
  padding: 10px 13px;
  background: rgba(245, 158, 11, 0.12);
  border-left: 4px solid #d97706;
  border-radius: 8px;
  font-size: 0.88rem;
  line-height: 1.45;
  color: #78350f;
}

:global([data-ui-theme="tech-no-logic"]) .mail__nota {
  background: rgba(255, 209, 102, 0.12);
  border-left-color: #ffd166;
  color: #f3e3b3;
}

.mail__nota-titulo {
  display: block;
  margin-bottom: 2px;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #b45309;
}

:global([data-ui-theme="tech-no-logic"]) .mail__nota-titulo {
  color: #ffd166;
}

.mail__assunto {
  margin: 0 0 12px;
  font-size: clamp(1.08rem, 3.2vw, 1.28rem);
  line-height: 1.28;
  font-weight: 800;
  color: var(--os-text-primary, #0f172a);
}

.mail__remetente {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--os-divider, rgba(148, 163, 184, 0.28));
}

.mail__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  color: #0b0f14;
  font-weight: 800;
  font-size: 0.86rem;
}

.mail__meta {
  flex: 1 1 190px;
  min-width: 0;
  font-size: 0.9rem;
}

.mail__meta-linha {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: baseline;
}

.mail__empresa {
  color: var(--os-text-secondary, #475569);
  font-size: 0.84rem;
}

.mail__para {
  margin-top: 2px;
  font-size: 0.78rem;
  color: var(--os-text-muted, #64748b);
}

.mail__hora {
  flex: none;
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--os-text-muted, #64748b);
}

.mail__texto {
  line-height: 1.54;
  font-size: 0.94rem;
  color: var(--os-text-primary, #1e293b);
}

.mail__texto p {
  margin: 0 0 11px;
}

.mail__pedidos {
  margin: 14px 0;
  padding: 11px 14px;
  background: var(--os-surface-subtle, #f1f5f9);
  border-left: 4px solid var(--os-card-border-accent, #0284c7);
  border-radius: 8px;
}

.mail__pedidos ol {
  margin: 8px 0 0;
  padding-left: 20px;
}

.mail__pedidos li {
  margin: 4px 0;
}

.mail__pedidos li::marker {
  color: var(--os-card-border-accent, #0284c7);
  font-weight: 700;
}

.mail__saidas {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 12px 0;
}

.mail__saida {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
}

.mail__saida--erro {
  border-color: #ef4444;
}

.mail__saida--ok {
  border-color: #22c55e;
}

.mail__saida-rotulo {
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #94a3b8;
}

.mail__saida code {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: var(--pb-fonte-codigo, var(--font-mono));
  font-size: 0.88rem;
}

.mail__saida--erro code {
  color: #fca5a5;
}

.mail__saida--ok code {
  color: #4ade80;
}

.mail__assinatura {
  margin-top: 8px;
  color: var(--os-text-muted, #64748b);
  font-style: italic;
}

.mail__rodape {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 12px 18px 16px;
  background: var(--os-stats-bg, #f8fafc);
  border-top: 1px solid var(--os-divider, rgba(148, 163, 184, 0.25));
}

.mail__atalho {
  font-size: 0.78rem;
  color: var(--os-text-muted, #64748b);
}

@media (max-width: 560px) {
  .mail__corpo {
    padding: 14px 14px 8px;
  }

  .mail__saidas {
    grid-template-columns: 1fr;
  }

  .mail__btn {
    width: 100%;
  }
}

@keyframes pb-mail-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mail__janela {
    animation: none;
  }
}
</style>
