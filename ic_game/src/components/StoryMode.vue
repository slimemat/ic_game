<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import { scenes } from "../data/dialogues";
import { resolveChoiceBadges } from "../data/dialogues/choiceBadges";
import { STORY_STAGES } from "../game/data/progressionConfig";
import { characters } from "../data/characters";
import { useGameSessionStore } from "../stores/gameSession";
import { useStoryStore } from "../stores/story";
import { useSettingsStore } from "../stores/settings";
import { useChatEffects } from "../composables/useChatEffects";
import AudioManager from "../game/managers/AudioManager";
import PauseModal from "./ui/PauseModal.vue";
import PauseButton from "./ui/PauseButton.vue";
import AppIcon from "./ui/AppIcon.vue";
import LobbyBackdrop from "./ui/lobby/LobbyBackdrop.vue";
import ChatHeader from "./story/ChatHeader.vue";
import ChatSystemNotice from "./story/ChatSystemNotice.vue";
import StickyNotesCarousel from "./story/StickyNotesCarousel.vue";
import ColorSymbolsPreview from "./story/ColorSymbolsPreview.vue";
import IncomingCallWidget from "./story/IncomingCallWidget.vue";
import WorkdayClockBeat from "./story/WorkdayClockBeat.vue";
import WorkdayTransitionOverlay from "./story/WorkdayTransitionOverlay.vue";
import { resolveChatBackdropTheme } from "../game/data/lobbyThemes";
import { getUiTheme } from "../game/data/uiThemes";
import { WORKDAY_PRE_START_MINUTES } from "../game/logic/workdayClock";
import spritepaintImg from "../assets/images/spritepaint.png";

/**
 * StoryMode: tela de diálogo estilo chat, genérica e reutilizável.
 * Usada na abertura do Modo História e em briefings antes de desafios.
 *
 * Props:
 *   sceneId     – id da cena em src/data/dialogues/index.js
 *   interactive – false = só pano de fundo (sem reproduzir a cena nem pausa);
 *                 usado quando o Painel de Chamados é restaurado de um save
 *
 * Eventos:
 *   finished – a cena chegou ao fim (next: null)
 *   quit     – o jogador escolheu sair pelo menu de pausa
 *
 * O componente não sabe o que vem depois: quem decide é o pai.
 * Cada tipo de nó (message | presence | notes) tem seu próprio handler;
 * o esquema dos nós está documentado em src/data/dialogues/index.js.
 */
const props = defineProps({
  sceneId: { type: String, required: true },
  interactive: { type: Boolean, default: true },
});
const emit = defineEmits(["finished", "quit"]);

const PRESENCE_DELAY_MS = 900;
const TYPING_DELAY_MS = 1500;
const CHOICE_DELAY_MS = 500;

const DIALOGUE_WIDGETS = Object.freeze({
  color_symbols_preview: ColorSymbolsPreview,
  incoming_call: IncomingCallWidget,
});

const { t, tm, locale } = useI18n();
const session = useGameSessionStore();
const story = useStoryStore();
const settings = useSettingsStore();
const {
  isShaking,
  activeEffectIds,
  apply: applyEffects,
  stopAll: stopEffects,
} = useChatEffects();

const chatContainer = ref(null);
const chatLog = ref([]);

const scene = computed(() => scenes[props.sceneId]);
const i18nKey = (id) => `story.scenes.${props.sceneId}.${id}`;

// Todas as chaves de story.variables viram variáveis de interpolação
// automaticamente: para criar uma nova, basta adicioná-la no pt-BR.json.
const storyVariables = computed(() => {
  const vars = Object.fromEntries(
    Object.keys(tm("story.variables")).map((key) => [
      key,
      t(`story.variables.${key}`),
    ]),
  );
  // Nome do estagiário; se ainda não foi definido, usa o nome da empresa
  vars.playerName = session.playerName || vars.companyName;
  return vars;
});

const charName = (char) => t(`story.characters.${char}`, storyVariables.value);

const currentNodeId = ref(null);
const currentDialogue = computed(() =>
  currentNodeId.value && scene.value
    ? scene.value.nodes[currentNodeId.value]
    : null,
);

const isTyping = ref(false);
const typingChar = ref("");
const typingName = ref("");
let typingTimeout = null;
let choiceTimeout = null;
let presenceTimeout = null;
let transitionTimeout = null;
let clearChatTimeout = null;
const pendingChoiceNextId = ref(null);
const isFading = ref(false);
const transitionText = ref("");
const chatDayTransition = ref(null);
const pendingTransitionNode = ref(null);
const activeParticipantIds = ref([]);
const showInitialClockBeat = ref(
  props.sceneId === "intro" && props.interactive,
);
const isIntroTimelapseActive = ref(false);
const introCloudSpeed = computed(() =>
  showInitialClockBeat.value && isIntroTimelapseActive.value && !story.isPaused
    ? 3
    : 1,
);

