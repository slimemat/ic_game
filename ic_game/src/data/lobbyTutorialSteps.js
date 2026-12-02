/**
 * Passos do tutorial guiado exibido na primeira entrada ao Lobby (HubShell).
 * Mantém um único balão da Malu que muda de posição e expressão conforme o foco.
 */
export const LOBBY_TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    id: "welcome",
    position: "center",
    emotion: "explaining",
    highlightNav: false,
    targetSelector: null,
    titleKey: "hub.tutorial.steps.welcome.title",
    bodyKey: "hub.tutorial.steps.welcome.body",
  }),
  Object.freeze({
    id: "xp_progress",
    position: "top",
    emotion: "explaining",
    highlightNav: false,
    targetSelector: "[data-tutorial-target='xp-card']",
    titleKey: "hub.tutorial.steps.xp_progress.title",
    bodyKey: "hub.tutorial.steps.xp_progress.body",
  }),
  Object.freeze({
    id: "continue_story",
    position: "bottom",
    emotion: "neutral",
    highlightNav: false,
    targetSelector: "[data-tutorial-target='play-card']",
    titleKey: "hub.tutorial.steps.continue_story.title",
    bodyKey: "hub.tutorial.steps.continue_story.body",
  }),
  Object.freeze({
    id: "explore_tabs",
    position: "bottom",
    emotion: "explaining",
    highlightNav: true,
    targetSelector: "[data-tutorial-target='bottom-nav']",
    titleKey: "hub.tutorial.steps.explore_tabs.title",
    bodyKey: "hub.tutorial.steps.explore_tabs.body",
  }),
]);
