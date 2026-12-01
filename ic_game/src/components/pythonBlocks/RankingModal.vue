<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";
import { pythonBlocksRecords } from "../../services/pythonBlocksStorage";
import { formatDuration } from "../../game/logic/pythonBlocksRules";

defineProps({
  desafios: { type: Array, default: () => [] },
});
const emit = defineEmits(["fechar", "limpar"]);

const { locale } = useI18n();
const dados = ref({});

const carregar = async () => {
  dados.value = await pythonBlocksRecords.listarTodos();
};

const formatarData = (marca) =>
  new Date(marca).toLocaleDateString(locale.value);

const aoTecla = (e) => {
  if (e.key === "Escape") emit("fechar");
};

onMounted(() => {
  window.addEventListener("keydown", aoTecla);
  carregar();
});
onBeforeUnmount(() => window.removeEventListener("keydown", aoTecla));
</script>

<template>
  <div
    class="rank"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('pythonBlocks.ranking.ariaLabel')"
  >
    <section class="rank__janela">
      <header class="rank__topo">
        <h2 class="rank__titulo">{{ $t("pythonBlocks.ranking.title") }}</h2>
        <button
          class="rank__fechar"
          :aria-label="$t('pythonBlocks.ranking.closeAria')"
          @click="emit('fechar')"
        >
          ×
        </button>
      </header>

      <p class="rank__aviso">{{ $t("pythonBlocks.ranking.notice") }}</p>

      <div class="rank__corpo">
        <article
          v-for="(desafio, idx) in desafios"
          :key="desafio.id"
          class="rank__desafio"
          :style="{ animationDelay: `${idx * 70}ms` }"
        >
          <h3 class="rank__nome">
            {{ desafio.titulo }}
            <span class="rank__limite">
              {{
                $t("pythonBlocks.ranking.limit", {
                  limit: formatDuration(desafio.limite * 1000),
                })
              }}
            </span>
          </h3>

          <table v-if="(dados[desafio.id] || []).length" class="rank__tabela">
            <thead>
              <tr>
                <th>{{ $t("pythonBlocks.ranking.colRank") }}</th>
                <th>{{ $t("pythonBlocks.ranking.colTime") }}</th>
                <th>{{ $t("pythonBlocks.ranking.colStatus") }}</th>
                <th>{{ $t("pythonBlocks.ranking.colDate") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, i) in dados[desafio.id]"
                :key="i"
                :class="{ rank__melhor: i === 0 }"
              >
                <td>{{ i + 1 }}</td>
                <td>{{ formatDuration(r.tempoMs) }}</td>
                <td :class="r.noPrazo ? 'rank__ok' : 'rank__atraso'">
                  {{
                    r.noPrazo
                      ? $t("pythonBlocks.ranking.statusOnTime")
                      : $t("pythonBlocks.ranking.statusLate")
                  }}
                </td>
                <td>{{ formatarData(r.data) }}</td>
              </tr>
            </tbody>
          </table>
          <p v-else class="rank__vazio">
            {{ $t("pythonBlocks.ranking.empty") }}
          </p>
        </article>
      </div>

      <footer class="rank__rodape">
        <button class="rank__limpar" @click="emit('limpar')">
          {{ $t("pythonBlocks.ranking.clearBtn") }}
        </button>
        <button class="rank__ok-btn" autofocus @click="emit('fechar')">
          {{ $t("pythonBlocks.ranking.closeBtn") }}
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.rank {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(5, 8, 12, 0.88);
  backdrop-filter: blur(4px);
}
.rank__janela {
  display: flex;
  flex-direction: column;
  width: min(640px, 100%);
  max-height: 92vh;
  background: var(--pb-painel);
  border: 1px solid #5a2a2f;
  border-radius: 14px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}
.rank__topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 0;
}
.rank__titulo {
  margin: 0;
  font-size: 1.2rem;
}
.rank__fechar {
  border: 0;
  background: transparent;
  color: var(--pb-texto-suave);
  font-size: 1.6rem;
  line-height: 1;
  cursor: pointer;
}
.rank__aviso {
  margin: 6px 20px 0;
  color: var(--pb-texto-suave);
  font-size: 0.85rem;
}
.rank__corpo {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 20px;
  overflow-y: auto;
}

.rank__desafio {
  padding: 12px 14px;
  background: #14202e;
  border-radius: 10px;
  animation: pb-rank-item 0.32s ease-out both;
}
.rank__nome {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 1rem;
}
.rank__limite {
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--pb-texto-suave);
}

.rank__tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.rank__tabela th {
  padding: 4px 8px;
  text-align: left;
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--pb-texto-suave);
}
.rank__tabela td {
  padding: 5px 8px;
  border-top: 1px solid #1f2a37;
}
.rank__melhor td {
  color: #ffd166;
  font-weight: 700;
}
.rank__ok {
  color: var(--pb-ok);
}
.rank__atraso {
  color: var(--pb-erro);
}
.rank__vazio {
  margin: 0;
  color: var(--pb-texto-suave);
  font-size: 0.9rem;
}

.rank__rodape {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 0 20px 16px;
}
.rank__limpar {
  padding: 8px 14px;
  border: 1px solid #5a2a2f;
  border-radius: 8px;
  background: transparent;
  color: #ff8a8a;
  cursor: pointer;
}
.rank__ok-btn {
  padding: 8px 22px;
  border: 0;
  border-radius: 8px;
  background: var(--pb-ok);
  color: #06210f;
  font-weight: 700;
  cursor: pointer;
}

@keyframes pb-rank-item {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rank__desafio {
    animation: none;
  }
}
</style>