const isPlaceholder = computed(
  () => currentDialogue.value?.type === "placeholder",
);

const currentStageNumber = computed(() => {
  const stage =
    STORY_STAGES.find(
      (s) =>
        s.introCutsceneId === props.sceneId ||
        s.postStageCutsceneId === props.sceneId,
    ) || story.currentStage;
  return stage?.stageNumber || 2;
});

/** Permite que nós específicos de diálogo sobrescrevam o header dinamicamente. */
const activeHeaderOverride = ref(null);

function addParticipant(id) {
  if (!id || activeParticipantIds.value.includes(id)) return;
  activeParticipantIds.value = [...activeParticipantIds.value, id];
}

function removeParticipant(id) {
  if (!id) return;
  activeParticipantIds.value = activeParticipantIds.value.filter(
    (item) => item !== id,
  );
}

// ── Header de grupo (chamado atual + participantes derivados da cena) ─────
const headerInfo = computed(() => {
  const override = activeHeaderOverride.value;
  if (override === false) return null;

  const isObjOverride = Boolean(override && typeof override === "object");
  if (!isObjOverride && !scene.value?.header) return null;

  const stage =
    STORY_STAGES.find((s) => s.postStageCutsceneId === props.sceneId) ||
    story.currentStage;

  const baseIds =
    activeParticipantIds.value.length > 0
      ? activeParticipantIds.value
      : isObjOverride && Array.isArray(override.participants)
        ? override.participants
        : [];

  const participantsList = baseIds
    .map(charName)
    .concat(t("story.chat.participants_you"));

  const baseEyebrow = isObjOverride
    ? override.eyebrowKey
      ? t(override.eyebrowKey, storyVariables.value)
      : override.eyebrow || ""
    : props.sceneId === "intro"
      ? t("hub.story.prologue_eyebrow")
      : t("story.chat.header_chapter_eyebrow", { chapter: 1 });

  const clockBadge = t("story.workday.clock_badge", {
    day: story.currentDay,
    time: story.formattedWorkdayTime,
  });

  const eyebrow = baseEyebrow ? `${baseEyebrow} · ${clockBadge}` : clockBadge;

  const title = isObjOverride
    ? override.titleKey
      ? t(override.titleKey, storyVariables.value)
      : override.title || ""
    : t("story.chat.stage_short_title", {
        num: String(stage?.stageNumber || 1).padStart(2, "0"),
      });

  return {
    avatarImg: isObjOverride ? override.avatarImg || null : null,
    variant: isObjOverride ? override.variant || "default" : "default",
    eyebrow,
    title,
    participants:
      (isObjOverride && override.participantsText) ||
      new Intl.ListFormat(locale.value, {
        style: "long",
        type: "conjunction",
      }).format(participantsList),
  };
});

const chatBackdropTheme = computed(() => {
  if (headerInfo.value?.variant === "bot") {
    return resolveChatBackdropTheme(
      "bot",
      currentStageNumber.value,
      story.storyDecisions,
    );
  }
  const activeTheme = getUiTheme(settings.uiThemeId);
  if (activeTheme.backdropOverride) {
    return activeTheme.backdropOverride;
  }
  return resolveChatBackdropTheme(
    headerInfo.value?.variant,
    currentStageNumber.value,
    story.storyDecisions,
  );
});

// ── Sprites (com fallback para <personagem>_neutral.png) ──────────────────
const sprites = import.meta.glob("../assets/sprites/*.png", {
  eager: true,
  import: "default",
});

function getSpriteUrl(char, emotion) {
  return (
    sprites[`../assets/sprites/${char}_${emotion || "neutral"}.png`] ??
    sprites[`../assets/sprites/${char}_neutral.png`]
  );
}

// ── Cor do personagem via CSS variable ────────────────────────────────────
function charStyle(char) {
  return { "--char-color": characters[char]?.color ?? "#555" };
}

function scrollToBottom() {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
    }
  });
}

function pushLog(entry) {
  chatLog.value.push({ id: Date.now() + Math.random(), ...entry });
  scrollToBottom();
}

// ── Handlers por tipo de nó ───────────────────────────────────────────────

