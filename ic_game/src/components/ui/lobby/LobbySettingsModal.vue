<script setup>
import SettingsModal from "../SettingsModal.vue";

defineEmits(["close"]);
</script>

<template>
  <SettingsModal
    surface="lobby"
    :show-theme-selector="true"
    @close="$emit('close')"
  />
</template>
