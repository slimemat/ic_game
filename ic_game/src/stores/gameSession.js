import { defineStore } from "pinia";
import { ref } from "vue";

/**
 * Central game-session store.
 *
 * Owns all state that must be shared across Vue components:
 *   - Who is playing  (playerName)
 *   - Where they are  (currentLevel)
 *   - What mode is active (activeMode)
 *   - Active challenge difficulty & cheat-unlock flag
 *   - Cross-screen Hub tab routing (requestedHubTab)
 */
export const useGameSessionStore = defineStore("gameSession", () => {
  // ── State ───────────────────────────────────────────────────────────────

  /** Display name entered by the player. Empty until the player sets it. */
  const playerName = ref("");

  /**
   * Current level index (1-based).
   * Updated by individual mini-games when the player advances.
   */
  const currentLevel = ref(1);

  /**
   * Which high-level mode the player has selected from the Main Menu.
   *
   * Possible values:
   *   'menu'  – initial / no selection yet
   *   'story' – Story Mode selected
   */
  const activeMode = ref("menu");

  /** Selected difficulty for free-play Challenges ('normal' | 'hard'). */
  const selectedDifficulty = ref("normal");

  /** Whether the currently launched challenge was accessed solely via cheat override. */
  const challengeUnlockedByCheat = ref(false);

  /** Optional tab id to focus automatically when returning to HubShell. */
  const requestedHubTab = ref(null);

  // ── Actions ─────────────────────────────────────────────────────────────

  /** Set the player's display name. */
  function setPlayerName(name) {
    playerName.value = String(name).trim();
  }

  /**
   * Set the active navigation mode.
   * @param {'menu'|'story'} mode
   */
  function setActiveMode(mode) {
    activeMode.value = mode;
  }

  /** Set selected difficulty for Challenges tab launches. */
  function setDifficulty(difficulty) {
    selectedDifficulty.value = difficulty === "hard" ? "hard" : "normal";
  }

  /** Track whether the active challenge launch relies on cheat override. */
  function setChallengeUnlockedByCheat(unlockedByCheat) {
    challengeUnlockedByCheat.value = Boolean(unlockedByCheat);
  }

  /** Queue a Hub tab switch (e.g. 'challenges') upon returning to HubShell. */
  function requestHubTab(tabId) {
    requestedHubTab.value = tabId || null;
  }

  /** Consume and clear any pending Hub tab redirect. */
  function consumeRequestedHubTab() {
    const tab = requestedHubTab.value;
    requestedHubTab.value = null;
    return tab;
  }

  /** Advance to a specific level number (must be positive). */
  function setCurrentLevel(level) {
    if (level > 0) {
      currentLevel.value = level;
    }
  }

  /** Increment the current level by one. */
  function advanceLevel() {
    currentLevel.value += 1;
  }

  /** Reset session back to defaults (e.g. on logout / new game). */
  function resetSession() {
    playerName.value = "";
    currentLevel.value = 1;
    activeMode.value = "menu";
    selectedDifficulty.value = "normal";
    challengeUnlockedByCheat.value = false;
    requestedHubTab.value = null;
  }

  return {
    // state
    playerName,
    currentLevel,
    activeMode,
    selectedDifficulty,
    challengeUnlockedByCheat,
    requestedHubTab,
    // actions
    setPlayerName,
    setActiveMode,
    setDifficulty,
    setChallengeUnlockedByCheat,
    requestHubTab,
    consumeRequestedHubTab,
    setCurrentLevel,
    advanceLevel,
    resetSession,
  };
});