/** Fala de personagem: mostra "digitando..." e depois a mensagem. */
function playMessage(node, nodeId) {
  addParticipant(node.speaker);
  isTyping.value = true;
  typingChar.value = node.speaker;
  typingName.value = charName(node.speaker);

  scrollToBottom();

  // Inicia som da máquina de escrever em loop
  AudioManager.play("keyboard_sfx", { loop: true, volume: 0.5 });

  typingTimeout = setTimeout(() => {
    commitMessage(nodeId);
  }, TYPING_DELAY_MS);
}

/** Aviso centralizado "<nome> entrou/saiu do chat"; avança sozinho. */
function playPresence(node) {
  // Ao entrar/sair alguém, efeitos pendentes (ex.: telefone tocando) param
  stopEffects();
  if (node.action === "leave") {
    removeParticipant(node.char);
  } else {
    addParticipant(node.char);
  }

  const messageKey = node.action === "leave" ? "left" : "joined";
  pushLog({
    kind: "presence",
    variant: node.action === "leave" ? "leave" : "join",
    text: t(`story.chat.${messageKey}`, { name: charName(node.char) }),
  });

  presenceTimeout = setTimeout(() => {
    processNode(node.next);
  }, PRESENCE_DELAY_MS);
}

/** Carrossel de post-its; o jogador segue pelo botão Continuar. */
function playNotes(node) {
  AudioManager.play("message_neutral", { volume: 1.0 });
  pushLog({
    kind: "notes",
    title: t("story.chat.notes_title", storyVariables.value),
    notes: node.notes.map((noteId) =>
      t(i18nKey(`notes.${noteId}`), storyVariables.value),
    ),
  });
}

function playBranch(node) {
  const nextNodeId = node.branch({
    stars: story.lastStageStars,
    story,
  });
  processNode(nextNodeId);
}

function playTransition(node) {
  if (node.showDaySummary && story.dailyLog.length > 0) {
    pendingTransitionNode.value = node;
    chatDayTransition.value = story.buildCurrentDayTransitionPayload(
      node.targetDay,
    );
    return;
  }

  node.onTransition?.({ story });
  transitionText.value = node.overlayTextKey
    ? t(node.overlayTextKey, storyVariables.value)
    : "";
  isFading.value = true;
  applyEffects(node.effects);

  if (node.clearChat) {
    clearChatTimeout = setTimeout(() => {
      chatLog.value = [];
    }, 450);
  }

  const duration = node.duration || 1600;
  transitionTimeout = setTimeout(() => {
    isFading.value = false;
    transitionText.value = "";
    processNode(node.next);
  }, duration);
}

function completeChatDayTransition(perception) {
  const node = pendingTransitionNode.value;
  const payload = chatDayTransition.value;
  pendingTransitionNode.value = null;
  chatDayTransition.value = null;

  if (node?.clearChat) {
    chatLog.value = [];
  }
  if (payload) {
    story.commitDayRollover(payload.toDay, perception);
  } else {
    node?.onTransition?.({ story });
  }
  processNode(node?.next ?? null);
}

function playPlaceholder(node) {
  isTyping.value = false;
  scrollToBottom();
}

/** Fala interrompida: mostra "digitando..." sem enviar mensagem e segue para o próximo nó. */
function playTyping(node) {
  isTyping.value = true;
  typingChar.value = node.speaker;
  typingName.value = charName(node.speaker);

  scrollToBottom();
  AudioManager.play("keyboard_sfx", { loop: true, volume: 0.5 });

  typingTimeout = setTimeout(() => {
    finishFakeTyping(node);
  }, node.duration ?? TYPING_DELAY_MS);
}

function finishFakeTyping(node) {
  if (!isTyping.value) return;
  clearTimeout(typingTimeout);
  isTyping.value = false;
  AudioManager.stop("keyboard_sfx");
  processNode(node?.next ?? null);
}

const nodeHandlers = {
  message: playMessage,
  typing: playTyping,
  presence: playPresence,
  branch: playBranch,
  transition: playTransition,
  placeholder: playPlaceholder,
  notes: playNotes,
};

function processNode(nodeId) {
  stopEffects();
  clearTimeout(choiceTimeout);
  clearTimeout(presenceTimeout);
  pendingChoiceNextId.value = null;

  // next: null → fim da cena
  if (nodeId === null || nodeId === undefined) {
    currentNodeId.value = null;
    emit("finished");
    return;
  }

  currentNodeId.value = nodeId;
  const node = scene.value.nodes[nodeId];
  if (node && node.header !== undefined) {
    activeHeaderOverride.value = node.header;
  }
  const handler = nodeHandlers[node.type ?? "message"];

  if (!handler) {
    console.warn(`[StoryMode] Tipo de nó "${node.type}" desconhecido.`);
    processNode(node.next ?? null);
    return;
  }
  handler(node, nodeId);
}

