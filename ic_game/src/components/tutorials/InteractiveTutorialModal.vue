<script setup>
import { ref, computed, watch, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";
import AudioManager from "../../game/managers/AudioManager";
import { VISUAL_CONCEPT_CARDS } from "../../game/data/tutorialsConfig";
import TutorialDemoStage from "./TutorialDemoStage.vue";
import TouchRotationArena from "./TouchRotationArena.vue";
import SpatialProjectionArena from "./SpatialProjectionArena.vue";
import MatrixTutorialArena from "./MatrixTutorialArena.vue";
import RardiHintPostIt from "./RardiHintPostIt.vue";

const HINT_INACTIVITY_MS = 6000;

const props = defineProps({
  tutorial: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["complete", "skip"]);

const { t } = useI18n();

const rardiNotes = computed(() => props.tutorial?.rardiNotes || []);

const activeStepIndex = ref(0);
const unlockedMaxStepIndex = ref(0);
const solvedOptionByStep = ref({});
const activeErrorTipKey = ref(null);

const isHintOpen = ref(false);
const shouldPulseHint = ref(false);
const showSkipDialog = ref(false);
const isSubmitting = ref(false);
let hintTimer = null;

function clearHintTimer() {
  if (hintTimer) {
    clearTimeout(hintTimer);
    hintTimer = null;
  }
}

function scheduleHintPulse() {
  clearHintTimer();
  const note = currentActiveNote.value;
  if (!note || note.phase === "read" || currentStepSolvedOptionId.value) return;
  hintTimer = setTimeout(() => {
    if (!currentStepSolvedOptionId.value && !isHintOpen.value) {
      shouldPulseHint.value = true;
    }
  }, HINT_INACTIVITY_MS);
}

watch(
  () => props.tutorial?.id,
  () => {
    activeStepIndex.value = 0;
    unlockedMaxStepIndex.value = 0;
    solvedOptionByStep.value = {};
    activeErrorTipKey.value = null;
    isHintOpen.value = false;
    shouldPulseHint.value = false;
    showSkipDialog.value = false;
    isSubmitting.value = false;
    scheduleHintPulse();
  },
);

onBeforeUnmount(() => clearHintTimer());

const windowTitle = computed(() => {
  if (props.tutorial?.windowTitleKey) {
    return t(props.tutorial.windowTitleKey);
  }
  return props.tutorial?.id === "spatial_reflection"
    ? t("tutorials.desk.window_title_reflection")
    : t("tutorials.desk.window_title_rotation");
});

const totalSteps = computed(() => rardiNotes.value.length || 1);

const isAllStepsCompleted = computed(
  () => unlockedMaxStepIndex.value >= rardiNotes.value.length,
);

const currentActiveNote = computed(
  () => rardiNotes.value[activeStepIndex.value] || rardiNotes.value[0] || null,
);

const currentStepOptions = computed(
  () => currentActiveNote.value?.options || [],
);

const currentStepSolvedOptionId = computed(
  () => solvedOptionByStep.value[activeStepIndex.value] || null,
);

const canGoToNextStep = computed(
  () =>
    Boolean(currentStepSolvedOptionId.value) &&
    activeStepIndex.value < rardiNotes.value.length - 1,
);

function isNoteUnlocked(idx) {
  return idx <= unlockedMaxStepIndex.value;
}

function isNoteCompleted(idx) {
  return Boolean(solvedOptionByStep.value[idx]);
}

const isReadStep = computed(() => currentActiveNote.value?.phase === "read");

const currentStepHintText = computed(() => {
  const key = currentActiveNote.value?.textKey;
  return key ? t(key) : "";
});

const currentStepVisualHint = computed(() => {
  const concept = currentActiveNote.value?.actionKey;
  if (!concept) return null;
  const card = VISUAL_CONCEPT_CARDS[concept];
  return card ? { ...card, tutorialId: null } : null;
});

watch(activeStepIndex, () => {
  isHintOpen.value = false;
  shouldPulseHint.value = false;
  scheduleHintPulse();
});

const compactCounterLabel = computed(() =>
  isAllStepsCompleted.value
    ? "✓"
    : `${activeStepIndex.value + 1}/${totalSteps.value}`,
);

const currentNotificationMessage = computed(() => {
  if (activeErrorTipKey.value) {
    return t(activeErrorTipKey.value);
  }
  if (isAllStepsCompleted.value) {
    return t("tutorials.desk.step_prompt_done");
  }
  if (canGoToNextStep.value) {
    return t("tutorials.desk.step_1_solved_prompt");
  }
  const note = currentActiveNote.value;
  if (isReadStep.value && note?.textKey) {
    return t(note.textKey);
  }
  return note?.promptKey ? t(note.promptKey) : "";
});

const notificationKey = computed(() => {
  if (activeErrorTipKey.value) return `err-${activeErrorTipKey.value}`;
  if (isAllStepsCompleted.value) return "done";
  if (canGoToNextStep.value) return `solved-${activeStepIndex.value}`;
  return `step-${activeStepIndex.value}`;
});

function playSfx(key, volume = 0.5) {
  try {
    AudioManager.play(key, { volume });
  } catch (e) {}
}

function goToNextStep() {
  if (activeStepIndex.value < rardiNotes.value.length - 1) {
    activeErrorTipKey.value = null;
    activeStepIndex.value += 1;
    playSfx("swipe", 0.5);
  }
}

function handleContinueFromRead() {
  markStepSolved(`read_${activeStepIndex.value}`);
  if (activeStepIndex.value < rardiNotes.value.length - 1) {
    goToNextStep();
  }
}

function toggleStepHint() {
  isHintOpen.value = !isHintOpen.value;
  if (isHintOpen.value) {
    shouldPulseHint.value = false;
  }
  playSfx("reply_sfx", 0.45);
}

function markStepSolved(solvedId) {
  clearHintTimer();
  activeErrorTipKey.value = null;
  shouldPulseHint.value = false;
  const stepIdx = activeStepIndex.value;
  solvedOptionByStep.value = {
    ...solvedOptionByStep.value,
    [stepIdx]: solvedId,
  };
  playSfx("connect", 0.7);

  if (stepIdx >= unlockedMaxStepIndex.value) {
    unlockedMaxStepIndex.value = stepIdx + 1;
  }
}

function handleStepError(errorTipKey) {
  activeErrorTipKey.value = errorTipKey || null;
  shouldPulseHint.value = true;
  playSfx("error", 0.45);
}

function handleOptionPlaced(option) {
  if (option.isCorrect) {
    markStepSolved(option.id);
  } else {
    handleStepError(option.errorTipKey);
  }
}

function handleOptionRemoved() {
  activeErrorTipKey.value = null;
}

function handleStartChallenge() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  playSfx("stamp", 0.7);
  emit("complete");
}

function handleConfirmSkip() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  emit("skip");
}
</script>

