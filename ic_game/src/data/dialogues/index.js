/**
 * Grafos das cenas de diálogo (chat) do Modo História.
 *
 * Configuração de cena:
 *   start         – id do primeiro nó
 *   systemMessage – (opcional) exibe story.scenes.<cena>._system no topo
 *   header        – (opcional) exibe o header de grupo (chamado atual + participantes)
 *
 * Tipos de nó (campo `type`; omitido = "message"):
 *   message  – fala de um personagem. Campos: speaker, emotion, next | choices,
 *              effects? (ids de ./effects.js), forwarded? (rótulo "encaminhada")
 *   presence – aviso centralizado "<nome> entrou/saiu do chat"; avança sozinho.
 *              Campos: action ("join" | "leave"), char, next
 *   branch     – bifurcação condicional síncrona. Campos: branch: ({ stars, story }) => nextNodeId
 *   transition  – fade out na tela com efeito sonoro, texto e limpeza de chat. Campos: effects, duration, overlayTextKey, clearChat, onTransition?, next
 *   placeholder – tela com sprite e badge de placeholder para fases em desenvolvimento. Campos: image, next
 *   notes    – carrossel de post-its. Campos: notes (ids em
 *              story.scenes.<cena>.notes.<id>), next
 *
 * Os textos ficam em story.scenes.<cena>.<idDoNó> no pt-BR.json.
 */
const INTRO_HEADER_BASE = Object.freeze({
  variant: "default",
  eyebrowKey: "hub.story.prologue_eyebrow",
  titleKey: "hub.story.prologue_title",
});

