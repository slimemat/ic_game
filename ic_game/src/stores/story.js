import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { STORY_STAGES } from "../game/data/progressionConfig";
import { calculateStarRating } from "../game/logic/performanceRating";
import {
  DAY_TRANSITION_WINDOW_MINUTES,
  MAX_DAY_MINUTES,
  STAGE_2_EXTENDED_START_MINUTES,
  WORKDAY_PERIODS,
  WORKDAY_START_MINUTES,
  advanceWorkdayClock,
  buildDaySummary,
  createInitialWorkdayClock,
  formatWorkdayTime,
  normalizeWorkdayClock,
  resolveStageStartMinutes,
} from "../game/logic/workdayClock";
import { useProgressionStore } from "./progression";

/**
 * Checkpoints for the Story Mode flow.
 * App.vue uses the current checkpoint to determine which screen/modal to render.
 */
export const STORY_CHECKPOINTS = Object.freeze({
  /** Opening story cutscene (Vue – StoryMode, scene "intro") */
  INTRO_CUTSCENE: "intro-cutscene",
  /** Mission control / Ticket dashboard */
  DASHBOARD: "dashboard",
  /** Pre-task briefing cutscene (Vue – StoryMode, scene "pre-<task>") */
  TASK_INTRO_CUTSCENE: "task-intro-cutscene",
  /** Gameplay canvas (Phaser) */
  MINIGAME: "minigame",
  /** Post-stage narrative cutscene */
  POST_STAGE_CUTSCENE: "post-stage-cutscene",
  /** Promotion celebration screen/modal */
  PROMOTION: "promotion",
  /** Unified end-of-day Visual Novel summary & fade-out transition */
  DAY_TRANSITION: "day-transition",
  /** Partial campaign completion notice & grind unlocked modal */
  CAMPAIGN_COMPLETE: "campaign-complete",
  /** Redirects to the Hub/Lobby (HubShell.vue) */
  LOBBY: "lobby",
});

const STORAGE_KEY = "ic_game:story-progress";
const SAVE_VERSION = 3;
const VALID_CHECKPOINTS = Object.values(STORY_CHECKPOINTS);

/**
 * Story Mode Store.
 *
 * Responsibilities:
 *   - Orchestrate story narrative checkpoints and active stages
 *   - Track unified workday clock, daily activity log, and Visual Novel summaries
 *   - Manage active task and granular in-game challenge count
 *   - Global pause state (Vue ⇄ Phaser bridge)
 *   - Coordinate with useProgressionStore for XP gains and promotions
 *   - LocalStorage persistence with backward-compatible migrations (v1/v2 → v3)
 */