<template>
  <div
    class="tutorial-overlay modal-backdrop-blur"
    role="dialog"
    aria-modal="true"
    :aria-label="windowTitle"
    @mousedown.stop
    @mouseup.stop
    @click.stop
    @keydown.stop
  >
    <div class="tutorial-window os-window-chrome">
      <!-- Barra superior estilo macOS (igual Painel de Chamados e Sala de Descanso) -->
      <header class="os-window-bar">
        <div class="os-window-dots">
          <button
            type="button"
            class="os-dot os-dot--red"
            :title="$t('tutorials.unified.btn_skip')"
            :aria-label="$t('tutorials.unified.btn_skip')"
            @click.stop="showSkipDialog = true"
          ></button>
          <span class="os-dot os-dot--yellow" aria-hidden="true"></span>
          <span class="os-dot os-dot--green" aria-hidden="true"></span>
        </div>
        <div class="os-window-bar-title">{{ windowTitle }}</div>
        <span
          class="tutorial-progress-chip"
          :class="{ 'is-done': isAllStepsCompleted }"
          :aria-label="
            $t('tutorials.desk.step_counter', {
              current: activeStepIndex + 1,
              total: totalSteps,
            })
          "
        >
          {{ compactCounterLabel }}
        </span>
      </header>

      <div class="tutorial-window-body">
        <!-- 1. INDICADOR DE ETAPAS LIMPO -->
        <div
          v-if="rardiNotes.length > 1"
          class="step-dots-bar"
          role="tablist"
          :aria-label="$t('tutorials.desk.notes_tray_title')"
        >
          <button
            v-for="(note, idx) in rardiNotes"
            :key="note.id"
            type="button"
            role="tab"
            :aria-selected="idx === activeStepIndex"
            :disabled="!isNoteUnlocked(idx)"
            class="step-dot-pill"
            :class="{
              'is-active': idx === activeStepIndex,
              'is-done': isNoteCompleted(idx),
            }"
            @click="
              isNoteUnlocked(idx) &&
              ((activeStepIndex = idx), (activeErrorTipKey = null))
            "
          >
            <span class="step-dot-indicator" aria-hidden="true">
              {{ isNoteCompleted(idx) ? "✓" : idx + 1 }}
            </span>
            <span v-if="idx === activeStepIndex" class="step-dot-label">
              {{ $t(note.shortTagKey) }}
            </span>
          </button>
        </div>

        <!-- 2. FAIXA COMPACTA DE DIRETIVA / FEEDBACK (1 LINHA) -->
        <div
          class="tutorial-directive-bar"
          :class="{
            'is-error': Boolean(activeErrorTipKey),
            'is-done':
              isAllStepsCompleted || Boolean(currentStepSolvedOptionId),
          }"
          role="status"
          aria-live="polite"
        >
          <transition name="fade" mode="out-in">
            <p :key="notificationKey" class="tutorial-directive-text">
              {{ currentNotificationMessage }}
            </p>
          </transition>
        </div>

        <div class="tutorial-stage-area">
          <!-- 3. FASE DE LEITURA (Demonstração animada sem texto duplicado) -->
          <TutorialDemoStage
            v-if="currentActiveNote && isReadStep"
            :note="currentActiveNote"
            :showCaption="false"
          />

          <!-- 4. FASE DE PRÁTICA (Arena limpa sem post-it no meio) -->
          <TouchRotationArena
            v-else-if="
              currentActiveNote && currentActiveNote.arenaMode === 'touch_dial'
            "
            :targetAngle="currentActiveNote.targetAngle ?? 180"
            :isSolved="Boolean(currentStepSolvedOptionId)"
            @step-solved="markStepSolved"
            @step-error="handleStepError"
          />
          <MatrixTutorialArena
            v-else-if="
              currentActiveNote && tutorial?.interactionType === 'matrix'
            "
            :note="currentActiveNote"
            :isSolved="Boolean(currentStepSolvedOptionId)"
            @step-solved="markStepSolved"
            @step-error="handleStepError"
          />
          <SpatialProjectionArena
            v-else-if="currentActiveNote"
            :options="currentStepOptions"
            :actionKey="currentActiveNote.actionKey"
            :initialPlacedOptionId="currentStepSolvedOptionId"
            :sandboxMode="true"
            @option-placed="handleOptionPlaced"
            @option-removed="handleOptionRemoved"
          />
        </div>

        <!-- 5. RODAPÉ DA JANELA -->
        <footer class="tutorial-window-footer">
          <div class="footer-left-actions">
            <button
              type="button"
              class="btn-text-skip"
              @click.stop="showSkipDialog = true"
            >
              {{ $t("tutorials.unified.btn_skip") }}
            </button>

            <button
              v-if="!isReadStep && currentStepHintText"
              type="button"
              class="btn-hint-inline"
              :class="{ 'is-pulsing': shouldPulseHint && !isHintOpen }"
              @click.stop="toggleStepHint"
            >
              <span class="hint-q" aria-hidden="true">?</span>
              <span>{{ $t("pattern.hint_button_label") }}</span>
            </button>
          </div>

          <transition name="fade" mode="out-in">
            <button
              v-if="isReadStep && activeStepIndex < rardiNotes.length - 1"
              key="btn-read-next"
              type="button"
              class="btn-tactile btn-tactile--primary btn-footer-cta"
              @click.stop="handleContinueFromRead"
            >
              <span>{{ $t("tutorials.demo.btn_practice") }}</span>
              <span class="arrow-sym" aria-hidden="true">→</span>
            </button>

            <button
              v-else-if="canGoToNextStep"
              key="btn-next-step"
              type="button"
              class="btn-tactile btn-tactile--primary btn-footer-cta"
              @click.stop="goToNextStep"
            >
              <span>{{ $t("tutorials.desk.btn_next_step") }}</span>
              <span class="arrow-sym" aria-hidden="true">→</span>
            </button>

            <button
              v-else-if="isAllStepsCompleted"
              key="btn-start-challenge"
              type="button"
              class="btn-tactile btn-tactile--primary btn-footer-cta is-ready-pulse"
              :disabled="isSubmitting"
              @click.stop.prevent="handleStartChallenge"
            >
              <span>{{ $t("tutorials.unified.btn_start") }}</span>
              <span class="arrow-sym" aria-hidden="true">→</span>
            </button>
          </transition>
        </footer>
      </div>
    </div>

    <!-- DICA SOB DEMANDA (oculta por padrão durante a prática) -->
    <RardiHintPostIt
      v-if="isHintOpen && currentStepHintText"
      :hintText="currentStepHintText"
      :visualHint="currentStepVisualHint"
      @close="isHintOpen = false"
    />

    <!-- MODAL INTERNO DE CONFIRMAÇÃO PARA PULAR -->
    <transition name="fade">
      <div v-if="showSkipDialog" class="confirm-skip-modal modal-backdrop-blur">
        <div class="confirm-box os-window-chrome">
          <header class="os-window-bar">
            <div class="os-window-dots" aria-hidden="true">
              <span class="os-dot os-dot--red"></span>
              <span class="os-dot os-dot--yellow"></span>
              <span class="os-dot os-dot--green"></span>
            </div>
            <div class="os-window-bar-title">
              {{ $t("tutorials.confirm_skip.title") }}
            </div>
          </header>
          <div class="confirm-body">
            <p class="confirm-p">{{ $t("tutorials.confirm_skip.message") }}</p>
            <div class="confirm-btns">
              <button
                type="button"
                class="btn-tactile btn-tactile--secondary btn-tactile--sm btn-confirm-flex"
                :disabled="isSubmitting"
                @click.stop="showSkipDialog = false"
              >
                {{ $t("tutorials.confirm_skip.btn_stay") }}
              </button>
              <button
                type="button"
                class="btn-tactile btn-tactile--danger-soft btn-tactile--sm btn-confirm-flex"
                :disabled="isSubmitting"
                @click.stop.prevent="handleConfirmSkip"
              >
                {{ $t("tutorials.confirm_skip.btn_confirm") }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.tutorial-overlay {
  z-index: 2000;
  padding: 10px;
}

.tutorial-window {
  width: 100%;
  max-width: 440px;
  max-height: 94svh;
  animation: cardSlideUp 0.26s cubic-bezier(0.16, 1, 0.3, 1);
}

.tutorial-window-body {
  padding: 10px 12px 12px;
  min-height: min(440px, 68svh);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.tutorial-progress-chip {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.2);
  color: var(--os-window-title-color, #334155);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  line-height: 1.25;
}

.tutorial-progress-chip.is-done {
  background: rgba(22, 163, 74, 0.18);
  color: #15803d;
}

.tutorial-directive-bar {
  padding: 8px 12px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  text-align: center;
  transition:
    background-color 0.16s ease,
    border-color 0.16s ease;
}

.tutorial-directive-bar.is-done {
  background: #f0fdf4;
  border-color: #86efac;
}

.tutorial-directive-bar.is-error {
  background: #fef2f2;
  border-color: #fca5a5;
}

.tutorial-directive-text {
  margin: 0;
  font-family: var(--font-main);
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.32;
  color: #1e293b;
}

.tutorial-directive-bar.is-done .tutorial-directive-text {
  color: #166534;
}

.tutorial-directive-bar.is-error .tutorial-directive-text {
  color: #991b1b;
}

.tutorial-stage-area {
  flex: 1;
  min-height: 270px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* ── PASTA MANILA + POST-IT DE EXPLICAÇÃO ── */
.notes-folder-block {
  display: flex;
  flex-direction: column;
}

.tutorial-concept-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step-dots-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.step-dot-pill {
  flex: 0 0 auto;
  min-width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #64748b;
  font-family: var(--font-main);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    flex-grow 0.16s ease,
    background-color 0.16s ease,
    border-color 0.16s ease,
    color 0.16s ease;
}

.step-dot-pill:disabled {
  opacity: 0.55;
  cursor: default;
}

.step-dot-pill.is-active {
  flex: 1;
  padding: 5px 12px;
  background: #e0f2fe;
  border-color: #0284c7;
  color: #0369a1;
  font-size: 0.86rem;
  font-weight: 700;
}

.step-dot-pill.is-done:not(.is-active) {
  background: #f0fdfa;
  border-color: #5eead4;
  color: #0f766e;
}

.step-dot-indicator {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 0.74rem;
  font-weight: 700;
  background: rgba(148, 163, 184, 0.25);
}

.step-dot-pill.is-active .step-dot-indicator {
  width: 22px;
  height: 22px;
  font-size: 0.82rem;
  background: #0284c7;
  color: #ffffff;
}

.step-dot-pill.is-done .step-dot-indicator {
  background: #0d9488;
  color: #ffffff;
}

.step-dot-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Post-it limpo de apoio (alinhado ao RardiHintPostIt) */
.rardi-postit-card {
  position: relative;
  background-color: var(--note-color, var(--folder-bg));
  background-image: linear-gradient(
    170deg,
    rgba(255, 255, 255, 0.36) 0%,
    rgba(15, 23, 42, 0.03) 100%
  );
  border-radius: 4px;
  border: 1px solid rgba(30, 64, 175, 0.18);
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.1);
  padding: 10px 12px;
}

.postit-card-layout {
  display: flex;
  align-items: center;
  gap: 10px;
}

.postit-diagram-col {
  flex: 0 0 clamp(114px, 34%, 138px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.postit-copy-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.note-card-title {
  margin: 0;
  font-family: var(--font-handwritten);
  font-size: clamp(1.18rem, 4.3vw, 1.38rem);
  font-weight: 700;
  line-height: 1.05;
  color: #1e40af;
}

.note-golden-rule-tag {
  margin: 0;
  padding: 3px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.65);
  border-left: 2.5px solid #1e40af;
  font-family: var(--font-handwritten);
  font-size: clamp(0.95rem, 3.2vw, 1.06rem);
  font-weight: 700;
  line-height: 1.15;
  color: #1e3a8a;
}

.note-short-explanation {
  margin: 0;
  font-family: var(--font-handwritten);
  font-size: clamp(1.06rem, 3.6vw, 1.2rem);
  font-weight: 700;
  line-height: 1.16;
  color: #1e40af;
}

/* ── RODAPÉ DA JANELA ── */
.tutorial-window-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 44px;
  padding-top: 4px;
  border-top: 1px solid #e2e8f0;
}

.footer-left-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-hint-inline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  font-family: var(--font-main);
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;
}

.btn-hint-inline.is-pulsing {
  border-color: #f59e0b;
  background: #fef3c7;
  color: #92400e;
  animation: hintInlinePulse 1.5s infinite ease-in-out;
}

.hint-q {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #e0f2fe;
  color: #0284c7;
  font-size: 0.75rem;
  font-weight: 800;
}

.btn-hint-inline.is-pulsing .hint-q {
  background: #f59e0b;
  color: #ffffff;
}

@keyframes hintInlinePulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.45);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(245, 158, 11, 0);
  }
}

