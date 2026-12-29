import { computed } from "vue";
import { useProgressionStore } from "../stores/progression";
import { useCheatsStore } from "../stores/cheats";
import { useStoryStore } from "../stores/story";

/**
 * Provides a reactive unlock evaluation context combining career progression
 * and non-destructive cheat overrides.
 */
export function useUnlockContext() {
  const progression = useProgressionStore();
  const cheats = useCheatsStore();
  const story = useStoryStore();

  const unlockContext = computed(() => ({
    totalXp: progression.totalXp,
    currentRankId: progression.currentRank.id,
    completedStageIds: progression.completedStageIds,
    devTrackStatus: story.devTrackStatus,
    hasAttemptedDevTrack: story.hasAttemptedDevTrack,
    unlockedCompanies: story.unlockedCompanies,
    cheats: {
      unlockAllLevels: cheats.unlockAllLevels,
      showHiddenGames: cheats.showHiddenGames,
    },
  }));

  return { unlockContext };
}
