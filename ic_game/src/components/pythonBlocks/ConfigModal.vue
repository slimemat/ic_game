<script setup>
import { pythonBlocksConfig } from "../../services/pythonBlocksStorage";
import SettingsModal from "../ui/SettingsModal.vue";

const emit = defineEmits(["fechar", "tutorial", "apagar"]);
</script>

<template>
  <SettingsModal
    surface="os"
    :game-section-title="$t('pythonBlocks.config.title')"
    @close="emit('fechar')"
  >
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
          @click="pythonBlocksConfig.modoLivre = !pythonBlocksConfig.modoLivre"
        >
          <span class="aero-switch-thumb" />
        </button>
      </div>
    </template>

    <template #game-actions>
      <button
        type="button"
        class="btn-tactile btn-tactile--secondary btn-tactile--sm"
        @click="emit('tutorial')"
      >
        {{ $t("pythonBlocks.config.tutorialBtn") }}
      </button>
      <button
        type="button"
        class="btn-tactile btn-tactile--danger-soft btn-tactile--sm"
        @click="emit('apagar')"
      >
        {{ $t("pythonBlocks.config.resetBtn") }}
      </button>
    </template>
  </SettingsModal>
</template>