.btn-text-skip {
  background: none;
  border: none;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  color: #64748b;
  text-decoration: underline;
  cursor: pointer;
  padding: 6px 4px;
}

.btn-text-skip:hover {
  color: #334155;
}

.btn-footer-cta {
  min-height: 40px;
  padding: 7px 15px;
  font-size: 0.88rem;
}

.btn-footer-cta.is-ready-pulse {
  animation: ctaReadyPulse 1.8s infinite;
}

.arrow-sym {
  font-size: 0.96rem;
  line-height: 1;
}

/* ── OVERLAY DE ZOOM DA NOTA ── */
.zoomed-note-backdrop {
  z-index: 2200;
  padding: 16px;
}

.zoomed-note-card {
  position: relative;
  width: 100%;
  max-width: 340px;
  background-color: var(--note-color, var(--folder-bg));
  background-image: linear-gradient(
    170deg,
    rgba(255, 255, 255, 0.42) 0%,
    rgba(0, 0, 0, 0.04) 100%
  );
  border-radius: 4px;
  border: 1.5px solid rgba(30, 64, 175, 0.2);
  box-shadow:
    0 22px 44px rgba(0, 0, 0, 0.48),
    0 4px 10px rgba(0, 0, 0, 0.25);
  padding: 20px 18px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  animation: zoomCardFromOrigin 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.zoomed-diagram {
  max-width: 210px;
}

.btn-floating-close-note {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #0f172a;
  color: #f8fafc;
  border: 2px solid #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
  font-size: 0.92rem;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.zoomed-header {
  width: 100%;
  text-align: center;
  border-bottom: 1px dashed rgba(30, 64, 175, 0.25);
  padding-bottom: 6px;
}

.zoomed-title {
  font-family: var(--font-handwritten);
  font-size: 1.38rem;
  font-weight: 700;
  color: #1e40af;
  margin: 0;
}

.zoomed-body {
  font-family: var(--font-handwritten);
  font-size: 1.2rem;
  line-height: 1.24;
  color: #1e40af;
  font-weight: 700;
  text-align: center;
}

.zoomed-text {
  margin: 0;
}

/* ── MODAL DE CONFIRMAÇÃO PARA PULAR ── */
.confirm-skip-modal {
  padding: 16px;
  z-index: 2300;
}

.confirm-box {
  max-width: 340px;
  width: 100%;
}

.confirm-body {
  padding: 16px 18px;
  text-align: center;
}

.confirm-p {
  font-size: 0.84rem;
  color: #334155;
  margin: 0 0 14px 0;
  line-height: 1.4;
}

.confirm-btns {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.btn-confirm-flex {
  flex: 1;
}

@keyframes tabInvitePulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.35);
  }
  50% {
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0);
  }
}

@keyframes ctaReadyPulse {
  0%,
  100% {
    box-shadow:
      0 4px 0 #0f766e,
      0 0 0 0 rgba(20, 184, 166, 0.5);
  }
  50% {
    box-shadow:
      0 4px 0 #0f766e,
      0 0 0 7px rgba(20, 184, 166, 0);
  }
}

@keyframes cardSlideUp {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes zoomCardFromOrigin {
  0% {
    opacity: 0;
    transform: translate(var(--dx, 0px), var(--dy, -120px)) scale(0.25);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.18s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.note-zoom-enter-active,
.note-zoom-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
}

.note-zoom-enter-from,
.note-zoom-leave-to {
  opacity: 0;
}

@media (max-width: 390px) {
  .tutorial-window-body {
    padding: 8px 10px 10px;
    gap: 8px;
  }
  .postit-diagram-col {
    flex: 0 0 104px;
  }
  .rardi-postit-card {
    padding: 8px 10px;
  }
}
</style>
