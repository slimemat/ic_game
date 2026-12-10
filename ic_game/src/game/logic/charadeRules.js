export function createEmptyGrid(categories, columnCount) {
  const grid = {};
  for (const cat of categories) {
    grid[cat.id] = new Array(columnCount).fill(null);
  }
  return grid;
}

export function findOptionColumn(grid, categoryId, optionId) {
  const row = grid?.[categoryId];
  if (!Array.isArray(row)) return -1;
  return row.indexOf(optionId);
}

export function findRowDuplicates(grid, categories) {
  const duplicates = [];

  for (const cat of categories) {
    const row = grid?.[cat.id] || [];
    const seen = new Map();

    row.forEach((optId, colIdx) => {
      if (!optId) return;
      if (!seen.has(optId)) {
        seen.set(optId, [colIdx]);
      } else {
        seen.get(optId).push(colIdx);
      }
    });

    for (const [optionId, colIndices] of seen.entries()) {
      if (colIndices.length > 1) {
        duplicates.push({ categoryId: cat.id, optionId, colIndices });
      }
    }
  }

  return duplicates;
}

export function evaluateClueRule(rule, grid) {
  if (!rule || !grid) return "pending";

  switch (rule.type) {
    case "at_column": {
      const row = grid[rule.category] || [];
      const currentCol = findOptionColumn(grid, rule.category, rule.option);
      if (currentCol === rule.colIndex) return "valid";

      const occupantAtTarget = row[rule.colIndex];
      if (
        currentCol !== -1 ||
        (occupantAtTarget !== null && occupantAtTarget !== undefined)
      ) {
        return "invalid";
      }
      return "pending";
    }

    case "same_column": {
      const colA = findOptionColumn(grid, rule.catA, rule.optA);
      const colB = findOptionColumn(grid, rule.catB, rule.optB);

      if (colA !== -1 && colB !== -1) {
        return colA === colB ? "valid" : "invalid";
      }

      if (colA !== -1) {
        const otherInSameCol = grid[rule.catB]?.[colA];
        if (otherInSameCol && otherInSameCol !== rule.optB) {
          return "invalid";
        }
      }

      if (colB !== -1) {
        const otherInSameCol = grid[rule.catA]?.[colB];
        if (otherInSameCol && otherInSameCol !== rule.optA) {
          return "invalid";
        }
      }

      return "pending";
    }

    case "adjacent": {
      const colA = findOptionColumn(grid, rule.catA, rule.optA);
      const colB = findOptionColumn(grid, rule.catB, rule.optB);

      if (colA !== -1 && colB !== -1) {
        return Math.abs(colA - colB) === 1 ? "valid" : "invalid";
      }
      return "pending";
    }

    case "left_of": {
      const colA = findOptionColumn(grid, rule.catA, rule.optA);
      const colB = findOptionColumn(grid, rule.catB, rule.optB);
      const mustBeAdjacent = Boolean(rule.strictlyAdjacent);

      if (colA !== -1 && colB !== -1) {
        if (mustBeAdjacent) {
          return colB - colA === 1 ? "valid" : "invalid";
        }
        return colA < colB ? "valid" : "invalid";
      }

      if (colA !== -1) {
        const rowB = grid[rule.catB] || [];
        const hasAnyValidSpotForB = rowB.some((val, idx) => {
          if (val !== null && val !== undefined) return false;
          return mustBeAdjacent ? idx - colA === 1 : colA < idx;
        });
        if (!hasAnyValidSpotForB) return "invalid";
      }

      if (colB !== -1) {
        const rowA = grid[rule.catA] || [];
        const hasAnyValidSpotForA = rowA.some((val, idx) => {
          if (val !== null && val !== undefined) return false;
          return mustBeAdjacent ? colB - idx === 1 : idx < colB;
        });
        if (!hasAnyValidSpotForA) return "invalid";
      }

      return "pending";
    }

    default:
      return "pending";
  }
}

export function evaluateAllClues(level, grid) {
  const clues = level?.clues || [];
  const items = clues.map((clue) => ({
    ...clue,
    status: evaluateClueRule(clue.rule, grid),
  }));

  const validCount = items.filter((c) => c.status === "valid").length;
  const invalidCount = items.filter((c) => c.status === "invalid").length;

  return {
    items,
    validCount,
    invalidCount,
    totalCount: items.length,
  };
}

export function validateLevelSolution(level, grid) {
  if (!level || !grid) {
    return { isComplete: false, isCorrect: false, hasDuplicates: false };
  }

  const columnCount = level.columns.length;
  const duplicates = findRowDuplicates(grid, level.categories);
  const hasDuplicates = duplicates.length > 0;

  let isComplete = true;
  for (const cat of level.categories) {
    const row = grid[cat.id] || [];
    for (let c = 0; c < columnCount; c++) {
      if (!row[c]) {
        isComplete = false;
        break;
      }
    }
    if (!isComplete) break;
  }

  if (!isComplete || hasDuplicates) {
    return { isComplete, isCorrect: false, hasDuplicates };
  }

  const cluesResult = evaluateAllClues(level, grid);
  const allCluesValid =
    cluesResult.totalCount > 0 &&
    cluesResult.validCount === cluesResult.totalCount &&
    cluesResult.invalidCount === 0;

  return {
    isComplete: true,
    isCorrect: allCluesValid,
    hasDuplicates: false,
  };
}

export function findAllValidSolutions(level) {
  const colCount = level.columns.length;
  const categories = level.categories;

  function permutations(items) {
    if (items.length <= 1) return [items];
    const result = [];
    for (let i = 0; i < items.length; i++) {
      const current = items[i];
      const rest = [...items.slice(0, i), ...items.slice(i + 1)];
      for (const perm of permutations(rest)) {
        result.push([current, ...perm]);
      }
    }
    return result;
  }

  const rowCandidates = categories.map((cat) =>
    permutations(cat.options.map((o) => o.id)),
  );

  const validGrids = [];
  const currentGrid = {};

  function backtrack(catIdx) {
    if (catIdx === categories.length) {
      const evaluation = evaluateAllClues(level, currentGrid);
      if (
        evaluation.validCount === evaluation.totalCount &&
        evaluation.invalidCount === 0
      ) {
        const snapshot = {};
        for (const cat of categories) {
          snapshot[cat.id] = [...currentGrid[cat.id]];
        }
        validGrids.push(snapshot);
      }
      return;
    }

    const catId = categories[catIdx].id;
    for (const candidateRow of rowCandidates[catIdx]) {
      currentGrid[catId] = candidateRow.slice(0, colCount);
      backtrack(catIdx + 1);
    }
  }

  backtrack(0);
  return validGrids;
}