function commitMessage(nodeId) {
  if (!isTyping.value) return;

  clearTimeout(typingTimeout);
  isTyping.value = false;

  // Interrompe o typing e toca a notificação
  AudioManager.stop("keyboard_sfx");
  AudioManager.play("message_neutral", { volume: 1.0 });

  const node = scene.value.nodes[nodeId];

  pushLog({
    kind: "npc",
    char: node.speaker,
    emotion: node.emotion,
    name: typingName.value,
    forwarded: Boolean(node.forwarded),
    widget: node.widgetStandalone ? null : node.widget || null,
    text: t(i18nKey(nodeId), storyVariables.value),
  });

  if (node.widgetStandalone && node.widget) {
    pushLog({
      kind: "widget",
      widget: node.widget,
    });
  }

  // Efeitos de cena declarados no nó (som, tremida, vibração)
  applyEffects(node.effects);
}

function skipTyping() {
  if (isTyping.value && currentNodeId.value) {
    const node = scene.value?.nodes?.[currentNodeId.value];
    if (node?.type === "typing") {
      finishFakeTyping(node);
      return;
    }
    commitMessage(currentNodeId.value);
  }
}

function handleChoice(choice) {
  AudioManager.play("reply_sfx", { volume: 1.0 });
  choice.onSelect?.({ story, settings });

  pushLog({
    kind: "player",
    text: t(i18nKey(choice.replyId || choice.id), storyVariables.value),
  });

  currentNodeId.value = null;
  pendingChoiceNextId.value = choice.next;

  choiceTimeout = setTimeout(() => {
    const nextId = pendingChoiceNextId.value;
    pendingChoiceNextId.value = null;
    processNode(nextId);
  }, CHOICE_DELAY_MS);
}

const hasNextNode = computed(
  () =>
    currentDialogue.value?.next !== null &&
    currentDialogue.value?.next !== undefined,
);

const canClickChatToAdvance = computed(() => {
  if (!props.interactive || story.isPaused || isFading.value) return false;
  if (isTyping.value || pendingChoiceNextId.value !== null) return true;
  if (!currentDialogue.value) return false;
  if (currentDialogue.value.type === "presence") return true;

  return (
    !currentDialogue.value.choices &&
    currentDialogue.value.type !== "transition" &&
    currentDialogue.value.type !== "placeholder" &&
    hasNextNode.value
  );
});

function handleNext() {
  if (isTyping.value) {
    skipTyping();
    return;
  }
  processNode(currentDialogue.value?.next ?? null);
}

function handleChatAreaClick() {
  if (!props.interactive || story.isPaused || isFading.value) return;

  if (isTyping.value) {
    skipTyping();
    return;
  }

  if (pendingChoiceNextId.value !== null) {
    processNode(pendingChoiceNextId.value);
    return;
  }

  if (currentDialogue.value?.type === "presence") {
    processNode(currentDialogue.value.next);
    return;
  }

  if (
    currentDialogue.value &&
    !currentDialogue.value.choices &&
    currentDialogue.value.type !== "transition" &&
    currentDialogue.value.type !== "placeholder" &&
    hasNextNode.value
  ) {
    handleNext();
  }
}

// Mantém a área de resposta visível durante a digitação para evitar saltos de layout
const showReplyArea = computed(
  () =>
    currentDialogue.value &&
    currentDialogue.value.type !== "presence" &&
    currentDialogue.value.type !== "branch" &&
    currentDialogue.value.type !== "transition" &&
    currentDialogue.value.type !== "placeholder",
);

const hasActiveChoices = computed(
  () =>
    Boolean(showReplyArea.value) &&
    !isTyping.value &&
    Boolean(currentDialogue.value?.choices?.length),
);

watch(hasActiveChoices, (active) => {
  if (active) scrollToBottom();
});

function beginIntroDialogue() {
  if (!showInitialClockBeat.value) return;
  showInitialClockBeat.value = false;
  isIntroTimelapseActive.value = false;
  if (scene.value && props.interactive) {
    processNode(scene.value.start);
  }
}

onMounted(() => {
  if (!props.interactive) return;
  story.setPaused(false);

  if (!scene.value) {
    console.warn(`[StoryMode] Cena "${props.sceneId}" não encontrada.`);
    emit("finished");
    return;
  }
  if (showInitialClockBeat.value) return;
  processNode(scene.value.start);
});

// Evita timers órfãos se o jogador sair no meio da cena
onUnmounted(() => {
  clearTimeout(typingTimeout);
  clearTimeout(choiceTimeout);
  clearTimeout(presenceTimeout);
  clearTimeout(transitionTimeout);
  clearTimeout(clearChatTimeout);
  AudioManager.stop("keyboard_sfx");
  stopEffects();
});
</script>

