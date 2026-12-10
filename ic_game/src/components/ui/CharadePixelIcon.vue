<script setup>
import { computed } from "vue";

const props = defineProps({
  name: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    default: 16,
  },
});

const COLOR_SWATCHES = {
  blue: { fill: "#2563eb", highlight: "#60a5fa", shadow: "#1e3a8a" },
  green: { fill: "#16a34a", highlight: "#4ade80", shadow: "#14532d" },
  amber: { fill: "#d97706", highlight: "#fbbf24", shadow: "#78350f" },
  red: { fill: "#dc2626", highlight: "#f87171", shadow: "#7f1d1d" },
  yellow: { fill: "#eab308", highlight: "#fef08a", shadow: "#854d0e" },
};

const swatch = computed(() => COLOR_SWATCHES[props.name] || null);
</script>

<template>
  <svg
    class="charade-pixel-icon"
    :width="size"
    :height="size"
    viewBox="0 0 16 16"
    fill="none"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <!-- Swatches de Cor (rackColor / badge) -->
    <template v-if="swatch">
      <rect x="2" y="2" width="12" height="12" :fill="swatch.shadow" />
      <rect x="3" y="3" width="10" height="10" :fill="swatch.fill" />
      <rect x="3" y="3" width="8" height="2" :fill="swatch.highlight" />
      <rect x="3" y="3" width="2" height="7" :fill="swatch.highlight" />
    </template>

    <!-- CATEGORIAS -->
    <!-- Analista / Pessoa -->
    <template v-else-if="name === 'analyst'">
      <rect x="6" y="2" width="4" height="1" fill="currentColor" />
      <rect x="5" y="3" width="6" height="4" fill="currentColor" />
      <rect x="6" y="7" width="4" height="1" fill="currentColor" />
      <rect x="4" y="9" width="8" height="1" fill="currentColor" />
      <rect x="3" y="10" width="10" height="4" fill="currentColor" />
    </template>

    <!-- Especialista / Pessoa com óculos/chapéu -->
    <template v-else-if="name === 'specialist'">
      <rect x="5" y="2" width="6" height="2" fill="currentColor" />
      <rect x="4" y="4" width="8" height="1" fill="currentColor" />
      <rect x="5" y="5" width="6" height="3" fill="currentColor" />
      <rect
        x="6"
        y="5"
        width="1"
        height="1"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect
        x="9"
        y="5"
        width="1"
        height="1"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect x="4" y="9" width="8" height="1" fill="currentColor" />
      <rect x="3" y="10" width="10" height="4" fill="currentColor" />
    </template>

    <!-- Bebida (Caneca) -->
    <template v-else-if="name === 'drink'">
      <rect
        x="5"
        y="2"
        width="1"
        height="2"
        fill="currentColor"
        opacity="0.7"
      />
      <rect
        x="8"
        y="1"
        width="1"
        height="3"
        fill="currentColor"
        opacity="0.7"
      />
      <rect x="3" y="5" width="8" height="9" fill="currentColor" />
      <rect x="11" y="6" width="2" height="1" fill="currentColor" />
      <rect x="12" y="7" width="1" height="4" fill="currentColor" />
      <rect x="11" y="11" width="2" height="1" fill="currentColor" />
      <rect
        x="4"
        y="6"
        width="6"
        height="2"
        fill="var(--os-window-bg, #f1f5f9)"
      />
    </template>

    <!-- Linguagem / Código (< />) -->
    <template v-else-if="name === 'language'">
      <rect x="4" y="4" width="2" height="2" fill="currentColor" />
      <rect x="2" y="6" width="2" height="2" fill="currentColor" />
      <rect x="1" y="7" width="2" height="2" fill="currentColor" />
      <rect x="2" y="8" width="2" height="2" fill="currentColor" />
      <rect x="4" y="10" width="2" height="2" fill="currentColor" />
      <rect
        x="7"
        y="9"
        width="1"
        height="3"
        fill="currentColor"
        opacity="0.8"
      />
      <rect
        x="8"
        y="4"
        width="1"
        height="5"
        fill="currentColor"
        opacity="0.8"
      />
      <rect x="10" y="4" width="2" height="2" fill="currentColor" />
      <rect x="12" y="6" width="2" height="2" fill="currentColor" />
      <rect x="13" y="7" width="2" height="2" fill="currentColor" />
      <rect x="12" y="8" width="2" height="2" fill="currentColor" />
      <rect x="10" y="10" width="2" height="2" fill="currentColor" />
    </template>

    <!-- Cor do Rack (Servidor) -->
    <template v-else-if="name === 'rackColor'">
      <rect x="3" y="2" width="10" height="12" fill="currentColor" />
      <rect
        x="4"
        y="3"
        width="8"
        height="3"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect
        x="4"
        y="7"
        width="8"
        height="3"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect
        x="4"
        y="11"
        width="8"
        height="2"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect x="5" y="4" width="2" height="1" fill="currentColor" />
      <rect x="5" y="8" width="2" height="1" fill="currentColor" />
      <rect x="10" y="4" width="1" height="1" fill="#22c55e" />
      <rect x="10" y="8" width="1" height="1" fill="#0ea5e9" />
    </template>

    <!-- Sistema Operacional (Monitor) -->
    <template v-else-if="name === 'os'">
      <rect x="2" y="2" width="12" height="9" fill="currentColor" />
      <rect
        x="3"
        y="3"
        width="10"
        height="7"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect x="4" y="4" width="4" height="1" fill="currentColor" />
      <rect x="4" y="6" width="6" height="1" fill="currentColor" />
      <rect x="6" y="11" width="4" height="2" fill="currentColor" />
      <rect x="4" y="13" width="8" height="1" fill="currentColor" />
    </template>

    <!-- Protocolo (Rede / Nós) -->
    <template v-else-if="name === 'protocol'">
      <rect x="6" y="2" width="4" height="3" fill="currentColor" />
      <rect x="7" y="5" width="2" height="3" fill="currentColor" />
      <rect x="3" y="8" width="10" height="1" fill="currentColor" />
      <rect x="3" y="9" width="2" height="2" fill="currentColor" />
      <rect x="11" y="9" width="2" height="2" fill="currentColor" />
      <rect x="2" y="11" width="4" height="3" fill="currentColor" />
      <rect x="10" y="11" width="4" height="3" fill="currentColor" />
    </template>

    <!-- Turno (Relógio) -->
    <template v-else-if="name === 'shift'">
      <rect x="5" y="2" width="6" height="1" fill="currentColor" />
      <rect x="3" y="3" width="2" height="2" fill="currentColor" />
      <rect x="11" y="3" width="2" height="2" fill="currentColor" />
      <rect x="2" y="5" width="1" height="6" fill="currentColor" />
      <rect x="13" y="5" width="1" height="6" fill="currentColor" />
      <rect x="3" y="11" width="2" height="2" fill="currentColor" />
      <rect x="11" y="11" width="2" height="2" fill="currentColor" />
      <rect x="5" y="13" width="6" height="1" fill="currentColor" />
      <rect x="7" y="5" width="2" height="4" fill="currentColor" />
      <rect x="8" y="8" width="3" height="2" fill="currentColor" />
    </template>

    <!-- Crachá -->
    <template v-else-if="name === 'badge'">
      <rect x="6" y="1" width="4" height="2" fill="currentColor" />
      <rect x="3" y="3" width="10" height="11" fill="currentColor" />
      <rect
        x="4"
        y="4"
        width="8"
        height="9"
        fill="var(--os-window-bg, #f1f5f9)"
      />
      <rect x="6" y="6" width="4" height="3" fill="currentColor" />
      <rect x="5" y="10" width="6" height="2" fill="currentColor" />
    </template>

    <!-- Ferramenta (Chave) -->
    <template v-else-if="name === 'tool'">
      <rect x="9" y="2" width="4" height="1" fill="currentColor" />
      <rect x="8" y="3" width="2" height="2" fill="currentColor" />
      <rect x="12" y="3" width="2" height="4" fill="currentColor" />
      <rect x="9" y="5" width="4" height="2" fill="currentColor" />
      <rect x="7" y="6" width="2" height="2" fill="currentColor" />
      <rect x="5" y="8" width="2" height="2" fill="currentColor" />
      <rect x="3" y="10" width="2" height="2" fill="currentColor" />
      <rect x="2" y="12" width="2" height="2" fill="currentColor" />
    </template>

    <!-- OPÇÕES SELETIVAS (Bebidas e Turnos) -->
    <!-- Café -->
    <template v-else-if="name === 'coffee'">
      <rect x="5" y="1" width="1" height="2" fill="#94a3b8" />
      <rect x="8" y="2" width="1" height="1" fill="#94a3b8" />
      <rect x="3" y="4" width="8" height="9" fill="#475569" />
      <rect x="4" y="5" width="6" height="2" fill="#78350f" />
      <rect x="11" y="6" width="2" height="4" fill="#475569" />
      <rect x="2" y="13" width="10" height="1" fill="#334155" />
    </template>

    <!-- Chá -->
    <template v-else-if="name === 'tea'">
      <rect x="3" y="5" width="8" height="8" fill="#16a34a" />
      <rect x="4" y="6" width="6" height="2" fill="#bbf7d0" />
      <rect x="8" y="4" width="1" height="4" fill="#15803d" />
      <rect x="7" y="8" width="2" height="2" fill="#fde047" />
      <rect x="11" y="7" width="2" height="4" fill="#16a34a" />
      <rect x="2" y="13" width="10" height="1" fill="#14532d" />
    </template>

    <!-- Água -->
    <template v-else-if="name === 'water'">
      <rect x="4" y="3" width="8" height="11" fill="#94a3b8" />
      <rect x="5" y="4" width="6" height="9" fill="#e0f2fe" />
      <rect x="5" y="7" width="6" height="6" fill="#0ea5e9" />
      <rect x="6" y="8" width="2" height="2" fill="#bae6fd" />
    </template>

    <!-- Suco -->
    <template v-else-if="name === 'juice'">
      <rect x="9" y="1" width="1" height="4" fill="#ef4444" />
      <rect x="10" y="1" width="2" height="1" fill="#ef4444" />
      <rect x="4" y="4" width="8" height="10" fill="#cbd5e1" />
      <rect x="5" y="6" width="6" height="7" fill="#f97316" />
      <rect x="6" y="7" width="2" height="3" fill="#fdba74" />
    </template>

    <!-- Manhã (Sol) -->
    <template v-else-if="name === 'morning'">
      <rect x="7" y="1" width="2" height="2" fill="#f59e0b" />
      <rect x="7" y="13" width="2" height="2" fill="#f59e0b" />
      <rect x="1" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="13" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="3" y="3" width="2" height="2" fill="#fbbf24" />
      <rect x="11" y="3" width="2" height="2" fill="#fbbf24" />
      <rect x="3" y="11" width="2" height="2" fill="#fbbf24" />
      <rect x="11" y="11" width="2" height="2" fill="#fbbf24" />
      <rect x="5" y="5" width="6" height="6" fill="#facc15" />
      <rect x="6" y="6" width="2" height="2" fill="#fef08a" />
    </template>

    <!-- Tarde (Sol + Nuvem) -->
    <template v-else-if="name === 'afternoon'">
      <rect x="9" y="2" width="4" height="4" fill="#f97316" />
      <rect x="10" y="3" width="2" height="2" fill="#fdba74" />
      <rect x="4" y="6" width="6" height="2" fill="#94a3b8" />
      <rect x="2" y="8" width="11" height="5" fill="#cbd5e1" />
      <rect x="3" y="9" width="9" height="3" fill="#f8fafc" />
    </template>

    <!-- Noite (Lua + Estrela) -->
    <template v-else-if="name === 'night'">
      <rect x="5" y="2" width="5" height="2" fill="#fde047" />
      <rect x="3" y="4" width="4" height="8" fill="#fde047" />
      <rect x="5" y="12" width="5" height="2" fill="#fde047" />
      <rect x="11" y="4" width="2" height="2" fill="#93c5fd" />
      <rect x="10" y="9" width="1" height="1" fill="#93c5fd" />
    </template>
  </svg>
</template>

<style scoped>
.charade-pixel-icon {
  display: inline-block;
  flex-shrink: 0;
  image-rendering: pixelated;
}
</style>
