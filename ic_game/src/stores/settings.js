import { defineStore } from "pinia";
import { ref } from "vue";
import { DEFAULT_UI_THEME_ID, isValidUiThemeId } from "../game/data/uiThemes";

const STORAGE_KEY = "ic_game_settings";

/**
 * Store de preferências persistentes do usuário (aparência, acessibilidade e opções).
 * Separada da store da história para sobreviver a resets de progresso.
 */
export const useSettingsStore = defineStore("settings", () => {
  const colorSymbolsEnabled = ref(false);
  const uiThemeId = ref(DEFAULT_UI_THEME_ID);

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          colorSymbolsEnabled: colorSymbolsEnabled.value,
          uiThemeId: uiThemeId.value,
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
      colorSymbolsEnabled.value = Boolean(data?.colorSymbolsEnabled);
      uiThemeId.value = isValidUiThemeId(data?.uiThemeId)
        ? data.uiThemeId
        : DEFAULT_UI_THEME_ID;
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

  function setUiTheme(themeId) {
    if (!isValidUiThemeId(themeId)) return false;
    uiThemeId.value = themeId;
    save();
    return true;
  }

  load();

  return {
    colorSymbolsEnabled,
    uiThemeId,
    setColorSymbolsEnabled,
    toggleColorSymbols,
    setUiTheme,
    save,
    load,
  };
});
