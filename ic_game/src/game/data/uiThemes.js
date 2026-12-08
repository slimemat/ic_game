/**
 * Declarative registry of selectable Lobby UI Themes.
 *
 * Open/Closed Principle:
 * Adding a new Lobby theme requires only creating its CSS token stylesheet
 * under `src/styles/themes/`, adding an entry to `UI_THEMES`, and registering
 * its i18n keys — without modifying `HubShell.vue` or `LobbySettingsModal.vue`.
 */

export const DEFAULT_UI_THEME_ID = "frutiger-aero";

export const UI_THEMES = Object.freeze({
  "frutiger-aero": Object.freeze({
    id: "frutiger-aero",
    nameKey: "hub.settings.themes.frutiger_aero.name",
    descKey: "hub.settings.themes.frutiger_aero.desc",
    headerTitleKey: "mainMenu.title",
    headerVariant: "pill",
    buttonEffect: "gloss",
    swatches: Object.freeze(["#67c8f8", "#14b8a6", "#f0f9ff"]),
    backdropOverride: null,
    unlockCondition: Object.freeze({ type: "free" }),
  }),
  "tech-no-logic": Object.freeze({
    id: "tech-no-logic",
    nameKey: "hub.settings.themes.tech_no_logic.name",
    descKey: "hub.settings.themes.tech_no_logic.desc",
    headerTitleKey: "story.companies.techNoLogic",
    headerVariant: "logotype",
    buttonEffect: "scramble",
    swatches: Object.freeze(["#1b1b1b", "#12f423", "#f51161"]),
    backdropOverride: Object.freeze({
      id: "tech-no-logic",
      chapterNumber: 1,
      skyTop: "#1B1B1B",
      skyMid: "#323131",
      skyBottom: "#323131",
      skyMidStop: "40%",
      sunGlow: "rgba(255, 255, 255, 0.035)",
      horizonGlow: "rgba(120, 140, 170, 0.06)",
      cloudSprite: null,
      cloudOpacity: 0,
      orbColor: "rgba(180, 190, 210, 0.08)",
      showStars: true,
      starOpacity: 0.45,
    }),
    unlockCondition: Object.freeze({ type: "free" }),
  }),
});

/**
 * Checks whether the given ID matches a registered Lobby UI theme.
 *
 * @param {string} themeId
 * @returns {boolean}
 */
export function isValidUiThemeId(themeId) {
  return Boolean(themeId && Object.hasOwn(UI_THEMES, themeId));
}

/**
 * Resolves a Lobby UI theme by ID with a safe fallback to the default theme.
 *
 * @param {string} [themeId]
 * @returns {(typeof UI_THEMES)[keyof typeof UI_THEMES]}
 */
export function getUiTheme(themeId) {
  return isValidUiThemeId(themeId)
    ? UI_THEMES[themeId]
    : UI_THEMES[DEFAULT_UI_THEME_ID];
}

/**
 * Lists all registered Lobby UI themes in display order.
 *
 * @returns {Array<(typeof UI_THEMES)[keyof typeof UI_THEMES]>}
 */
export function listUiThemes() {
  return Object.values(UI_THEMES);
}
