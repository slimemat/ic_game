<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { characters } from "../../../data/characters";
import { LOBBY_TUTORIAL_STEPS } from "../../../data/lobbyTutorialSteps";
import assistantNeutral from "../../../assets/sprites/assistant_neutral.png";
import assistantExplaining from "../../../assets/sprites/assistant_explaining.png";

const emit = defineEmits(["complete", "highlight-nav"]);

const { t } = useI18n();

const SPRITES = Object.freeze({
  neutral: assistantNeutral,
  explaining: assistantExplaining,
});

const stepIndex = ref(0);

const currentStep = computed(() => LOBBY_TUTORIAL_STEPS[stepIndex.value]);
const isFirst = computed(() => stepIndex.value === 0);
const isLast = computed(
  () => stepIndex.value === LOBBY_TUTORIAL_STEPS.length - 1,
);

const assistantName = computed(() => t("story.characters.assistant"));
const assistantAvatar = computed(
  () => SPRITES[currentStep.value.emotion] ?? SPRITES.neutral,
);
const bubbleStyle = computed(() => ({
  "--char-color": characters.assistant?.color || "#2b6cb0",
}));

watch(
  currentStep,
  (step) => {
    emit("highlight-nav", Boolean(step?.highlightNav));
  },
  { immediate: true },
);

function nextStep() {
  if (isLast.value) {
    finish();
    return;
  }
  stepIndex.value += 1;
}

function prevStep() {
  if (!isFirst.value) {
    stepIndex.value -= 1;
  }
}

function finish() {
  emit("highlight-nav", false);
  emit("complete");
}

function handleKeydown(event) {
  if (event.key === "Escape") {
    finish();
  } else if (event.key === "ArrowRight") {
    nextStep();
  } else if (event.key === "ArrowLeft") {
    prevStep();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  emit("highlight-nav", false);
});
</script>

<template>
  <div
    class="lobby-tutorial-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('hub.tutorial.dialog_label')"
    @click.self="nextStep"
  >
    <div
      class="tutorial-stage"
      :class="`is-pos-${currentStep.position}`"
      :style="bubbleStyle"
    >
      <article class="notebook-paper tutorial-bubble">
        <div class="avatar-container">
          <Transition name="avatar-pop" mode="out-in">
            <img
              :key="currentStep.emotion"
              :src="assistantAvatar"
              :alt="assistantName"
              class="avatar-icon"
            />
          </Transition>
        </div>

        <header class="bubble-header">
          <span class="sender-name">{{ assistantName }}</span>
          <span class="step-counter">
            {{
              $t("hub.tutorial.step_counter", {
                current: stepIndex + 1,
                total: LOBBY_TUTORIAL_STEPS.length,
              })
            }}
          </span>
        </header>

        <Transition name="step-fade" mode="out-in">
          <div :key="currentStep.id" class="bubble-body">
            <h2 class="step-title">{{ $t(currentStep.titleKey) }}</h2>
            <p class="step-text">{{ $t(currentStep.bodyKey) }}</p>
          </div>
        </Transition>

        <footer class="bubble-footer">
          <button type="button" class="btn-skip" @click="finish">
            {{ $t("hub.tutorial.btn_skip") }}
          </button>

          <div class="nav-actions">
            <button
              v-if="!isFirst"
              type="button"
              class="btn-secondary"
              @click="prevStep"
            >
              {{ $t("hub.tutorial.btn_prev") }}
            </button>
            <button type="button" class="btn-primary" @click="nextStep">
              {{
                isLast
                  ? $t("hub.tutorial.btn_finish")
                  : $t("hub.tutorial.btn_next")
              }}
            </button>
          </div>
        </footer>
      </article>
    </div>
  </div>
</template>

<style scoped>
.lobby-tutorial-backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  padding: 0 16px;
  background: rgba(15, 23, 42, 0.44);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.tutorial-stage {
  position: absolute;
  left: 50%;
  width: min(440px, calc(100% - 32px));
  transition:
    top 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
}

.tutorial-stage.is-pos-top {
  top: calc(env(safe-area-inset-top) + 178px);
  transform: translate(-50%, 0);
}

.tutorial-stage.is-pos-center {
  top: 50%;
  transform: translate(-50%, -50%);
}

.tutorial-stage.is-pos-bottom {
  top: calc(100% - 104px - env(safe-area-inset-bottom));
  transform: translate(-50%, -100%);
}

/* Mesmo estilo de papel pautado das mensagens em StoryMode.vue */
.notebook-paper {
  background-color: #fcfcfc;
  background-image: linear-gradient(
    transparent,
    transparent 27px,
    rgba(200, 200, 200, 0.4) 27px,
    rgba(200, 200, 200, 0.4) 28px
  );
  background-size: 100% 28px;
  border-left: 4px solid var(--char-color, #2b6cb0);
  border-radius: 10px;
  border-bottom-left-radius: 2px;
  box-shadow:
    0 18px 40px rgba(15, 23, 42, 0.34),
    0 2px 8px rgba(15, 23, 42, 0.16);
  color: #333;
}

.tutorial-bubble {
  position: relative;
  margin-left: 16px;
  padding: 14px 18px 14px 22px;
  text-align: left;
}

.avatar-container {
  float: left;
  width: 64px;
  height: 64px;
  margin-top: -24px;
  margin-left: -34px;
  margin-right: 10px;
}

.avatar-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.bubble-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.sender-name {
  font-weight: 900;
  font-size: 0.92rem;
  color: var(--char-color, #2b6cb0);
}

.step-counter {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  background: rgba(15, 23, 42, 0.06);
  padding: 2px 8px;
  border-radius: 999px;
}

.bubble-body {
  clear: right;
  min-height: 76px;
}

.step-title {
  margin: 0 0 4px;
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
}

.step-text {
  margin: 0;
  font-family: "consolas", "Courier New", monospace;
  font-size: 1.1rem;
  line-height: 26px;
  color: #334155;
}

.bubble-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px dashed rgba(148, 163, 184, 0.45);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-skip,
.btn-secondary,
.btn-primary {
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}

.btn-skip {
  padding: 6px 8px;
  background: transparent;
  border: none;
  color: #64748b;
}

.btn-skip:hover {
  color: #0f172a;
}

.btn-secondary {
  padding: 7px 12px;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #334155;
}

.btn-secondary:hover {
  background: #e2e8f0;
}

.btn-primary {
  padding: 7px 14px;
  background: var(--char-color, #2b6cb0);
  border: 1px solid transparent;
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(43, 108, 176, 0.28);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 5px 14px rgba(43, 108, 176, 0.36);
}

/* Transições do avatar e do conteúdo do passo */
.avatar-pop-enter-active,
.avatar-pop-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.avatar-pop-enter-from {
  opacity: 0;
  transform: scale(0.85) translateY(4px);
}

.avatar-pop-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

.step-fade-enter-active,
.step-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.step-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.step-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 480px) {
  .avatar-container {
    width: 54px;
    height: 54px;
    margin-left: -28px;
  }

  .tutorial-stage.is-pos-top {
    top: calc(env(safe-area-inset-top) + 162px);
  }
}
</style>
