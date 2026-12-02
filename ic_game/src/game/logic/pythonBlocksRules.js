import {
  BLOCK_HEIGHT,
  BLOCK_PAD,
  INDENT_PX,
  LINE_Y0,
  NOTCH_R,
} from "../data/pythonBlocks/constants.js";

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

/**
 * Calcula métricas responsivas de layout e tipografia para o canvas Phaser (Scale.RESIZE).
 * @param {number} lineCount
 * @param {number} [viewportWidth]
 * @param {number} [viewportHeight]
 */
export function calculateResponsiveSceneLayout(
  lineCount,
  viewportWidth = 960,
  viewportHeight = 480,
) {
  const w = Math.max(280, Number(viewportWidth) || 960);
  const h = Math.max(280, Number(viewportHeight) || 480);
  const isCompact = w < 560;

  const padX = isCompact ? 12 : Math.min(36, Math.round(w * 0.04));
  const slotW = Math.max(240, w - padX * 2);
  const lineY0 = isCompact ? 28 : LINE_Y0;
  const blockHeight = isCompact ? 34 : BLOCK_HEIGHT;
  const blockPad = isCompact ? 11 : BLOCK_PAD;
  const notchR = isCompact ? 6 : NOTCH_R;
  const fontSize = isCompact ? 15 : 19;
  const indentPx = isCompact ? 20 : INDENT_PX;
  const codeStartX = padX + (isCompact ? 28 : 42);
  const lineNumX = padX + (isCompact ? 8 : 12);

  const maxLinesBudget = Math.max(160, h * 0.54 - lineY0);
  const idealPasso = isCompact ? 42 : lineCount > 5 ? 50 : 54;
  const passo = Math.max(
    blockHeight + 6,
    Math.min(idealPasso, Math.floor(maxLinesBudget / Math.max(1, lineCount))),
  );
  const alturaSlot = passo - 6;
  const linesBottom = lineY0 + (lineCount - 1) * passo + alturaSlot / 2;
  const paletaY = Math.max(
    linesBottom + (isCompact ? 62 : 68),
    Math.round(h * 0.6),
  );

  return {
    width: w,
    height: h,
    isCompact,
    padX,
    slotW,
    lineY0,
    blockHeight,
    blockPad,
    notchR,
    fontSize,
    indentPx,
    codeStartX,
    lineNumX,
    passo,
    alturaSlot,
    paletaY,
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
