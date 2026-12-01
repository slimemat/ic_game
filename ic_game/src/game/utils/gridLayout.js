/**
 * Helpers de layout em grade (sem Phaser), reutilizáveis por qualquer mini-jogo.
 */

/**
 * Número de colunas para `count` itens com no máximo `maxPerRow` por linha,
 * distribuindo de forma equilibrada (8 itens, máx. 5 => 2 linhas de 4).
 */
export function computeColumns(count, maxPerRow = 5) {
  if (count <= 0) return 0;
  const rows = Math.ceil(count / maxPerRow);
  return Math.ceil(count / rows);
}

/** Largura de cada célula, com meia célula de margem em cada lado. */
export function getCellWidth(width, columns) {
  return columns > 0 ? width / (columns + 1) : width;
}

/**
 * Largura de cada célula usando margem lateral fixa/compacta (`horizontalPadding`),
 * aproveitando melhor a largura útil em telas estreitas (mobile).
 */
export function getCompactCellWidth(width, columns, horizontalPadding = 0) {
  if (columns <= 0) return width;
  const usableWidth = Math.max(0, width - horizontalPadding * 2);
  return usableWidth / columns;
}

/**
 * Posições (centro) dos itens. A última linha, se incompleta, fica centralizada.
 * Quando `horizontalPadding` é informado, usa distribuição compacta sem margens largas.
 * Quando `cellStep` é informado, fixa o espaçamento horizontal entre colunas mantendo o bloco centralizado.
 * @returns {{x:number, y:number, row:number, col:number}[]}
 */
export function computeGridPositions({
  count,
  columns,
  width,
  startY,
  rowGap,
  horizontalPadding = null,
  cellStep = null,
}) {
  if (count <= 0 || columns <= 0) return [];

  const useCompact =
    typeof horizontalPadding === "number" && Number.isFinite(horizontalPadding);
  const cellWidth = useCompact
    ? getCompactCellWidth(width, columns, horizontalPadding)
    : getCellWidth(width, columns);
  const stepX =
    typeof cellStep === "number" && Number.isFinite(cellStep)
      ? cellStep
      : cellWidth;
  const positions = [];

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / columns);
    const col = i % columns;
    const itemsInRow = Math.min(columns, count - row * columns);
    const x = width / 2 + (col - (itemsInRow - 1) / 2) * stepX;
    positions.push({ x, y: startY + row * rowGap, row, col });
  }

  return positions;
}
