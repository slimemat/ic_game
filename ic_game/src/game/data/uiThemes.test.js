import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_UI_THEME_ID,
  UI_THEMES,
  getUiTheme,
  isValidUiThemeId,
  listUiThemes,
} from "./uiThemes.js";

const ptBR = JSON.parse(
  readFileSync(new URL("../../locales/pt-BR.json", import.meta.url), "utf8"),
);

function resolveI18nPath(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => acc?.[part], obj);
}

test("UI_THEMES: todos os temas registrados possuem metadados e chaves i18n válidos", () => {
  assert.ok(
    UI_THEMES[DEFAULT_UI_THEME_ID],
    `DEFAULT_UI_THEME_ID '${DEFAULT_UI_THEME_ID}' deve estar registrado em UI_THEMES`,
  );

  const themes = listUiThemes();
  assert.ok(themes.length >= 2, "Deve haver ao menos dois temas registrados");

  for (const [key, theme] of Object.entries(UI_THEMES)) {
    assert.equal(theme.id, key);
    assert.ok(
      ["pill", "logotype"].includes(theme.headerVariant),
      `${key}: headerVariant inválido (${theme.headerVariant})`,
    );
    assert.ok(
      ["gloss", "scramble"].includes(theme.buttonEffect),
      `${key}: buttonEffect inválido (${theme.buttonEffect})`,
    );
    assert.equal(theme.swatches.length, 3, `${key}: deve possuir 3 swatches`);
    for (const hex of theme.swatches) {
      assert.match(
        hex,
        /^#[0-9a-fA-F]{6}$/,
        `${key}: swatch inválido (${hex})`,
      );
    }
    assert.ok(theme.unlockCondition?.type, `${key}: unlockCondition ausente`);

    for (const i18nField of ["nameKey", "descKey", "headerTitleKey"]) {
      const value = resolveI18nPath(ptBR, theme[i18nField]);
      assert.equal(
        typeof value,
        "string",
        `${key}: chave i18n '${theme[i18nField]}' ausente em pt-BR.json`,
      );
      assert.ok(value.trim().length > 0);
    }
  }

  assert.equal(UI_THEMES["frutiger-aero"].backdropOverride, null);
  assert.equal(UI_THEMES["tech-no-logic"].backdropOverride?.showStars, true);
});

test("getUiTheme, isValidUiThemeId e listUiThemes: resolvem temas e aplicam fallback seguro", () => {
  assert.equal(isValidUiThemeId("frutiger-aero"), true);
  assert.equal(isValidUiThemeId("tech-no-logic"), true);
  assert.equal(isValidUiThemeId("unknown-theme"), false);
  assert.equal(isValidUiThemeId(""), false);
  assert.equal(isValidUiThemeId(null), false);

  assert.equal(getUiTheme("frutiger-aero").id, "frutiger-aero");
  assert.equal(getUiTheme("tech-no-logic").id, "tech-no-logic");
  assert.equal(getUiTheme("unknown-theme").id, DEFAULT_UI_THEME_ID);
  assert.equal(getUiTheme().id, DEFAULT_UI_THEME_ID);

  assert.deepEqual(
    listUiThemes().map((t) => t.id),
    Object.keys(UI_THEMES),
  );
});