export const scenes = {
  // Cena de abertura do Modo História
  intro: {
    start: "intro",
    header: true,
    systemMessage: true, // lê story.scenes.intro._system
    nodes: {
      intro: {
        speaker: "assistant",
        emotion: "neutral",
        header: {
          ...INTRO_HEADER_BASE,
          participants: ["assistant"],
        },
        choices: [
          { id: "choiceA", next: "replyA" },
          { id: "choiceB", next: "replyB" },
        ],
      },
      replyA: {
        speaker: "assistant",
        emotion: "explaining",
        next: "call_manager",
      },
      replyB: {
        speaker: "assistant",
        emotion: "explaining",
        next: "call_manager",
      },
      call_manager: {
        speaker: "assistant",
        emotion: "neutral",
        widget: "incoming_call",
        widgetStandalone: true,
        effects: ["phoneRing"], // tremida horizontal + telephone_ring em loop
        next: "manager_joins",
      },
      manager_joins: {
        type: "presence",
        action: "join",
        char: "manager",
        header: {
          ...INTRO_HEADER_BASE,
          participants: ["assistant", "manager"],
        },
        next: "manager_enters",
      },
      manager_enters: {
        speaker: "manager",
        emotion: "explaining",
        next: "manager_explains",
      },
      manager_explains: {
        speaker: "manager",
        emotion: "neutral",
        next: "assistant_almost_replies",
      },
      assistant_almost_replies: {
        type: "typing",
        speaker: "assistant",
        duration: 1400,
        next: "manager_interrupts",
      },
      manager_interrupts: {
        speaker: "manager",
        emotion: "neutral",
        next: "assistant_finish",
      },
      assistant_finish: {
        speaker: "assistant",
        emotion: "neutral",
        next: "manager_leaves",
      },
      manager_leaves: {
        type: "presence",
        action: "leave",
        char: "manager",
        header: {
          ...INTRO_HEADER_BASE,
          participants: ["assistant"],
        },
        next: "assistant_finish_player",
      },
      assistant_finish_player: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
    },
  },

  // Briefing antes do desafio "pattern-recognition" (padrão: pre-<gameId>)
  // TODO(história): hoje esta cena é compartilhada pelas Etapas 1, 2 e 3 (ver
  // progressionConfig.js). Vamos removê-la das etapas seguintes OU criar novas
  // histórias de clientes para narrar cada novo desafio.
  "pre-pattern-recognition": {
    start: "briefing",
    header: true,
    nodes: {
      briefing: {
        speaker: "assistant",
        emotion: "neutral",
        next: "client_call",
      },
      client_call: {
        speaker: "taskGiver01",
        emotion: "neutral",
        forwarded: true, // a Malu está relendo a mensagem da cliente
        next: "former_it",
      },
      former_it: {
        speaker: "assistant",
        emotion: "neutral",
        next: "notes_handoff",
      },
      notes_handoff: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
    },
  },

  // Cutscene pós-conclusão da Etapa 1
  "post-pattern-recognition-1": {
    start: "client_thanks",
    header: true,
    nodes: {
      client_thanks: {
        speaker: "taskGiver01",
        emotion: "neutral",
        next: "client_leaves",
      },
      client_leaves: {
        type: "presence",
        action: "leave",
        char: "taskGiver01",
        next: "assistant_praise_branch",
      },
      assistant_praise_branch: {
        type: "branch",
        branch: ({ stars }) => {
          if (stars === 3) return "assistant_praise_3stars";
          if (stars === 2) return "assistant_praise_2stars";
          return "assistant_praise_1star";
        },
      },
      assistant_praise_3stars: {
        speaker: "assistant",
        emotion: "explaining",
        next: "manager_joins",
      },
      assistant_praise_2stars: {
        speaker: "assistant",
        emotion: "explaining",
        next: "manager_joins",
      },
      assistant_praise_1star: {
        speaker: "assistant",
        emotion: "explaining",
        next: "manager_joins",
      },
      manager_joins: {
        type: "presence",
        action: "join",
        char: "manager",
        next: "manager_enters",
      },
      manager_enters: {
        speaker: "manager",
        emotion: "explaining",
        next: "manager_whisper",
      },
      manager_whisper: {
        speaker: "manager",
        emotion: "neutral",
        next: "manager_leaves",
      },
      manager_leaves: {
        type: "presence",
        action: "leave",
        char: "manager",
        next: "assistant_reactions_1",
      },
      assistant_reactions_1: {
        speaker: "assistant",
        emotion: "explaining",
        next: "assistant_reactions_2",
      },
      assistant_reactions_2: {
        speaker: "assistant",
        emotion: "neutral",
        choices: [
          {
            id: "choiceContinueTask",
            replyId: "choiceContinueTaskMessage",
            next: "replyContinueTask",
            badges: ["challenge", "bonusXp"],
            onSelect: ({ story }) => {
              story.recordDecision("stage2TimeOfDay", "night");
              story.recordDecision("workedLateDay1", true);
              story.setCurrentDay(1);
            },
          },
          {
            id: "choiceCallItADay",
            replyId: "choiceCallItADayMessage",
            next: "replyCallItADay",
            onSelect: ({ story }) => {
              story.recordDecision("stage2TimeOfDay", "day");
              story.recordDecision("workedLateDay1", false);
            },
          },
        ],
      },
      replyContinueTask: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
      replyCallItADay: {
        speaker: "assistant",
        emotion: "explaining",
        next: "transition_day",
      },
      transition_day: {
        type: "transition",
        effects: ["morningCock"],
        duration: 1800,
        overlayTextKey: "story.chat.day_2",
        showDaySummary: true,
        targetDay: 2,
        clearChat: true,
        onTransition: ({ story }) => story.setCurrentDay(2),
        next: "malu_morning_greeting",
      },
      malu_morning_greeting: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "morning",
          eyebrowKey: "story.chat.morning_eyebrow",
          titleKey: "story.chat.day_2_title",
          participants: ["assistant"],
        },
        next: null,
      },
    },
  },

  // Cutscene pós-conclusão da Etapa 2
  // Condicional conforme a escolha do Dia 1 (story.storyDecisions.stage2TimeOfDay):
  // - "night" (trabalhou até tarde): aparece apenas o tipster_bot (neutral + explaining)
  //   seguido da transição para o DIA 2.
  // - "day" (já está no Dia 2): aparece apenas a assistente avisando que os chamados
  //   acabaram e que o jogador pode aguardar na área de trabalho (Lobby).
  "post-pattern-recognition-2": {
    start: "check_shift",
    header: true,
    nodes: {
      check_shift: {
        type: "branch",
        branch: ({ story }) =>
          story.storyDecisions?.stage2TimeOfDay === "night"
            ? "tipster_bot_joins"
            : "assistant_all_done",
      },
      tipster_bot_joins: {
        type: "presence",
        action: "join",
        char: "tipster_bot",
        header: {
          variant: "bot",
          eyebrowKey: "story.chat.night_shift_eyebrow",
          titleKey: "story.variables.tipsterBotName",
          participants: ["tipster_bot"],
        },
        next: "tipster_bot_intro",
      },
      tipster_bot_intro: {
        speaker: "tipster_bot",
        emotion: "neutral",
        next: "tipster_bot_advice",
      },
      tipster_bot_advice: {
        speaker: "tipster_bot",
        emotion: "explaining",
        next: "tipster_bot_leaves",
      },
      tipster_bot_leaves: {
        type: "presence",
        action: "leave",
        char: "tipster_bot",
        next: "transition_night_to_day2",
      },
      transition_night_to_day2: {
        type: "transition",
        effects: ["morningCock"],
        duration: 1800,
        overlayTextKey: "story.chat.day_2",
        showDaySummary: true,
        targetDay: 2,
        clearChat: true,
        onTransition: ({ story }) => story.setCurrentDay(2),
        next: "night_day2_ready",
      },
      night_day2_ready: {
        speaker: "assistant",
        emotion: "neutral",
        header: {
          variant: "default",
          eyebrowKey: "story.dashboard.ticket_eyebrow",
          titleKey: "story.stages.stage2.title",
          participants: ["assistant"],
        },
        next: null,
      },
      assistant_all_done: {
        speaker: "assistant",
        emotion: "neutral",
        header: {
          variant: "default",
          eyebrowKey: "story.dashboard.ticket_eyebrow",
          titleKey: "story.stages.stage2.title",
          participants: ["assistant"],
        },
        next: "assistant_go_to_lobby",
      },
      assistant_go_to_lobby: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
    },
  },
  "post-pattern-recognition-3": {
    start: "assistant_colors_restored",
    header: true,
    nodes: {
      assistant_colors_restored: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.dashboard.ticket_eyebrow",
          titleKey: "story.stages.stage3.title",
          participants: ["assistant"],
        },
        next: "assistant_intro_matrix",
      },
      assistant_intro_matrix: {
        speaker: "assistant",
        emotion: "neutral",
        next: null,
      },
    },
  },
  // Briefing pré-Etapa 3: intro aos Padrões Cromáticos + acessibilidade de símbolos
  "pre-pattern-recognition-3": {
    start: "intro_chromatic",
    header: true,
    nodes: {
      intro_chromatic: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.dashboard.ticket_eyebrow",
          titleKey: "story.stages.stage3.title",
          participants: ["assistant"],
        },
        next: "intro_chromatic_attachment",
      },
      intro_chromatic_attachment: {
        speaker: "assistant",
        emotion: "neutral",
        widget: "color_symbols_preview",
        choices: [
          {
            id: "choiceEnableColorSymbols",
            replyId: "choiceEnableColorSymbolsMessage",
            next: "replyEnableColorSymbols",
            onSelect: ({ settings }) => settings.setColorSymbolsEnabled(true),
          },
          {
            id: "choiceKeepColorsOnly",
            replyId: "choiceKeepColorsOnlyMessage",
            next: "replyKeepColorsOnly",
            onSelect: ({ settings }) => settings.setColorSymbolsEnabled(false),
          },
        ],
      },
      replyEnableColorSymbols: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
      replyKeepColorsOnly: {
        speaker: "assistant",
        emotion: "neutral",
        next: null,
      },
    },
  },
  // Pós-Etapa 4 (fim do lote de 10 fases do MatrixMirror — placeholder)
  "post-matrix-mirror-1": {
    start: "matrix_batch_done",
    header: true,
    nodes: {
      matrix_batch_done: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.dashboard.ticket_eyebrow",
          titleKey: "story.stages.stage4.title",
          participants: ["assistant"],
        },
        choices: [
          {
            id: "choiceAcceptMatrixChallenge",
            replyId: "choiceAcceptMatrixChallengeMessage",
            next: "replyAcceptMatrixChallenge",
            badges: ["challenge", "bonusXp"],
            onSelect: ({ story }) =>
              story.recordDecision("acceptedMatrixHard", true),
          },
          {
            id: "choiceRestAfterMatrix",
            replyId: "choiceRestAfterMatrixMessage",
            next: "replyRestAfterMatrix",
            onSelect: ({ story }) =>
              story.recordDecision("acceptedMatrixHard", false),
          },
        ],
      },
      replyAcceptMatrixChallenge: {
        speaker: "assistant",
        emotion: "explaining",
        next: null,
      },
      replyRestAfterMatrix: {
        speaker: "assistant",
        emotion: "neutral",
        next: null,
      },
    },
  },
  // ── Trilha Dev / Blocos Python (Tech No Logic — Placeholder Etapa 3) ──────
  "pre-python-blocks": {
    start: "pb_welcome_manager",
    header: true,
    nodes: {
      pb_welcome_manager: {
        speaker: "manager",
        emotion: "neutral",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.dev_track_eyebrow",
          titleKey: "story.chat.dev_track_day1_title",
          participants: ["manager", "assistant"],
        },
        next: "pb_welcome_assistant",
      },
      pb_welcome_assistant: {
        speaker: "assistant",
        emotion: "explaining",
        next: "pb_welcome_manager_ready",
      },
      pb_welcome_manager_ready: {
        speaker: "manager",
        emotion: "explaining",
        next: null,
      },
    },
  },
  "python-blocks-day-2": {
    start: "pb_day2_open",
    header: true,
    nodes: {
      pb_day2_open: {
        speaker: "manager",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.dev_track_eyebrow",
          titleKey: "story.chat.dev_track_day2_title",
          participants: ["manager"],
        },
        next: "pb_day2_brief",
      },
      pb_day2_brief: {
        speaker: "manager",
        emotion: "neutral",
        next: null,
      },
    },
  },
  "python-blocks-day-3": {
    start: "pb_day3_open",
    header: true,
    nodes: {
      pb_day3_open: {
        speaker: "manager",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.dev_track_eyebrow",
          titleKey: "story.chat.dev_track_day3_title",
          participants: ["manager"],
        },
        next: "pb_day3_brief",
      },
      pb_day3_brief: {
        speaker: "manager",
        emotion: "neutral",
        next: null,
      },
    },
  },
  "post-python-blocks": {
    start: "pb_done_manager",
    header: true,
    nodes: {
      pb_done_manager: {
        speaker: "manager",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.dev_track_eyebrow",
          titleKey: "story.chat.dev_track_done_title",
          participants: ["manager", "assistant"],
        },
        next: "pb_done_assistant",
      },
      pb_done_assistant: {
        speaker: "assistant",
        emotion: "explaining",
        next: "pb_done_exchange",
      },
      pb_done_exchange: {
        speaker: "manager",
        emotion: "neutral",
        next: null,
      },
    },
  },
  // ── Charadas Lógicas (Logicompany — Placeholder Etapa 3) ──────────────────
  "pre-charade-game": {
    start: "charade_intro_assistant",
    header: true,
    nodes: {
      charade_intro_assistant: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.charade_eyebrow",
          titleKey: "story.chat.charade_intro_title",
          participants: ["assistant", "tipster_bot"],
        },
        next: "charade_intro_bot",
      },
      charade_intro_bot: {
        speaker: "tipster_bot",
        emotion: "neutral",
        next: "charade_intro_ready",
      },
      charade_intro_ready: {
        speaker: "assistant",
        emotion: "neutral",
        next: null,
      },
    },
  },
  "post-charade-game": {
    start: "charade_done_assistant",
    header: true,
    nodes: {
      charade_done_assistant: {
        speaker: "assistant",
        emotion: "explaining",
        header: {
          variant: "default",
          eyebrowKey: "story.chat.charade_eyebrow",
          titleKey: "story.chat.charade_done_title",
          participants: ["assistant"],
        },
        next: "charade_done_next",
      },
      charade_done_next: {
        speaker: "assistant",
        emotion: "neutral",
        next: null,
      },
    },
  },
};