<template>
  <div
    class="story-mode-container"
    :class="{
      'anim-screen-shake': isShaking,
      'is-night-mode': headerInfo?.variant === 'bot',
    }"
  >
    <LobbyBackdrop
      :theme="chatBackdropTheme"
      :cloudSpeed="introCloudSpeed"
      :blurred="interactive && !showInitialClockBeat"
    />

    <template v-if="interactive">
      <PauseButton class="pause-btn-fixed" @click="story.setPaused(true)" />

      <PauseModal
        :isOpen="story.isPaused"
        :clockDay="story.currentDay"
        :clockTime="story.formattedWorkdayTime"
        :clockPeriod="story.workdayPeriod"
        @resume="story.setPaused(false)"
        @quit="
          story.setPaused(false);
          emit('quit');
        "
        :showRestart="false"
      />
    </template>

    <WorkdayClockBeat
      v-if="showInitialClockBeat"
      :day="story.currentDay"
      :fromMinutes="WORKDAY_PRE_START_MINUTES"
      :minutes="story.workdayClock.minutesOfDay"
      :period="story.workdayPeriod"
      :paused="story.isPaused"
      @timelapse-state="(active) => (isIntroTimelapseActive = active)"
      @complete="beginIntroDialogue"
    />

    <ChatHeader
      v-if="interactive && !showInitialClockBeat && headerInfo"
      :eyebrow="headerInfo.eyebrow"
      :title="headerInfo.title"
      :participants="headerInfo.participants"
      :avatarImg="headerInfo.avatarImg"
      :variant="headerInfo.variant"
    />

    <div
      v-show="!showInitialClockBeat"
      class="chat-history"
      :class="{
        'has-header': interactive && headerInfo,
        'is-clickable': canClickChatToAdvance,
        'has-floating-choices': hasActiveChoices,
      }"
      ref="chatContainer"
      @click="handleChatAreaClick"
    >
      <ChatSystemNotice v-if="scene?.systemMessage" class="system-intro">
        {{ $t(i18nKey("_system")) }}
      </ChatSystemNotice>

      <template v-for="msg in chatLog" :key="msg.id">
        <!-- Aviso de presença (entrou / saiu do chat) -->
        <ChatSystemNotice
          v-if="msg.kind === 'presence'"
          :variant="msg.variant"
          class="anim-fade-in"
        >
          {{ msg.text }}
        </ChatSystemNotice>

        <!-- Post-its -->
        <div v-else-if="msg.kind === 'notes'" class="anim-slide-up notes-row">
          <StickyNotesCarousel :title="msg.title" :notes="msg.notes" />
        </div>

        <!-- Widget fora do balão de fala -->
        <div
          v-else-if="msg.kind === 'widget'"
          class="anim-slide-up standalone-widget-row"
        >
          <component
            :is="DIALOGUE_WIDGETS[msg.widget]"
            v-if="msg.widget && DIALOGUE_WIDGETS[msg.widget]"
            :is-active="activeEffectIds.includes('phoneRing')"
          />
        </div>

        <!-- Mensagens -->
        <div
          v-else
          class="message-row anim-fade-in"
          :class="msg.kind === 'player' ? 'player-row' : 'npc-row'"
        >
          <template v-if="msg.kind === 'npc'">
            <div
              class="message-bubble notebook-paper npc-bubble"
              :class="{ 'is-forwarded': msg.forwarded }"
              :style="charStyle(msg.char)"
            >
              <div class="avatar-container anim-bounce">
                <img
                  :src="getSpriteUrl(msg.char, msg.emotion)"
                  class="avatar-icon"
                  :alt="msg.char"
                />
              </div>

              <span class="sender-name">{{ msg.name }}</span>
              <span v-if="msg.forwarded" class="forwarded-label">
                ↪ {{ $t("story.chat.forwarded") }}
              </span>
              <div class="text-content">{{ msg.text }}</div>
              <component
                :is="DIALOGUE_WIDGETS[msg.widget]"
                v-if="msg.widget && DIALOGUE_WIDGETS[msg.widget]"
                :is-active="activeEffectIds.includes('phoneRing')"
              />
            </div>
          </template>

          <template v-else>
            <div class="message-bubble notebook-paper player-bubble">
              <div class="text-content">{{ msg.text }}</div>
            </div>
          </template>
        </div>
      </template>

      <!-- Card Placeholder de Fase em Desenvolvimento -->
      <div v-if="isPlaceholder" class="placeholder-stage-wrap anim-slide-up">
        <div class="placeholder-card notebook-paper">
          <div class="placeholder-badge">
            {{
              $t("story.chat.placeholder_title", { stage: currentStageNumber })
            }}
          </div>
          <div class="placeholder-img-wrap">
            <img
              :src="spritepaintImg"
              alt="Placeholder"
              class="placeholder-sprite"
            />
          </div>
          <p class="placeholder-desc">
            {{ $t("story.chat.placeholder_desc") }}
          </p>
          <button
            class="reply-btn notebook-paper btn-continue"
            @click="handleNext"
          >
            {{ $t("story.chat.placeholder_btn") }} ➔
          </button>
        </div>
      </div>

      <!-- Indicador de Digitação -->
      <div v-if="isTyping" class="message-row npc-row anim-fade-in">
        <div
          class="message-bubble notebook-paper npc-bubble"
          :style="charStyle(typingChar)"
        >
          <span class="sender-name">{{ typingName }}</span>

          <div class="typing-indicator">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
    </div>

    <!-- OVERLAY DE TRANSIÇÃO (FADE OUT) -->
    <div class="screen-fade-overlay" :class="{ 'is-faded': isFading }">
      <span v-if="transitionText" class="transition-title anim-title-pop">
        {{ transitionText }}
      </span>
    </div>

    <WorkdayTransitionOverlay
      v-if="chatDayTransition"
      :transition="chatDayTransition"
      @complete="completeChatDayTransition"
    />

    <!-- OPÇÕES FLUTUANTES ACIMA DO RODAPÉ (evita clique acidental no lugar do Continuar) -->
    <div v-if="hasActiveChoices" class="floating-choices-overlay">
      <div class="floating-choices-stack">
        <button
          v-for="choice in currentDialogue.choices"
          :key="choice.id"
          class="reply-btn notebook-paper floating-choice-btn anim-slide-up"
          :class="{
            'is-challenge-choice': choice.badges?.includes('challenge'),
          }"
          @click="handleChoice(choice)"
        >
          <span class="choice-label">
            {{ $t(i18nKey(choice.id), storyVariables) }}
          </span>
          <span v-if="resolveChoiceBadges(choice).length" class="choice-badges">
            <span
              v-for="badge in resolveChoiceBadges(choice)"
              :key="badge.id"
              class="choice-badge"
              :class="badge.toneClass"
            >
              <AppIcon v-if="badge.icon" :name="badge.icon" :size="14" />
              <span>{{ $t(badge.labelKey) }}</span>
            </span>
          </span>
        </button>
      </div>
    </div>

    <!-- ÁREA DE INPUT / OPÇÕES -->
    <div class="reply-area" v-if="showReplyArea && !showInitialClockBeat">
      <p v-if="hasActiveChoices" class="reply-placeholder-hint">
        {{ $t("story.chat.select_choice_hint") }}
      </p>
      <button
        v-else
        class="reply-btn notebook-paper btn-continue anim-slide-up"
        :class="{
          'is-typing': isTyping,
          'is-finish': !isTyping && !hasNextNode,
        }"
        @click="handleNext"
      >
        <template v-if="isTyping">
          {{ $t("story.chat.btn_typing") }}
        </template>
        <template v-else-if="hasNextNode">
          {{ $t("story.chat.btn_next_message") }} ➔
        </template>
        <template v-else> {{ $t("global.buttons.continue") }} ➔ </template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.screen-fade-overlay {
  position: absolute;
  inset: 0;
  background-color: #000;
  opacity: 0;
  pointer-events: none;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.5s ease-in-out;
}

