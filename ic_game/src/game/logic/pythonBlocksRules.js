import { LINE_Y0 } from "../data/pythonBlocks/constants.js";

/**
 * Converte a definição de blocos de uma linha em string Python formatada.
 * @param {{ indent?: number, blocos: Array<{ texto: string, tipo: string }> }} linha
 * @returns {string}
 */
export function lineToCode(linha) {
  let texto = "";
  linha.blocos.forEach((b, i) => {
    const anterior = i > 0 ? linha.blocos[i - 1] : null;
    const colaComAnterior =
      [")", ":", ",", "]"].includes(b.texto) ||
      (b.texto === "[" && anterior && anterior.tipo === "var");
    const anteriorAbre =
      anterior && (anterior.texto.endsWith("(") || anterior.texto === "[");
    if (i > 0 && !colaComAnterior && !anteriorAbre) texto += " ";
    texto += b.texto;
  });
  return "    ".repeat(linha.indent || 0) + texto;
}

/**
 * Valida se os textos dos blocos montados correspondem exatamente aos blocos esperados.
 * @param {string[]} assembledTexts
 * @param {Array<{ texto: string }>} expectedBlocks
 * @returns {{ empty: boolean, valid: boolean }}
 */
export function validateLineBlocks(assembledTexts, expectedBlocks) {
  if (!Array.isArray(assembledTexts) || assembledTexts.length === 0) {
    return { empty: true, valid: false };
  }
  const valid =
    assembledTexts.length === expectedBlocks.length &&
    assembledTexts.every((t, i) => t === expectedBlocks[i].texto);
  return { empty: false, valid };
}

/**
 * Verifica se uma fase está desbloqueada considerando progressão normal, hard e modo livre.
 */
export function isLevelUnlocked({
  index,
  completedIds,
  levels,
  days,
  totalNormal,
  freeMode = false,
}) {
  if (freeMode) return true;
  if (index < 0 || index >= levels.length) return false;
  if (levels[index].hard) {
    const dayOneDone = days[0].servicos.every((s) =>
      completedIds.includes(s.id),
    );
    return (
      dayOneDone &&
      (index === totalNormal || completedIds.includes(levels[index - 1].id))
    );
  }
  return index === 0 || completedIds.includes(levels[index - 1].id);
}

/**
 * Calcula espaçamento vertical e posição da paleta com base no número de linhas.
 * @param {number} lineCount
 */
export function calculateSceneLayout(lineCount) {
  const passo = lineCount > 5 ? 50 : 54;
  return {
    passo,
    alturaSlot: passo - 6,
    paletaY: Math.max(340, LINE_Y0 + lineCount * passo + 30),
  };
}

const twoDigits = (n) => String(n).padStart(2, "0");

const formatSeconds = (seconds) =>
  `${twoDigits(Math.floor(seconds / 60))}:${twoDigits(seconds % 60)}`;

export function formatDuration(ms) {
  return formatSeconds(Math.floor(Math.max(0, ms) / 1000));
}

export function formatRemaining(ms) {
  if (ms >= 0) return formatSeconds(Math.ceil(ms / 1000));
  const late = Math.floor(-ms / 1000);
  return late > 0 ? `-${formatSeconds(late)}` : formatSeconds(0);
}
