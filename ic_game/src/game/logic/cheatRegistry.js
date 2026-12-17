/**
 * Extensible Cheat Code Registry (Open/Closed Principle).
 *
 * New cheat codes can be registered declaratively via `registerCheat`
 * without modifying UI components or stores.
 */

const CHEAT_REGISTRY = new Map();

/**
 * Normalizes a user-typed cheat code (case-insensitive, trimmed, whitespace stripped).
 * @param {unknown} rawCode
 * @returns {string}
 */
export function normalizeCheatCode(rawCode) {
  return String(rawCode ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

/**
 * Registers or updates a cheat code entry.
 * @param {string} code
 * @param {{
 *   id: string,
 *   toggleable?: boolean,
 *   labelKey: string,
 *   descriptionKey: string,
 *   feedbackOnKey: string,
 *   feedbackOffKey?: string,
 * }} definition
 */
export function registerCheat(code, definition) {
  const normalized = normalizeCheatCode(code);
  if (!normalized || !definition?.id) {
    throw new TypeError(
      "registerCheat requires a valid code and definition.id.",
    );
  }
  CHEAT_REGISTRY.set(
    normalized,
    Object.freeze({
      code: normalized,
      toggleable: definition.toggleable !== false,
      ...definition,
    }),
  );
}

/**
 * Looks up a cheat definition by raw code input.
 * @param {unknown} rawCode
 */
export function getCheatByCode(rawCode) {
  const normalized = normalizeCheatCode(rawCode);
  if (!normalized) return null;
  return CHEAT_REGISTRY.get(normalized) ?? null;
}

/**
 * Looks up a cheat definition by internal id.
 * @param {string} cheatId
 */
export function getCheatById(cheatId) {
  if (!cheatId) return null;
  for (const def of CHEAT_REGISTRY.values()) {
    if (def.id === cheatId) return def;
  }
  return null;
}

/**
 * Lists all registered cheat definitions.
 */
export function listRegisteredCheats() {
  return Object.freeze(Array.from(CHEAT_REGISTRY.values()));
}

registerCheat("UNLOCKLEVELS", {
  id: "unlock_levels",
  toggleable: true,
  labelKey: "hub.cheats.codes.unlock_levels.label",
  descriptionKey: "hub.cheats.codes.unlock_levels.desc",
  feedbackOnKey: "hub.cheats.codes.unlock_levels.enabled",
  feedbackOffKey: "hub.cheats.codes.unlock_levels.disabled",
});

registerCheat("DEVMODE", {
  id: "dev_mode",
  toggleable: true,
  labelKey: "hub.cheats.codes.dev_mode.label",
  descriptionKey: "hub.cheats.codes.dev_mode.desc",
  feedbackOnKey: "hub.cheats.codes.dev_mode.enabled",
  feedbackOffKey: "hub.cheats.codes.dev_mode.disabled",
});

registerCheat("ALWAYSRIGHT", {
  id: "always_right",
  toggleable: true,
  labelKey: "hub.cheats.codes.always_right.label",
  descriptionKey: "hub.cheats.codes.always_right.desc",
  feedbackOnKey: "hub.cheats.codes.always_right.enabled",
  feedbackOffKey: "hub.cheats.codes.always_right.disabled",
});
