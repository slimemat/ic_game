import { createI18n } from "vue-i18n";
import ptBR from "./locales/pt-BR.json";
import pythonBlocksPtBR from "./locales/pythonBlocks/pt-BR.json";

/**
 * Compõe o dicionário de um idioma combinando o arquivo base com namespaces
 * modulares por mini-jogo. Para adicionar um novo idioma (ex.: en-US), basta
 * criar os respectivos JSONs e registrá-los com `composeLocaleMessages`.
 */
export function composeLocaleMessages(baseMessages, namespaces = {}) {
  return {
    ...baseMessages,
    ...namespaces,
  };
}

const ptBRMessages = composeLocaleMessages(ptBR, {
  pythonBlocks: pythonBlocksPtBR,
});

const i18n = createI18n({
  legacy: false,
  locale: "pt-BR",
  fallbackLocale: "pt-BR",
  messages: {
    "pt-BR": ptBRMessages,
    pt: ptBRMessages,
  },
});

export default i18n;
