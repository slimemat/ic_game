import { defineStore } from "pinia";
import { ref } from "vue";

const STORAGE_KEY = "ic_game_settings";

/**
 * Store de preferências persistentes do usuário (acessibilidade e opções).
 * Separada da store da história para sobreviver a resets de progresso.
 */
export const useSettingsStore = defineStore("settings", () => {
  const colorSymbolsEnabled = ref(false);

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          colorSymbolsEnabled: colorSymbolsEnabled.value,
        }),
      );
    } catch (error) {
      console.warn("[settingsStore] Could not save settings.", error);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      colorSymbolsEnabled.value = Boolean(data.colorSymbolsEnabled);
      return true;
    } catch (error) {
      console.warn("[settingsStore] Could not load settings.", error);
      return false;
    }
  }

  function setColorSymbolsEnabled(enabled) {
    colorSymbolsEnabled.value = Boolean(enabled);
    save();
  }

  function toggleColorSymbols() {
    setColorSymbolsEnabled(!colorSymbolsEnabled.value);
  }

  load();

  return {
    colorSymbolsEnabled,
    setColorSymbolsEnabled,
    toggleColorSymbols,
    save,
    load,
  };
});
