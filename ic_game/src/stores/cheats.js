import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { getCheatByCode, getCheatById } from "../game/logic/cheatRegistry";

const STORAGE_KEY = "ic_game:cheats-state:v1";
const SAVE_VERSION = 1;

/**
 * Isolated Cheat Codes Store.
 *
 * Keeps non-destructive overrides (unlocking levels, enabling debug tools in
 * production) completely separate from `progression` and `story` stores so
 * player XP and real stage completions are never falsified.
 */
export const useCheatsStore = defineStore("cheats", () => {
  const activeCheatIds = ref([]);

  const unlockAllLevels = computed(() =>
    activeCheatIds.value.includes("unlock_levels"),
  );
  const showDebugPanel = computed(() =>
    activeCheatIds.value.includes("dev_mode"),
  );
  const showHiddenGames = computed(() => showDebugPanel.value);
  const alwaysRight = computed(() =>
    activeCheatIds.value.includes("always_right"),
  );
  const hasActiveGameplayCheat = computed(
    () => unlockAllLevels.value || alwaysRight.value,
  );

  const activeCheats = computed(() =>
    activeCheatIds.value.map((id) => getCheatById(id)).filter(Boolean),
  );

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: SAVE_VERSION,
          activeCheatIds: activeCheatIds.value,
        }),
      );
    } catch (error) {
      console.warn("[cheatsStore] Could not save cheat state.", error);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data?.version !== SAVE_VERSION) return false;

      const list = Array.isArray(data.activeCheatIds)
        ? data.activeCheatIds.filter((id) => Boolean(getCheatById(id)))
        : [];
      activeCheatIds.value = [...new Set(list)];
      return true;
    } catch (error) {
      console.warn("[cheatsStore] Invalid cheat state, ignoring.", error);
      return false;
    }
  }

  /**
   * Applies or toggles a cheat code entered by the player/QA.
   * @param {string} rawInput
   * @returns {{ ok: boolean, cheat: any, active: boolean, messageKey: string }}
   */
  function applyCode(rawInput) {
    const cheat = getCheatByCode(rawInput);
    if (!cheat) {
      return {
        ok: false,
        cheat: null,
        active: false,
        messageKey: "hub.cheats.invalid_code",
      };
    }

    const isAlreadyActive = activeCheatIds.value.includes(cheat.id);
    let nextActive = true;

    if (isAlreadyActive && cheat.toggleable) {
      activeCheatIds.value = activeCheatIds.value.filter(
        (id) => id !== cheat.id,
      );
      nextActive = false;
    } else if (!isAlreadyActive) {
      activeCheatIds.value = [...activeCheatIds.value, cheat.id];
      nextActive = true;
    }

    save();
    return {
      ok: true,
      cheat,
      active: nextActive,
      messageKey: nextActive
        ? cheat.feedbackOnKey
        : cheat.feedbackOffKey || cheat.feedbackOnKey,
    };
  }

  function disableCheat(cheatId) {
    if (!activeCheatIds.value.includes(cheatId)) return;
    activeCheatIds.value = activeCheatIds.value.filter((id) => id !== cheatId);
    save();
  }

  function clearAll() {
    activeCheatIds.value = [];
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("[cheatsStore] Could not clear cheat state.", error);
    }
  }

  load();

  return {
    activeCheatIds,
    unlockAllLevels,
    showDebugPanel,
    showHiddenGames,
    alwaysRight,
    hasActiveGameplayCheat,
    activeCheats,
    applyCode,
    disableCheat,
    clearAll,
    save,
    load,
  };
});
