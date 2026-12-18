/**
 * Passos do tutorial guiado (Spotlight) exibido na primeira entrada do
 * Reconhecimento de Padrões após a prancheta inicial.
 */
export const PATTERN_SPOTLIGHT_STEPS = Object.freeze([
  Object.freeze({
    id: "welcome",
    emotion: "explaining",
    targetSelector: null,
    titleKey: "pattern.spotlight.steps.welcome.title",
    bodyKey: "pattern.spotlight.steps.welcome.body",
  }),
  Object.freeze({
    id: "prompt",
    emotion: "explaining",
    targetSelector: "[data-tutorial-target='hud-prompt']",
    titleKey: "pattern.spotlight.steps.prompt.title",
    bodyKey: "pattern.spotlight.steps.prompt.body",
  }),
  Object.freeze({
    id: "reference",
    emotion: "explaining",
    targetSelector: "[data-tutorial-target='pattern-reference']",
    titleKey: "pattern.spotlight.steps.reference.title",
    bodyKey: "pattern.spotlight.steps.reference.body",
  }),
  Object.freeze({
    id: "options",
    emotion: "neutral",
    targetSelector: "[data-tutorial-target='pattern-options']",
    titleKey: "pattern.spotlight.steps.options.title",
    bodyKey: "pattern.spotlight.steps.options.body",
  }),
  Object.freeze({
    id: "hint",
    emotion: "explaining",
    targetSelector: "[data-tutorial-target='hud-hint']",
    titleKey: "pattern.spotlight.steps.hint.title",
    bodyKey: "pattern.spotlight.steps.hint.body",
  }),
  Object.freeze({
    id: "pause",
    emotion: "neutral",
    targetSelector: "[data-tutorial-target='hud-pause']",
    titleKey: "pattern.spotlight.steps.pause.title",
    bodyKey: "pattern.spotlight.steps.pause.body",
  }),
]);