.transition-title {
  color: #fef08a;
  font-size: clamp(2rem, 8vw, 3.2rem);
  font-weight: 900;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  text-shadow: 0 4px 16px rgba(0, 0, 0, 0.8);
  font-family: var(--font-main);
}

.anim-title-pop {
  animation: title-pop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes title-pop {
  from {
    opacity: 0;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.placeholder-stage-wrap {
  width: 100%;
  display: flex;
  justify-content: center;
  margin: auto 0;
  padding: 1rem 0;
}

.placeholder-card {
  width: 90%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 1.5rem;
  border-radius: 8px;
  gap: 1rem;
}

.placeholder-badge {
  font-weight: bold;
  font-size: 1.1rem;
  color: #2b6cb0;
  letter-spacing: 0.05em;
}

.placeholder-img-wrap {
  width: 96px;
  height: 96px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
}

.placeholder-sprite {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

.placeholder-desc {
  font-size: 0.95rem;
  color: #555;
  margin: 0;
  line-height: 1.4;
}

.screen-fade-overlay.is-faded {
  opacity: 1;
  pointer-events: auto;
}

.story-mode-container {
  --chat-font-size: 1.2rem;
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--chat-bg-fallback, #bae6fd);
  position: relative;
  overflow: hidden;
  font-family: "consolas", "Courier New", monospace;
}

.pause-btn-fixed {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 100;
}

.chat-history {
  position: relative;
  z-index: 1;
  flex-grow: 1;
  padding: 5rem 1rem 1rem 1rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  scroll-behavior: smooth;
}

/* Com header, o espaço do botão de pausa já está reservado nele */
.chat-history.has-header {
  padding-top: 1.5rem;
}

.chat-history.has-floating-choices {
  padding-bottom: 2.2rem;
}

.chat-history.is-clickable {
  cursor: pointer;
  user-select: none;
}

.system-intro {
  margin-bottom: 1rem;
}

.notes-row,
.standalone-widget-row {
  display: flex;
  justify-content: center;
  width: 100%;
}

.message-row {
  display: flex;
  width: 100%;
  align-items: flex-end;
}
.npc-row {
  justify-content: flex-start;
}
.player-row {
  justify-content: flex-end;
}

/* ── AVATAR FLUTUANTE SOBREPOSTO ── */
.avatar-container {
  float: left;
  width: 65px;
  height: 65px;
  margin-top: -15px;
  margin-left: -25px;
  margin-right: 15px;
  margin-bottom: 5px;
  background-color: var(--chat-avatar-bg, #fff);
  border-radius: 8px;
  border: 2px solid var(--chat-avatar-border, #ccc);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  position: relative;
  z-index: 2;
}

.avatar-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

/* ── BALÕES DE TEXTO ── */
.notebook-paper {
  background-color: var(--chat-bubble-bg, #fcfcfc);
  background-image: linear-gradient(
    transparent,
    transparent 27px,
    var(--chat-bubble-line, rgba(200, 200, 200, 0.4)) 27px,
    var(--chat-bubble-line, rgba(200, 200, 200, 0.4)) 28px
  );
  background-size: 100% 28px;
  border-left: 3px solid rgba(200, 200, 200, 0.5);
  border-radius: 6px;
  box-shadow: 2px 4px 10px rgba(0, 0, 0, 0.16);
  color: var(--chat-bubble-text, #333);
}

.message-bubble {
  max-width: 90%;
  padding: 10px 15px;
  line-height: 28px;
  font-size: var(--chat-font-size);
  text-align: left;
}

.message-bubble::after {
  content: "";
  display: table;
  clear: both;
}

/* A cor do personagem chega pela CSS variable --char-color (via :style) */
.npc-bubble {
  margin-left: 20px;
  border-bottom-left-radius: 0;
  border-left-color: var(--char-color, #888);
}

.player-bubble {
  border-bottom-right-radius: 0;
  background-color: var(--chat-player-bg, #f0f7f0);
  border-left: 3px solid var(--chat-player-border, rgba(80, 200, 80, 0.6));
}

/* Mensagem encaminhada (relida/citada por outro personagem) */
.is-forwarded {
  background-color: var(--chat-forwarded-bg, #f7f4ee);
  border-left-style: dashed;
}

.forwarded-label {
  display: block;
  font-size: 0.75rem;
  font-style: italic;
  line-height: 1.4;
  color: var(--chat-forwarded-label, #888);
}

/* ── NOMES ── */
.sender-name {
  font-weight: 900;
  font-size: 0.9rem;
  display: block;
  margin-bottom: 2px;
  line-height: 1.2;
  color: var(--char-color, #555);
}

:global([data-ui-theme="tech-no-logic"]) .sender-name {
  color: color-mix(in srgb, var(--char-color, #94a3b8) 60%, #ffffff);
}

.text-content {
  font-family: "consolas", "Courier New", monospace;
  display: block;
}

/* ── INDICADOR DE DIGITAÇÃO ── */
.typing-indicator {
  display: flex;
  gap: 6px;
  align-items: center;
  height: 28px;
  padding: 0 5px;
}
.typing-indicator span {
  width: 8px;
  height: 8px;
  background-color: currentColor;
  border-radius: 50%;
  animation: typing-bounce 1.4s infinite ease-in-out both;
  opacity: 0.6;
}
.typing-indicator span:nth-child(1) {
  animation-delay: -0.32s;
}
.typing-indicator span:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes typing-bounce {
  0%,
  80%,
  100% {
    transform: scale(0);
  }
  40% {
    transform: scale(1);
  }
}

/* ── ÁREA DE ESCOLHAS ── */
.floating-choices-overlay {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  margin-top: -28px;
  padding: 32px 1rem 0.75rem;
  background: var(
    --chat-choices-fade,
    linear-gradient(
      to top,
      rgba(224, 242, 254, 0.88) 0%,
      rgba(224, 242, 254, 0.56) 62%,
      rgba(224, 242, 254, 0) 100%
    )
  );
  pointer-events: none;
}

.is-night-mode .floating-choices-overlay {
  background: linear-gradient(
    to top,
    rgba(30, 27, 75, 0.9) 0%,
    rgba(30, 27, 75, 0.58) 62%,
    rgba(30, 27, 75, 0) 100%
  );
}

.floating-choices-stack {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-width: 460px;
  margin: 0 auto;
  pointer-events: auto;
}

.floating-choice-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);
}

.floating-choice-btn.is-challenge-choice {
  border: 1.5px solid var(--color-challenge-border);
  border-left: 4px solid var(--color-challenge-accent);
}

.choice-label {
  flex: 1 1 auto;
}

.choice-badges {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
}

.choice-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.choice-badge.is-challenge {
  color: var(--color-challenge-text);
  background-color: var(--color-challenge-bg);
  border: 1px solid var(--color-challenge-border);
}

.choice-badge.is-xp-bonus {
  color: var(--chat-header-accent, var(--aero-teal-deep));
  background-color: rgba(20, 184, 166, 0.14);
  border: 1px solid rgba(15, 118, 110, 0.35);
}

.reply-placeholder-hint {
  margin: 0;
  padding: 0.35rem 0.5rem;
  text-align: center;
  font-size: 0.85rem;
  line-height: 1.25;
  color: var(--chat-header-muted, #475569);
  opacity: 0.8;
  user-select: none;
}

.is-night-mode .reply-placeholder-hint {
  color: #cbd5e1;
  opacity: 0.7;
}

.reply-area {
  position: relative;
  z-index: 1;
  padding: 1rem;
  background: var(
    --chat-reply-area-bg,
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.48) 0%,
      rgba(240, 249, 255, 0.72) 100%
    )
  );
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1.5px solid
    var(--chat-reply-area-border, rgba(255, 255, 255, 0.88));
  box-shadow:
    0 -6px 20px rgba(14, 74, 110, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.is-night-mode .reply-area {
  background: linear-gradient(
    180deg,
    rgba(30, 27, 75, 0.58) 0%,
    rgba(49, 46, 129, 0.76) 100%
  );
  border-top-color: rgba(167, 139, 250, 0.45);
  box-shadow:
    0 -6px 22px rgba(15, 23, 42, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.reply-btn {
  width: 100%;
  text-align: left;
  padding: 15px 20px;
  cursor: pointer;
  border-top: none;
  border-right: none;
  border-bottom: none;
  font-size: var(--chat-font-size);
  font-family: inherit;
  transition: transform 0.2s;
}
.reply-btn:hover {
  transform: translateY(-2px);
  box-shadow: 2px 6px 12px rgba(0, 0, 0, 0.15);
}

.btn-continue {
  text-align: center;
  font-weight: bold;
  color: var(--chat-btn-continue-color, #2b6cb0);
  border-left-color: var(--chat-btn-continue-border, #2b6cb0);
}

.btn-continue.is-typing {
  color: var(--chat-forwarded-label, #6b7280);
  border-left-color: #9ca3af;
  letter-spacing: 0.2em;
}

.btn-continue.is-finish {
  color: var(--chat-btn-finish-color, #1e40af);
  border-left-color: var(--chat-btn-continue-border, #1e40af);
  background-color: var(--chat-btn-finish-bg, #eff6ff);
}

/* ── ANIMAÇÕES ── */
.anim-fade-in {
  animation: fade-in 0.3s ease-out;
}
.anim-slide-up {
  animation: slide-up 0.4s ease-out;
}
.anim-bounce {
  animation: pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

/* Tremida horizontal da tela (ex.: telefone tocando) */
.anim-screen-shake {
  animation: screen-shake 0.45s ease-in-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes pop-in {
  from {
    transform: scale(0.5);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@keyframes screen-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  15%,
  55% {
    transform: translateX(-6px);
  }
  35%,
  75% {
    transform: translateX(6px);
  }
  90% {
    transform: translateX(-2px);
  }
}

@media (max-width: 600px) {
  .message-bubble {
    max-width: 95%;
  }
  .avatar-container {
    width: 55px;
    height: 55px;
    margin-left: -20px;
  }
  .npc-bubble {
    margin-left: 15px;
  }
}
</style>
