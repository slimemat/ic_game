import { computed } from "vue";
import { useProgressionStore } from "../stores/progression";
import { useCheatsStore } from "../stores/cheats";

/**
 * Provides a reactive unlock evaluation context combining career progression
 * and non-destructive cheat overrides.
 */
export function useUnlockContext() {
  const progression = useProgressionStore();
  const cheats = useCheatsStore();

  const unlockContext = computed(() => ({
    totalXp: progression.totalXp,
    currentRankId: progression.currentRank.id,
    completedStageIds: progression.completedStageIds,
    cheats: {
      unlockAllLevels: cheats.unlockAllLevels,
      showHiddenGames: cheats.showHiddenGames,
    },
  }));

  return { unlockContext };
}
