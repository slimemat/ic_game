/**
 * Declarative badge definitions for dialogue choices in StoryMode.
 * Keeps visual metadata (icon, i18n label, CSS tone) decoupled from dialogue graphs.
 */
export const CHOICE_BADGES = Object.freeze({
  challenge: Object.freeze({
    id: "challenge",
    icon: "bolt",
    labelKey: "story.chat.badge_challenge",
    toneClass: "is-challenge",
  }),
  bonusXp: Object.freeze({
    id: "bonusXp",
    icon: null,
    labelKey: "story.chat.badge_bonus_xp",
    toneClass: "is-xp-bonus",
  }),
});

/**
 * Resolves a choice's `badges` keys into normalized badge descriptors.
 * Ignores unknown keys so dialogue definitions stay resilient.
 *
 * @param {{ badges?: string[] } | null | undefined} choice
 * @returns {Array<{ id: string, icon: string | null, labelKey: string, toneClass: string }>}
 */
export function resolveChoiceBadges(choice) {
  if (!Array.isArray(choice?.badges)) return [];
  return choice.badges.map((key) => CHOICE_BADGES[key]).filter(Boolean);
}
