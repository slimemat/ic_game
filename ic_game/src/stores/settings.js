import { defineStore } from "pinia";
import { ref } from "vue";
import { DEFAULT_UI_THEME_ID, isValidUiThemeId } from "../game/data/uiThemes";
import AudioManager from "../game/managers/AudioManager";
import { pythonBlocksConfig } from "../services/pythonBlocksStorage";

const STORAGE_KEY = "ic_game_settings";

function detectSystemReducedMotion() {
  try {
    return Boolean(
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  } catch {
    return false;
  }
}

/**
 * Store de preferências persistentes do usuário (aparência, áudio, acessibilidade).
 * Separada da store da história para sobreviver a resets de progresso.
 */
export const useSettingsStore = defineStore("settings", () => {
  const colorSymbolsEnabled = ref(false);
  const uiThemeId = ref(DEFAULT_UI_THEME_ID);
  const soundEnabled = ref(true);
  const reducedMotion = ref(detectSystemReducedMotion());

  function applySideEffects() {
    AudioManager.setMuted(!soundEnabled.value);
    pythonBlocksConfig.som = soundEnabled.value;
    pythonBlocksConfig.reduzirMovimento = reducedMotion.value;
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.uiTheme = uiThemeId.value;
      document.documentElement.dataset.reducedMotion = String(
        reducedMotion.value,
      );
    }
  }

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          colorSymbolsEnabled: colorSymbolsEnabled.value,
          uiThemeId: uiThemeId.value,
          soundEnabled: soundEnabled.value,
          reducedMotion: reducedMotion.value,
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
      soundEnabled.value =
        typeof data?.soundEnabled === "boolean" ? data.soundEnabled : true;
      reducedMotion.value =
        typeof data?.reducedMotion === "boolean"
          ? data.reducedMotion
          : detectSystemReducedMotion();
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
    applySideEffects();
    save();
    return true;
  }

  function setSoundEnabled(enabled) {
    soundEnabled.value = Boolean(enabled);
    applySideEffects();
    save();
  }

  function toggleSound() {
    setSoundEnabled(!soundEnabled.value);
  }

  function setReducedMotion(enabled) {
    reducedMotion.value = Boolean(enabled);
    applySideEffects();
    save();
  }

  function toggleReducedMotion() {
    setReducedMotion(!reducedMotion.value);
  }

  load();
  applySideEffects();

  return {
    colorSymbolsEnabled,
    uiThemeId,
    soundEnabled,
    reducedMotion,
    setColorSymbolsEnabled,
    toggleColorSymbols,
    setUiTheme,
    setSoundEnabled,
    toggleSound,
    setReducedMotion,
    toggleReducedMotion,
    save,
    load,
  };
});
