export const CHARADE_TUTORIAL_ID = "charade_intro";

export const CHARADE_TUTORIAL_STEPS = [
  {
    id: "welcome",
    targetSelector: null,
    emotion: "neutral",
    titleKey: "charade.tutorial.welcome_title",
    bodyKey: "charade.tutorial.welcome_body",
  },
  {
    id: "grid",
    targetSelector: '[data-tutorial="charade-grid"]',
    emotion: "explaining",
    titleKey: "charade.tutorial.grid_title",
    bodyKey: "charade.tutorial.grid_body",
  },
  {
    id: "clues",
    targetSelector: '[data-tutorial="charade-clues"]',
    emotion: "explaining",
    titleKey: "charade.tutorial.clues_title",
    bodyKey: "charade.tutorial.clues_body",
  },
  {
    id: "confirm",
    targetSelector: '[data-tutorial="charade-confirm"]',
    emotion: "explaining",
    titleKey: "charade.tutorial.confirm_title",
    bodyKey: "charade.tutorial.confirm_body",
  },
  {
    id: "hint",
    targetSelector: ".charade-screen .hint-toggle-btn",
    emotion: "neutral",
    titleKey: "charade.tutorial.hint_title",
    bodyKey: "charade.tutorial.hint_body",
  },
];
