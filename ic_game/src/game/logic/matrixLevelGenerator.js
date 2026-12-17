/**
 * Gerador procedural puro para as fases do MatrixMirror.
 * Mantém invariantes matemáticas e espaciais para qualquer dimensão de matriz.
 */

function randomInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickRandom(items, rng = Math.random) {
  return items[randomInt(0, items.length - 1, rng)];
}

export function toGrid(matrix) {
  return Array.isArray(matrix[0]) ? matrix : [matrix];
}

function isVerticallySymmetric(grid) {
  const rows = grid.length;
  for (let r = 0; r < Math.floor(rows / 2); r++) {
    const mirrorR = rows - 1 - r;
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== grid[mirrorR][c]) return false;
    }
  }
  return true;
}

function isHorizontallySymmetric(grid) {
  for (const row of grid) {
    const cols = row.length;
    for (let c = 0; c < Math.floor(cols / 2); c++) {
      if (row[c] !== row[cols - 1 - c]) return false;
    }
  }
  return true;
}

/**
 * Espelha uma matriz segundo o eixo escolhido ('vertical' ou 'horizontal').
 */
export function mirrorGrid(grid, axis = "vertical") {
  if (axis === "horizontal") {
    return grid.map((row) => [...row].reverse());
  }
  return [...grid].reverse().map((row) => [...row]);
}

/**
 * Gera uma matriz aleatória para espelhamento ('vertical' ou 'horizontal') garantindo:
 *   - densidade dentro de [minOn, maxOn]
 *   - assimetria no eixo ativo para evitar tabuleiros já resolvidos
 */
export function generateMirrorGrid(
  rows,
  cols,
  {
    minOn = 1,
    maxOn = rows * cols - 1,
    axis = "vertical",
    rng = Math.random,
  } = {},
) {
  const total = rows * cols;
  const safeMin = Math.max(1, Math.min(minOn, total - 1));
  const safeMax = Math.max(safeMin, Math.min(maxOn, total - 1));
  const canCheckAsymmetry = axis === "horizontal" ? cols >= 2 : rows >= 2;

  for (let attempt = 0; attempt < 40; attempt++) {
    const targetOn = randomInt(safeMin, safeMax, rng);
    const indices = Array.from({ length: total }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = randomInt(0, i, rng);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (let k = 0; k < targetOn; k++) {
      const idx = indices[k];
      grid[Math.floor(idx / cols)][idx % cols] = 1;
    }

    const isSymmetric =
      axis === "horizontal"
        ? isHorizontallySymmetric(grid)
        : isVerticallySymmetric(grid);

    if (!canCheckAsymmetry || !isSymmetric) {
      return {
        input: grid,
        expected: mirrorGrid(grid, axis),
      };
    }
  }

  return null;
}

/**
 * Constrói uma matriz expected (0/1) avaliando `predicate(r, c)` (1-based).
 * Retorna null se resultar vazia ou 100% preenchida.
 */
export function buildSelectGrid(rows, cols, predicate) {
  let activeCount = 0;
  const grid = Array.from({ length: rows }, (_, rIdx) =>
    Array.from({ length: cols }, (_, cIdx) => {
      const val = predicate(rIdx + 1, cIdx + 1) ? 1 : 0;
      activeCount += val;
      return val;
    }),
  );

  if (activeCount < 1 || activeCount >= rows * cols) {
    return null;
  }
  return grid;
}

/**
 * Resolve um template de nível do MatrixMirror em uma instância concreta
 * (com `input`, `expected` e `promptParams` sincronizados para HUD e Phaser).
 */
export function resolveMatrixLevel(levelTemplate, rng = Math.random) {
  if (!levelTemplate) return null;

  const mode = levelTemplate.mode || "mirror";
  const { rows, cols } = levelTemplate.dimensions;

  if (mode === "mirror") {
    const axis = levelTemplate.axis || "vertical";
    const generated = generateMirrorGrid(rows, cols, {
      ...(levelTemplate.density || {}),
      axis,
      rng,
    });
    if (generated) {
      return {
        ...levelTemplate,
        axis,
        input: generated.input,
        expected: generated.expected,
        promptParams: {},
      };
    }
    return {
      ...levelTemplate,
      axis,
      input: toGrid(levelTemplate.input),
      expected: toGrid(levelTemplate.expected),
      promptParams: {},
    };
  }

  // Modo "select": sorteia parâmetros válidos para as dimensões da matriz
  if (typeof levelTemplate.predicate === "function") {
    for (let attempt = 0; attempt < 25; attempt++) {
      const params =
        typeof levelTemplate.generateParams === "function"
          ? levelTemplate.generateParams(rows, cols, rng)
          : levelTemplate.defaultParams || {};
      const expected = buildSelectGrid(rows, cols, (r, c) =>
        levelTemplate.predicate(r, c, params, { rows, cols }),
      );
      if (expected) {
        return {
          ...levelTemplate,
          expected,
          promptParams: params,
        };
      }
    }
  }

  return {
    ...levelTemplate,
    expected: toGrid(levelTemplate.expected),
    promptParams: levelTemplate.defaultParams || {},
  };
}