export const useStoryStore = defineStore("story", () => {
  const progression = useProgressionStore();

  // ── State (persisted) ───────────────────────────────────────────────────

  /** Current story checkpoint. See STORY_CHECKPOINTS. */
  const checkpoint = ref(STORY_CHECKPOINTS.INTRO_CUTSCENE);

  /** Currently active stage ID from STORY_STAGES. */
  const currentStageId = ref(STORY_STAGES[0].id);

  /** Active cutscene sceneId to render in StoryMode.vue. */
  const activeCutsceneId = ref("intro");

  /** Id of active minigame/task (e.g. "pattern-recognition") or null. */
  const activeTaskId = ref(null);

  /** Solved patterns/challenges in the current run. */
  const currentPatternCount = ref(0);

  /** Number of wrong attempts in the current stage run. */
  const currentStageMistakes = ref(0);

  /** Stars (1-3) obtained in the most recently completed stage. */
  const lastStageStars = ref(3);

  /** Player choices made in story cutscenes (e.g. { stage2TimeOfDay: 'day' | 'night', workedLateDay1: boolean }). */
  const storyDecisions = ref({});

  /** Unified workday clock state ({ day, minutesOfDay, period }). */
  const workdayClock = ref(createInitialWorkdayClock(1));

  /** Log of completed activities and narrative choices for the current day. */
  const dailyLog = ref([]);

  /** Archived Visual Novel summaries of completed days. */
  const daySummaries = ref([]);

  /** Pending end-of-day transition payload for WorkdayTransitionOverlay. */
  const pendingDayTransition = ref(null);

  /** Whether the player has seen the partial campaign completion modal. */
  const hasSeenCampaignComplete = ref(false);

  /** Whether the player has been introduced to the Lobby (HubShell.vue). */
  const lobbyUnlocked = ref(false);

  /** Whether the player has completed or dismissed the Lobby intro tutorial. */
  const hasSeenLobbyTutorial = ref(false);

  /** Completed task/game IDs. */
  const completedTasks = ref([]);

  /** Dev track status with Tech No Logic: "locked" | "offered" | "in_progress" | "paused" | "completed". */
  const devTrackStatus = ref("locked");

  /** Whether the player has opened/started the Tech No Logic aptitude track at least once. */
  const hasAttemptedDevTrack = ref(false);

  /** Pending lobby career offer popup flag. */
  const pendingCareerOffer = ref(false);

  /** Currently active company context ("logicompany" | "partner_dev"). */
  const activeCompanyId = ref("logicompany");

  /** Unlocked partner companies available for career exchange. */
  const unlockedCompanies = ref(["logicompany"]);

  /** Cutscene/feature intro IDs already viewed (e.g. "pre-python-blocks", "pre-charade-game"). */
  const seenFeatureIntros = ref([]);

  // ── State (non-persisted) ───────────────────────────────────────────────

  /** Global pause: PauseModal (Vue) and Scene (Phaser) react to this value. */
  const isPaused = ref(false);

  // ── Getters ─────────────────────────────────────────────────────────────

  /** Backward-compatible reactive day getter/setter synced with workdayClock.day. */
  const currentDay = computed({
    get: () => workdayClock.value.day,
    set: (day) => setCurrentDay(day),
  });

  const formattedWorkdayTime = computed(() =>
    formatWorkdayTime(workdayClock.value.minutesOfDay),
  );

  const workdayPeriod = computed(() => workdayClock.value.period);

  /** Resolved active stage configuration. */
  const currentStage = computed(() => {
    return (
      STORY_STAGES.find((s) => s.id === currentStageId.value) || STORY_STAGES[0]
    );
  });

  /** Data-driven challenge target for the active stage. */
  const targetPatternCount = computed(() => {
    return currentStage.value.targetChallengesCount || 3;
  });

  /** Whether the current run target has been reached. */
  const isGoalReached = computed(() => {
    return currentPatternCount.value >= targetPatternCount.value;
  });

  /** Star rating evaluation for the active stage run. */
  const currentStageRating = computed(() => {
    return calculateStarRating({ mistakes: currentStageMistakes.value });
  });

  /** Bonus XP awarded when completing the current stage with 3 stars (0 mistakes). */
  const currentStagePerfectBonusXp = computed(() => {
    if (!currentStageRating.value.isPerfect) return 0;
    return currentStage.value.perfectBonusXp || 0;
  });

  /** True when all 5 initial campaign stages have been completed. */
  const allInitialStagesCompleted = computed(() =>
    STORY_STAGES.every((s) => progression.completedStageIds.includes(s.id)),
  );

  // ── Persistence ────────────────────────────────────────────────────────

  /** Persists story progress to localStorage. */
  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: SAVE_VERSION,
          checkpoint: checkpoint.value,
          currentStageId: currentStageId.value,
          activeCutsceneId: activeCutsceneId.value,
          activeTaskId: activeTaskId.value,
          currentPatternCount: currentPatternCount.value,
          currentStageMistakes: currentStageMistakes.value,
          lastStageStars: lastStageStars.value,
          storyDecisions: storyDecisions.value,
          currentDay: workdayClock.value.day,
          workdayClock: workdayClock.value,
          dailyLog: dailyLog.value,
          daySummaries: daySummaries.value,
          pendingDayTransition: pendingDayTransition.value,
          hasSeenCampaignComplete: hasSeenCampaignComplete.value,
          lobbyUnlocked: lobbyUnlocked.value,
          hasSeenLobbyTutorial: hasSeenLobbyTutorial.value,
          completedTasks: completedTasks.value,
          devTrackStatus: devTrackStatus.value,
          hasAttemptedDevTrack: hasAttemptedDevTrack.value,
          pendingCareerOffer: pendingCareerOffer.value,
          activeCompanyId: activeCompanyId.value,
          unlockedCompanies: unlockedCompanies.value,
          seenFeatureIntros: seenFeatureIntros.value,
        }),
      );
    } catch (error) {
      console.warn("[storyStore] Could not save progress.", error);
    }
  }

  /**
   * Loads saved progress with backward compatibility (v1/v2 → v3).
   * @returns {boolean}
   */
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;

      const data = JSON.parse(raw);
      if (!data) return false;

      if (data.version === 1) {
        currentStageId.value = STORY_STAGES[0].id;
        activeCutsceneId.value = "intro";
        checkpoint.value = VALID_CHECKPOINTS.includes(data.checkpoint)
          ? data.checkpoint
          : STORY_CHECKPOINTS.INTRO_CUTSCENE;
      } else if (data.version === 2 || data.version === SAVE_VERSION) {
        checkpoint.value = VALID_CHECKPOINTS.includes(data.checkpoint)
          ? data.checkpoint
          : STORY_CHECKPOINTS.INTRO_CUTSCENE;
        currentStageId.value = STORY_STAGES.some(
          (s) => s.id === data.currentStageId,
        )
          ? data.currentStageId
          : STORY_STAGES[0].id;
        activeCutsceneId.value = data.activeCutsceneId || "intro";
      } else {
        return false;
      }

      activeTaskId.value = data.activeTaskId ?? null;
      currentPatternCount.value = Math.min(
        Math.max(Number(data.currentPatternCount) || 0, 0),
        targetPatternCount.value,
      );
      currentStageMistakes.value = Math.max(
        0,
        Math.trunc(Number(data.currentStageMistakes) || 0),
      );
      lastStageStars.value = [1, 2, 3].includes(data.lastStageStars)
        ? data.lastStageStars
        : 3;
      storyDecisions.value =
        data.storyDecisions && typeof data.storyDecisions === "object"
          ? data.storyDecisions
          : {};

      const legacyDay = Math.max(1, Math.trunc(Number(data.currentDay) || 1));
      if (data.version === SAVE_VERSION && data.workdayClock) {
        workdayClock.value = normalizeWorkdayClock(
          data.workdayClock,
          legacyDay,
        );
      } else {
        const isStage2Extended =
          currentStageId.value === "stage-2-corrupted-archives" &&
          storyDecisions.value?.stage2TimeOfDay === "night";
        workdayClock.value = isStage2Extended
          ? createInitialWorkdayClock(1, STAGE_2_EXTENDED_START_MINUTES)
          : createInitialWorkdayClock(legacyDay);
      }

      // Realinha o relógio salvo caso o jogador recarregue dentro de uma etapa
      // com horário inicial diferente do salvo (ex.: saves legados).
      const activeStage =
        STORY_STAGES.find((s) => s.id === currentStageId.value) || null;
      const expectedStart = resolveStageStartMinutes(
        activeStage,
        storyDecisions.value,
      );
      if (
        checkpoint.value === STORY_CHECKPOINTS.MINIGAME &&
        Number.isFinite(expectedStart) &&
        workdayClock.value.minutesOfDay < expectedStart
      ) {
        workdayClock.value = createInitialWorkdayClock(
          workdayClock.value.day,
          expectedStart,
        );
      }

      dailyLog.value = Array.isArray(data.dailyLog) ? data.dailyLog : [];
      daySummaries.value = Array.isArray(data.daySummaries)
        ? data.daySummaries
        : [];
      pendingDayTransition.value =
        data.pendingDayTransition &&
        typeof data.pendingDayTransition === "object"
          ? data.pendingDayTransition
          : null;
      hasSeenCampaignComplete.value =
        typeof data.hasSeenCampaignComplete === "boolean"
          ? data.hasSeenCampaignComplete
          : allInitialStagesCompleted.value;

      lobbyUnlocked.value = Boolean(data.lobbyUnlocked);
      hasSeenLobbyTutorial.value = Boolean(data.hasSeenLobbyTutorial);
      completedTasks.value = Array.isArray(data.completedTasks)
        ? data.completedTasks
        : [];
      devTrackStatus.value = [
        "locked",
        "offered",
        "in_progress",
        "paused",
        "completed",
      ].includes(data.devTrackStatus)
        ? data.devTrackStatus
        : "locked";
      hasAttemptedDevTrack.value = Boolean(data.hasAttemptedDevTrack);
      pendingCareerOffer.value = Boolean(data.pendingCareerOffer);
      activeCompanyId.value =
        typeof data.activeCompanyId === "string" && data.activeCompanyId
          ? data.activeCompanyId
          : "logicompany";
      unlockedCompanies.value =
        Array.isArray(data.unlockedCompanies) &&
        data.unlockedCompanies.length > 0
          ? data.unlockedCompanies
          : ["logicompany"];
      seenFeatureIntros.value = Array.isArray(data.seenFeatureIntros)
        ? data.seenFeatureIntros
        : [];
      return true;
    } catch (error) {
      console.warn("[storyStore] Invalid save data, ignoring.", error);
      return false;
    }
  }

  // ── Actions: Flow & Stage Transitions ───────────────────────────────────

  /**
   * Advance to a specific checkpoint and persist.
   * @param {string} step
   */
  function advanceCheckpoint(step) {
    if (!VALID_CHECKPOINTS.includes(step)) {
      console.warn(`[storyStore] Invalid checkpoint: "${step}".`);
      return;
    }
    checkpoint.value = step;
    save();
  }

  /**
   * Logs a narrative choice into the current day's Visual Novel log.
   * @param {string} choiceKey
   */
  function recordDayChoice(choiceKey) {
    if (!choiceKey) return;
    const exists = dailyLog.value.some(
      (entry) => entry.kind === "choice" && entry.choiceKey === choiceKey,
    );
    if (exists) return;
    dailyLog.value.push({
      id: `choice-${Date.now()}-${Math.random()}`,
      kind: "choice",
      choiceKey,
      timestampMinutes: workdayClock.value.minutesOfDay,
      period: workdayClock.value.period,
    });
  }

  /**
   * Starts a task from the Dashboard.
   * Resets pattern count, syncs workday start clock, and loads briefing cutscene if available.
   * @param {string} taskId
   * @param {{ withBriefing?: boolean }} [options]
   */
  function startTask(taskId, { withBriefing = true } = {}) {
    activeTaskId.value = taskId;
    currentPatternCount.value = 0;
    currentStageMistakes.value = 0;

    const stage = currentStage.value;
    const stageStartMinutes = resolveStageStartMinutes(
      stage,
      storyDecisions.value,
    );

    if (Number.isFinite(stageStartMinutes)) {
      if (workdayClock.value.minutesOfDay < stageStartMinutes) {
        workdayClock.value = createInitialWorkdayClock(
          workdayClock.value.day,
          stageStartMinutes,
        );
      }
    }

    if (withBriefing && stage.introCutsceneId) {
      activeCutsceneId.value = stage.introCutsceneId;
      checkpoint.value = STORY_CHECKPOINTS.TASK_INTRO_CUTSCENE;
    } else {
      checkpoint.value = STORY_CHECKPOINTS.MINIGAME;
    }
    save();
  }

  /**
   * Registers an incorrect attempt during the active stage run.
   */
  function registerMistake() {
    currentStageMistakes.value += 1;
    save();
  }

  /**
   * Registers a correctly solved pattern during gameplay.
   * Awards XP per challenge and checks if stage target is met.
   * @returns {boolean} true if stage target has been met.
   */
  function registerCorrectPattern() {
    currentPatternCount.value = Math.min(
      currentPatternCount.value + 1,
      targetPatternCount.value,
    );

    progression.addXp(
      currentStage.value.xpRewardPerChallenge || 0,
      "challenge_solved",
    );

    save();
    return isGoalReached.value;
  }

  /**
   * Snapshots the current day's log into `daySummaries` and transitions `workdayClock` to `nextDay`.
   * Used by both WorkdayTransitionOverlay and chat-based day transitions.
   */
  function commitDayRollover(nextDay, perception = null) {
    const summaryDay = workdayClock.value.day;
    if (dailyLog.value.length > 0) {
      const summary = buildDaySummary({
        day: summaryDay,
        dailyLog: dailyLog.value,
        perception,
      });
      daySummaries.value = [
        ...daySummaries.value.filter((s) => s.day !== summaryDay),
        summary,
      ];
      dailyLog.value = [];
    }
    workdayClock.value = createInitialWorkdayClock(
      Math.max(1, Math.trunc(Number(nextDay) || summaryDay + 1)),
    );
    save();
  }

  /**
   * Builds a preview payload for a chat-initiated day transition (without clearing until confirmed).
   */
  function buildCurrentDayTransitionPayload(toDay) {
    const fromDay = workdayClock.value.day;
    const endMinutes = Math.min(
      MAX_DAY_MINUTES,
      workdayClock.value.minutesOfDay,
    );
    return {
      fromDay,
      toDay: Math.max(fromDay + 1, Math.trunc(Number(toDay) || fromDay + 1)),
      fromMinutes: Math.max(
        WORKDAY_START_MINUTES,
        endMinutes - DAY_TRANSITION_WINDOW_MINUTES,
      ),
      toMinutes: endMinutes,
      period: workdayClock.value.period,
      summary: buildDaySummary({ day: fromDay, dailyLog: dailyLog.value }),
      nextCheckpoint: null,
    };
  }

  /**
   * Concludes the active stage and routes to Day Transition, Campaign Complete, Lobby, or Dashboard.
   */
  function concludeStageAndRoute() {
    const completedStage = currentStage.value;
    const deferredHardMatrix =
      completedStage.id === "stage-4-matrix-manipulation" &&
      storyDecisions.value?.acceptedMatrixHard === false;
    const shouldOpenLobby =
      Boolean(completedStage.opensLobbyOnComplete) || deferredHardMatrix;
    const isFinalCampaignStage = !completedStage.nextStageId;

    const endsDayRule = completedStage.workday?.endsDay;
    const shouldShowDayTransition =
      dailyLog.value.length > 0 &&
      (endsDayRule === "always" ||
        (endsDayRule === "if_overtime" &&
          workdayClock.value.period === WORKDAY_PERIODS.OVERTIME));

    if (completedStage.opensLobbyOnComplete) {
      if (!shouldShowDayTransition && workdayClock.value.day < 2) {
        workdayClock.value = createInitialWorkdayClock(2);
      }
      lobbyUnlocked.value = true;
    }

    if (isFinalCampaignStage || deferredHardMatrix) {
      lobbyUnlocked.value = true;
    }

    const targetCheckpoint = isFinalCampaignStage
      ? STORY_CHECKPOINTS.CAMPAIGN_COMPLETE
      : shouldOpenLobby
        ? STORY_CHECKPOINTS.LOBBY
        : STORY_CHECKPOINTS.DASHBOARD;

    advanceToNextStage();

    if (shouldShowDayTransition) {
      const fromDay = workdayClock.value.day;
      const toMinutes = Math.min(
        MAX_DAY_MINUTES,
        workdayClock.value.minutesOfDay,
      );
      pendingDayTransition.value = {
        fromDay,
        toDay: fromDay + 1,
        fromMinutes: Math.max(
          WORKDAY_START_MINUTES,
          toMinutes - DAY_TRANSITION_WINDOW_MINUTES,
        ),
        toMinutes,
        period: workdayClock.value.period,
        summary: buildDaySummary({ day: fromDay, dailyLog: dailyLog.value }),
        nextCheckpoint: targetCheckpoint,
      };
      checkpoint.value = STORY_CHECKPOINTS.DAY_TRANSITION;
      return;
    }

    checkpoint.value = targetCheckpoint;
  }

  /**
   * Concludes the current stage run:
   * - Awards completion & perfect bonus XP
   * - Advances unified workday clock and logs Visual Novel activity
   * - Transitions to post-stage cutscene, promotion modal, day transition, or next stage
   */
  function completeTask() {
    const stage = currentStage.value;
    if (
      activeTaskId.value &&
      !completedTasks.value.includes(activeTaskId.value)
    ) {
      completedTasks.value.push(activeTaskId.value);
    }

    const challengeXpTotal =
      (stage.targetChallengesCount || 0) * (stage.xpRewardPerChallenge || 0);
    const completionXp = stage.completionBonusXp || 0;
    const perfectXp = currentStageRating.value.isPerfect
      ? currentStagePerfectBonusXp.value
      : 0;

    let promoResult = progression.addXp(completionXp, "stage_completion_bonus");

    if (perfectXp > 0) {
      const perfectPromo = progression.addXp(perfectXp, "perfect_stage_bonus");
      if (perfectPromo.promoted) {
        promoResult = perfectPromo;
      }
    }

    lastStageStars.value = currentStageRating.value.stars;

    // Advance unified workday clock and record Visual Novel daily entry
    const wasOvertime = workdayClock.value.period === WORKDAY_PERIODS.OVERTIME;
    workdayClock.value = advanceWorkdayClock(
      workdayClock.value,
      stage.workday?.durationMinutes || 120,
      { forceOvertime: wasOvertime },
    );

    dailyLog.value.push({
      id: `stage-${stage.id}-${Date.now()}`,
      kind: "stage",
      stageId: stage.id,
      stageNumber: stage.stageNumber,
      gameId: stage.gameId,
      titleKey: stage.titleKey,
      stars: lastStageStars.value,
      xpEarned: challengeXpTotal + completionXp + perfectXp,
      period: workdayClock.value.period,
      timestampMinutes: workdayClock.value.minutesOfDay,
      learnedKey: stage.learnedKey || null,
      choiceKeys: [],
    });

    progression.markStageCompleted(currentStageId.value);

    activeTaskId.value = null;
    currentPatternCount.value = 0;
    currentStageMistakes.value = 0;

    if (stage.postStageCutsceneId) {
      activeCutsceneId.value = stage.postStageCutsceneId;
      checkpoint.value = STORY_CHECKPOINTS.POST_STAGE_CUTSCENE;
    } else if (promoResult.promoted || progression.pendingPromotion) {
      checkpoint.value = STORY_CHECKPOINTS.PROMOTION;
    } else {
      concludeStageAndRoute();
    }

    save();
  }

  /**
   * Called when post-stage cutscene concludes.
   */
  function finishPostStageCutscene() {
    if (progression.pendingPromotion) {
      checkpoint.value = STORY_CHECKPOINTS.PROMOTION;
    } else {
      concludeStageAndRoute();
    }
    save();
  }

  /**
   * Called when promotion celebration screen is dismissed.
   */
  function finishPromotion() {
    progression.consumePendingPromotion();
    concludeStageAndRoute();
    save();
  }

  /**
   * Completes the unified WorkdayTransitionOverlay and advances into the next day.
   * @param {string | null} [perception=null]
   */
  function finishDayTransition(perception = null) {
    const transition = pendingDayTransition.value;
    if (!transition) {
      checkpoint.value = STORY_CHECKPOINTS.LOBBY;
      save();
      return;
    }
    commitDayRollover(transition.toDay, perception);
    const nextCp = transition.nextCheckpoint || STORY_CHECKPOINTS.DASHBOARD;
    pendingDayTransition.value = null;
    checkpoint.value = nextCp;
    save();
  }

  /**
   * Marks the partial campaign completion notice as seen and returns to Lobby.
   */
  function finishCampaignComplete() {
    hasSeenCampaignComplete.value = true;
    lobbyUnlocked.value = true;
    checkpoint.value = STORY_CHECKPOINTS.LOBBY;
    save();
  }

  /**
   * Advances currentStageId to the next stage if defined in config.
   */
  function advanceToNextStage() {
    if (currentStage.value.nextStageId) {
      currentStageId.value = currentStage.value.nextStageId;
    }
  }

  /**
   * Sets manual pattern progress.
   * @param {number} count
   */
  function setPatternProgress(count) {
    currentPatternCount.value = Math.min(
      Math.max(Math.trunc(count) || 0, 0),
      targetPatternCount.value,
    );
    if (currentPatternCount.value === 0) {
      currentStageMistakes.value = 0;
    }
    save();
  }

  // ── Actions: Pause & Decisions ──────────────────────────────────────────

  function setPaused(paused) {
    isPaused.value = Boolean(paused);
  }

  function recordDecision(key, value) {
    storyDecisions.value[key] = value;

    if (key === "stage2TimeOfDay") {
      if (value === "night") {
        recordDayChoice("story.workday.choices.worked_late");
      } else {
        recordDayChoice("story.workday.choices.rested_early");
      }
    } else if (key === "acceptedMatrixHard") {
      recordDayChoice(
        value
          ? "story.workday.choices.accepted_matrix_hard"
          : "story.workday.choices.deferred_matrix_hard",
      );
    }

    save();
  }

  function setCurrentDay(day) {
    const safeDay = Math.max(1, Math.trunc(Number(day) || 1));
    if (safeDay === workdayClock.value.day) {
      return;
    }
    if (safeDay > workdayClock.value.day && dailyLog.value.length > 0) {
      commitDayRollover(safeDay);
      return;
    }
    workdayClock.value = createInitialWorkdayClock(safeDay);
    save();
  }

  function setWorkdayClock(nextClock) {
    workdayClock.value = normalizeWorkdayClock(
      nextClock,
      workdayClock.value.day,
    );
    save();
  }

  function markLobbyTutorialSeen() {
    if (hasSeenLobbyTutorial.value) return;
    hasSeenLobbyTutorial.value = true;
    save();
  }

  function checkCareerOfferUnlock() {
    const reachedJunior =
      progression.currentRank.id !== "intern" || progression.totalXp >= 2000;
    if (devTrackStatus.value === "locked" && reachedJunior) {
      devTrackStatus.value = "offered";
      pendingCareerOffer.value = true;
      save();
      return true;
    }
    return devTrackStatus.value === "offered" && pendingCareerOffer.value;
  }

  function dismissCareerOffer() {
    pendingCareerOffer.value = false;
    save();
  }

  function startDevTrack() {
    hasAttemptedDevTrack.value = true;
    pendingCareerOffer.value = false;
    if (devTrackStatus.value !== "completed") {
      devTrackStatus.value = "in_progress";
    }
    activeCompanyId.value = "partner_dev";
    save();
  }

  function pauseDevTrack() {
    if (devTrackStatus.value === "in_progress") {
      devTrackStatus.value = "paused";
    }
    activeCompanyId.value = "logicompany";
    save();
  }

  function completeDevTrack() {
    hasAttemptedDevTrack.value = true;
    pendingCareerOffer.value = false;
    devTrackStatus.value = "completed";
    if (!unlockedCompanies.value.includes("partner_dev")) {
      unlockedCompanies.value.push("partner_dev");
    }
    save();
  }

  function setActiveCompany(companyId) {
    if (
      unlockedCompanies.value.includes(companyId) ||
      (companyId === "partner_dev" && hasAttemptedDevTrack.value)
    ) {
      activeCompanyId.value = companyId;
      save();
    }
  }

  function hasSeenFeatureIntro(sceneId) {
    return seenFeatureIntros.value.includes(sceneId);
  }

  function markFeatureIntroSeen(sceneId) {
    if (!sceneId || seenFeatureIntros.value.includes(sceneId)) return;
    seenFeatureIntros.value.push(sceneId);
    save();
  }

  function togglePause() {
    isPaused.value = !isPaused.value;
  }

  // ── Actions: Reset ──────────────────────────────────────────────────────

  /**
   * Fully resets story and career progression (new game).
   */
  function resetProgress() {
    checkpoint.value = STORY_CHECKPOINTS.INTRO_CUTSCENE;
    currentStageId.value = STORY_STAGES[0].id;
    activeCutsceneId.value = "intro";
    activeTaskId.value = null;
    currentPatternCount.value = 0;
    currentStageMistakes.value = 0;
    lastStageStars.value = 3;
    storyDecisions.value = {};
    workdayClock.value = createInitialWorkdayClock(1);
    dailyLog.value = [];
    daySummaries.value = [];
    pendingDayTransition.value = null;
    hasSeenCampaignComplete.value = false;
    lobbyUnlocked.value = false;
    hasSeenLobbyTutorial.value = false;
    completedTasks.value = [];
    devTrackStatus.value = "locked";
    hasAttemptedDevTrack.value = false;
    pendingCareerOffer.value = false;
    activeCompanyId.value = "logicompany";
    unlockedCompanies.value = ["logicompany"];
    seenFeatureIntros.value = [];
    isPaused.value = false;

    progression.resetProgression();

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("[storyStore] Could not clear save data.", error);
    }
  }

  // Restore saved state
  load();

  return {
    // state
    checkpoint,
    currentStageId,
    activeCutsceneId,
    activeTaskId,
    currentPatternCount,
    currentStageMistakes,
    lastStageStars,
    storyDecisions,
    currentDay,
    workdayClock,
    dailyLog,
    daySummaries,
    pendingDayTransition,
    hasSeenCampaignComplete,
    lobbyUnlocked,
    hasSeenLobbyTutorial,
    completedTasks,
    devTrackStatus,
    hasAttemptedDevTrack,
    pendingCareerOffer,
    activeCompanyId,
    unlockedCompanies,
    seenFeatureIntros,
    isPaused,
    // getters
    currentStage,
    targetPatternCount,
    isGoalReached,
    currentStageRating,
    currentStagePerfectBonusXp,
    formattedWorkdayTime,
    workdayPeriod,
    allInitialStagesCompleted,
    // actions
    advanceCheckpoint,
    startTask,
    registerMistake,
    registerCorrectPattern,
    completeTask,
    finishPostStageCutscene,
    finishPromotion,
    finishDayTransition,
    finishCampaignComplete,
    commitDayRollover,
    buildCurrentDayTransitionPayload,
    recordDecision,
    recordDayChoice,
    setCurrentDay,
    setWorkdayClock,
    markLobbyTutorialSeen,
    checkCareerOfferUnlock,
    dismissCareerOffer,
    startDevTrack,
    pauseDevTrack,
    completeDevTrack,
    setActiveCompany,
    hasSeenFeatureIntro,
    markFeatureIntroSeen,
    setPatternProgress,
    setPaused,
    togglePause,
    save,
    load,
    resetProgress,
  };
});
