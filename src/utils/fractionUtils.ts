export interface ExprNodeText {
  type: 'text';
  text: string;
  startIdx: number;
  endIdx: number;
}

export interface ExprNodeFraction {
  type: 'fraction';
  numNodes: ExprNode[];
  denNodes: ExprNode[];
  numStart: number;
  numEnd: number;
  denStart: number;
  denEnd: number;
  fullStart: number;
  fullEnd: number;
}

export interface ExprNodeMixedFraction {
  type: 'mixedFraction';
  wholeNodes: ExprNode[];
  numNodes: ExprNode[];
  denNodes: ExprNode[];
  wholeStart: number;
  wholeEnd: number;
  numStart: number;
  numEnd: number;
  denStart: number;
  denEnd: number;
  fullStart: number;
  fullEnd: number;
}

export interface ExprNodeRoot {
  type: 'root';
  degNodes: ExprNode[];
  radNodes: ExprNode[];
  degStart: number;
  degEnd: number;
  radStart: number;
  radEnd: number;
  fullStart: number;
  fullEnd: number;
}

export type ExprNode = ExprNodeText | ExprNodeFraction | ExprNodeMixedFraction | ExprNodeRoot;

export interface FractionContext {
  inFraction: boolean;
  isWhole?: boolean;
  isNumerator?: boolean;
  isDenominator?: boolean;
  isDegree?: boolean;
  isRadicand?: boolean;
  degStart?: number;
  degEnd?: number;
  radStart?: number;
  radEnd?: number;
  wholeStart?: number;
  wholeEnd?: number;
  numStart?: number;
  numEnd?: number;
  denStart?: number;
  denEnd?: number;
  fullStart: number;
  fullEnd: number;
}

/**
 * Parse an expression containing `frac(N, D)` or `frac3(W, N, D)` into a structured node tree with character index bounds.
 */
export function parseExpressionToNodes(expr: string, baseOffset = 0): ExprNode[] {
  const nodes: ExprNode[] = [];
  let idx = 0;
  const len = expr.length;

  while (idx < len) {
    const frac3Idx = expr.indexOf('frac3(', idx);
    const fracIdx = expr.indexOf('frac(', idx);
    const rootIdx = expr.indexOf('root(', idx);

    let nextType: 'frac3' | 'frac' | 'root' | null = null;
    let nextIdx = -1;

    const candidates = [
      { type: 'frac3', idx: frac3Idx },
      { type: 'frac', idx: fracIdx },
      { type: 'root', idx: rootIdx },
    ].filter((c) => c.idx !== -1).sort((a, b) => a.idx - b.idx);

    if (candidates.length > 0) {
      nextType = candidates[0].type as 'frac3' | 'frac' | 'root';
      nextIdx = candidates[0].idx;
    }

    if (nextIdx === -1) {
      nodes.push({
        type: 'text',
        text: expr.slice(idx),
        startIdx: baseOffset + idx,
        endIdx: baseOffset + len,
      });
      break;
    }

    if (nextIdx > idx) {
      nodes.push({
        type: 'text',
        text: expr.slice(idx, nextIdx),
        startIdx: baseOffset + idx,
        endIdx: baseOffset + nextIdx,
      });
    }

    const fullStart = baseOffset + nextIdx;
    const headerLen = nextType === 'frac3' ? 6 : 5;
    let i = nextIdx + headerLen;
    let depth = 1;
    const commaIndices: number[] = [];

    while (i < len && depth > 0) {
      if (expr[i] === '(') {
        depth++;
      } else if (expr[i] === ')') {
        depth--;
        if (depth === 0) break;
      } else if (expr[i] === ',' && depth === 1) {
        commaIndices.push(i);
      }
      i++;
    }

    if (depth === 0) {
      if (nextType === 'frac3' && commaIndices.length >= 2) {
        const c1 = commaIndices[0];
        const c2 = commaIndices[1];
        const wholeStr = expr.slice(nextIdx + 6, c1);
        const numStr = expr.slice(c1 + 1, c2);
        const denStr = expr.slice(c2 + 1, i);

        const wholeStart = baseOffset + nextIdx + 6;
        const wholeEnd = baseOffset + c1;
        const numStart = baseOffset + c1 + 1;
        const numEnd = baseOffset + c2;
        const denStart = baseOffset + c2 + 1;
        const denEnd = baseOffset + i;
        const fullEnd = baseOffset + i + 1;

        const wholeNodes = parseExpressionToNodes(wholeStr, wholeStart);
        const numNodes = parseExpressionToNodes(numStr, numStart);
        const denNodes = parseExpressionToNodes(denStr, denStart);

        nodes.push({
          type: 'mixedFraction',
          wholeNodes,
          numNodes,
          denNodes,
          wholeStart,
          wholeEnd,
          numStart,
          numEnd,
          denStart,
          denEnd,
          fullStart,
          fullEnd,
        });

        idx = i + 1;
      } else if (nextType === 'frac' && commaIndices.length >= 1) {
        const c1 = commaIndices[0];
        const numStr = expr.slice(nextIdx + 5, c1);
        const denStr = expr.slice(c1 + 1, i);

        const numStart = baseOffset + nextIdx + 5;
        const numEnd = baseOffset + c1;
        const denStart = baseOffset + c1 + 1;
        const denEnd = baseOffset + i;
        const fullEnd = baseOffset + i + 1;

        const numNodes = parseExpressionToNodes(numStr, numStart);
        const denNodes = parseExpressionToNodes(denStr, denStart);

        nodes.push({
          type: 'fraction',
          numNodes,
          denNodes,
          numStart,
          numEnd,
          denStart,
          denEnd,
          fullStart,
          fullEnd,
        });

        idx = i + 1;
      } else if (nextType === 'root') {
        let degStr = '';
        let radStr = '';
        let degStart = 0;
        let degEnd = 0;
        let radStart = 0;
        let radEnd = 0;

        if (commaIndices.length >= 1) {
          const c1 = commaIndices[0];
          degStr = expr.slice(nextIdx + 5, c1);
          radStr = expr.slice(c1 + 1, i);

          degStart = baseOffset + nextIdx + 5;
          degEnd = baseOffset + c1;
          radStart = baseOffset + c1 + 1;
          radEnd = baseOffset + i;
        } else {
          degStr = '';
          radStr = expr.slice(nextIdx + 5, i);

          degStart = baseOffset + nextIdx + 5;
          degEnd = baseOffset + nextIdx + 5;
          radStart = baseOffset + nextIdx + 5;
          radEnd = baseOffset + i;
        }

        const fullEnd = baseOffset + i + 1;

        const degNodes = parseExpressionToNodes(degStr, degStart);
        const radNodes = parseExpressionToNodes(radStr, radStart);

        nodes.push({
          type: 'root',
          degNodes,
          radNodes,
          degStart,
          degEnd,
          radStart,
          radEnd,
          fullStart,
          fullEnd,
        });

        idx = i + 1;
      } else {
        nodes.push({
          type: 'text',
          text: expr.slice(nextIdx, nextIdx + headerLen),
          startIdx: baseOffset + nextIdx,
          endIdx: baseOffset + nextIdx + headerLen,
        });
        idx = nextIdx + headerLen;
      }
    } else {
      nodes.push({
        type: 'text',
        text: expr.slice(nextIdx, nextIdx + headerLen),
        startIdx: baseOffset + nextIdx,
        endIdx: baseOffset + nextIdx + headerLen,
      });
      idx = nextIdx + headerLen;
    }
  }

  return nodes;
}

/**
 * Finds if the current cursor position lies inside a fraction or root context.
 */
export function findFractionContext(expr: string, pos: number): FractionContext | null {
  const nodes = parseExpressionToNodes(expr);

  function searchNodes(nodeList: ExprNode[]): FractionContext | null {
    for (const node of nodeList) {
      if (node.type === 'root') {
        if (pos >= node.degStart && pos <= node.degEnd) {
          const nested = searchNodes(node.degNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isDegree: true,
            degStart: node.degStart,
            degEnd: node.degEnd,
            radStart: node.radStart,
            radEnd: node.radEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }

        if (pos >= node.radStart && pos <= node.radEnd) {
          const nested = searchNodes(node.radNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isRadicand: true,
            degStart: node.degStart,
            degEnd: node.degEnd,
            radStart: node.radStart,
            radEnd: node.radEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }
      }

      if (node.type === 'mixedFraction') {
        if (pos >= node.wholeStart && pos <= node.wholeEnd) {
          const nested = searchNodes(node.wholeNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isWhole: true,
            isNumerator: false,
            isDenominator: false,
            wholeStart: node.wholeStart,
            wholeEnd: node.wholeEnd,
            numStart: node.numStart,
            numEnd: node.numEnd,
            denStart: node.denStart,
            denEnd: node.denEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }

        if (pos >= node.numStart && pos <= node.numEnd) {
          const nested = searchNodes(node.numNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isWhole: false,
            isNumerator: true,
            isDenominator: false,
            wholeStart: node.wholeStart,
            wholeEnd: node.wholeEnd,
            numStart: node.numStart,
            numEnd: node.numEnd,
            denStart: node.denStart,
            denEnd: node.denEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }

        if (pos >= node.denStart && pos <= node.denEnd) {
          const nested = searchNodes(node.denNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isWhole: false,
            isNumerator: false,
            isDenominator: true,
            wholeStart: node.wholeStart,
            wholeEnd: node.wholeEnd,
            numStart: node.numStart,
            numEnd: node.numEnd,
            denStart: node.denStart,
            denEnd: node.denEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }
      }

      if (node.type === 'fraction') {
        if (pos >= node.numStart && pos <= node.numEnd) {
          const nested = searchNodes(node.numNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isWhole: false,
            isNumerator: true,
            isDenominator: false,
            numStart: node.numStart,
            numEnd: node.numEnd,
            denStart: node.denStart,
            denEnd: node.denEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }

        if (pos >= node.denStart && pos <= node.denEnd) {
          const nested = searchNodes(node.denNodes);
          if (nested) return nested;

          return {
            inFraction: true,
            isWhole: false,
            isNumerator: false,
            isDenominator: true,
            numStart: node.numStart,
            numEnd: node.numEnd,
            denStart: node.denStart,
            denEnd: node.denEnd,
            fullStart: node.fullStart,
            fullEnd: node.fullEnd,
          };
        }
      }
    }
    return null;
  }

  return searchNodes(nodes);
}

/**
 * Insert a new fraction template `frac(,)` at cursor position and place cursor inside numerator.
 */
export function insertFractionAtCursor(expr: string, pos: number): { newExpr: string; newPos: number } {
  const curPos = Math.max(0, Math.min(pos, expr.length));
  const before = expr.slice(0, curPos);
  const after = expr.slice(curPos);

  const fracStr = 'frac(,)';
  const newExpr = before + fracStr + after;
  const newPos = curPos + 5; // pos of comma inside frac(,)

  return { newExpr, newPos };
}

/**
 * Insert a new nth-root template `root(,)` at cursor position and place cursor inside degree field.
 */
export function insertRootAtCursor(expr: string, pos: number): { newExpr: string; newPos: number } {
  const curPos = Math.max(0, Math.min(pos, expr.length));
  const before = expr.slice(0, curPos);
  const after = expr.slice(curPos);

  const rootStr = 'root(,)';
  const newExpr = before + rootStr + after;
  const newPos = curPos + 5; // pos right inside degree field before comma

  return { newExpr, newPos };
}

/**
 * Insert a new mixed fraction template `frac3(,,)` at cursor position and place cursor inside whole number field.
 */
export function insertMixedFractionAtCursor(expr: string, pos: number): { newExpr: string; newPos: number } {
  const curPos = Math.max(0, Math.min(pos, expr.length));
  const before = expr.slice(0, curPos);
  const after = expr.slice(curPos);

  const fracStr = 'frac3(,,)';
  const newExpr = before + fracStr + after;
  const newPos = curPos + 6; // pos right inside whole number field before first comma

  return { newExpr, newPos };
}

/**
 * Handles backspace intelligent deletion for fraction structures.
 */
export function handleFractionBackspace(
  expr: string,
  pos: number
): { newExpr: string; newPos: number } {
  if (!expr || pos <= 0) return { newExpr: expr, newPos: 0 };

  if (expr.slice(pos - 1, pos + 2) === '()²' || expr.slice(pos - 1, pos + 2) === '()³') {
    return {
      newExpr: expr.slice(0, pos - 1) + expr.slice(pos + 2),
      newPos: Math.max(0, pos - 1),
    };
  }

  // Deleting empty function or parenthesis ()
  if (expr.slice(pos - 1, pos + 1) === '()') {
    const textBefore = expr.slice(0, pos - 1);
    const match = textBefore.match(/([a-zA-Z0-9_∫\/*+^–-]*[a-zA-Z0-9_∫√³√])$/);
    if (match) {
      const funcName = match[1];
      const startPos = textBefore.length - funcName.length;
      return {
        newExpr: expr.slice(0, startPos) + expr.slice(pos + 1),
        newPos: startPos,
      };
    }
    return {
      newExpr: expr.slice(0, pos - 1) + expr.slice(pos + 1),
      newPos: Math.max(0, pos - 1),
    };
  }

  // Backspace intelligent cleanup for scientific notation *10^ and 1*10^
  if (pos >= 6 && expr.slice(pos - 6, pos) === '1*10^') {
    return {
      newExpr: expr.slice(0, pos - 6) + expr.slice(pos),
      newPos: Math.max(0, pos - 6),
    };
  }
  if (pos >= 5 && expr.slice(pos - 5, pos) === '*10^') {
    return {
      newExpr: expr.slice(0, pos - 5) + expr.slice(pos),
      newPos: Math.max(0, pos - 5),
    };
  }

  const nodes = parseExpressionToNodes(expr);

  function findEndingFraction(nodeList: ExprNode[]): ExprNodeFraction | ExprNodeMixedFraction | null {
    for (const node of nodeList) {
      if (node.type === 'fraction' || node.type === 'mixedFraction') {
        if (node.fullEnd === pos) return node;
        const sub =
          findEndingFraction(node.numNodes) ||
          findEndingFraction(node.denNodes) ||
          (node.type === 'mixedFraction' ? findEndingFraction(node.wholeNodes) : null);
        if (sub) return sub;
      }
    }
    return null;
  }

  const endingFrac = findEndingFraction(nodes);
  if (endingFrac) {
    const before = expr.slice(0, endingFrac.fullStart);
    const after = expr.slice(endingFrac.fullEnd);
    return { newExpr: before + after, newPos: endingFrac.fullStart };
  }

  const ctx = findFractionContext(expr, pos);
  if (ctx) {
    if (ctx.isWhole && ctx.wholeStart === ctx.wholeEnd) {
      const before = expr.slice(0, ctx.fullStart);
      const after = expr.slice(ctx.fullEnd);
      return { newExpr: before + after, newPos: ctx.fullStart };
    }
    if (ctx.isNumerator && ctx.numStart === ctx.numEnd) {
      const before = expr.slice(0, ctx.fullStart);
      const after = expr.slice(ctx.fullEnd);
      return { newExpr: before + after, newPos: ctx.fullStart };
    }
  }

  const charBefore = expr[pos - 1];
  if (
    charBefore === ')' ||
    charBefore === '(' ||
    charBefore === ',' ||
    expr.slice(Math.max(0, pos - 5), pos) === 'frac(' ||
    expr.slice(Math.max(0, pos - 6), pos) === 'frac3('
  ) {
    function findContainingFraction(nodeList: ExprNode[]): ExprNodeFraction | ExprNodeMixedFraction | null {
      for (const node of nodeList) {
        if (node.type === 'fraction' || node.type === 'mixedFraction') {
          if (pos > node.fullStart && pos <= node.fullEnd) {
            return node;
          }
        }
      }
      return null;
    }
    const containing = findContainingFraction(nodes);
    if (containing) {
      const before = expr.slice(0, containing.fullStart);
      const after = expr.slice(containing.fullEnd);
      return { newExpr: before + after, newPos: containing.fullStart };
    }
  }

  const before = expr.slice(0, pos - 1);
  const after = expr.slice(pos);
  return { newExpr: before + after, newPos: pos - 1 };
}

/**
 * Handles navigation within fraction structures (Up, Down, Tab, Left, Right).
 */
export function navigateFraction(
  expr: string,
  pos: number,
  direction: 'up' | 'down' | 'tab' | 'left' | 'right'
): { handled: boolean; newPos: number } {
  const ctx = findFractionContext(expr, pos);
  if (!ctx) return { handled: false, newPos: pos };

  if (direction === 'down' || direction === 'tab') {
    if (ctx.isDegree && ctx.radStart !== undefined) {
      return { handled: true, newPos: ctx.radStart };
    }
    if (ctx.isWhole) {
      return { handled: true, newPos: ctx.numStart };
    }
    if (ctx.isNumerator) {
      return { handled: true, newPos: ctx.denStart };
    }
    if (ctx.isDenominator) {
      return { handled: true, newPos: ctx.fullEnd };
    }
  }

  if (direction === 'up') {
    if (ctx.isRadicand && ctx.degStart !== undefined) {
      return { handled: true, newPos: ctx.degStart };
    }
    if (ctx.isDenominator) {
      return { handled: true, newPos: ctx.numStart };
    }
    if (ctx.isNumerator) {
      return { handled: true, newPos: ctx.wholeStart ?? ctx.fullStart };
    }
    if (ctx.isWhole) {
      return { handled: true, newPos: ctx.fullStart };
    }
  }

  return { handled: false, newPos: pos };
}

/**
 * Converts `frac(N,D)` and `frac3(W,N,D)` in expressions to standard math syntax for evaluation.
 */
export function expandFractionsInExpression(expr: string): string {
  let cleaned = expr;
  let maxPasses = 10;

  while (cleaned.includes('frac3(') && maxPasses > 0) {
    maxPasses--;
    cleaned = cleaned.replace(/frac3\(\s*([^,]*)\s*,\s*([^,]*)\s*,\s*([^)]*)\s*\)/g, (_match, w, num, den) => {
      const wholeStr = w.trim();
      const nStr = num.trim() || '0';
      const dStr = den.trim() || '1';

      if (!wholeStr) {
        return `((${nStr})/(${dStr}))`;
      }
      if (wholeStr.startsWith('-')) {
        const absW = wholeStr.slice(1).trim() || '0';
        return `(- ((${absW}) + ((${nStr})/(${dStr}))))`;
      }
      return `((${wholeStr}) + ((${nStr})/(${dStr})))`;
    });
  }

  cleaned = cleaned.replace(/(\b\d+)\s+(\d+)\s*\/\s*(\d+)/g, '(($1) + (($2)/($3)))');

  maxPasses = 10;
  while (cleaned.includes('frac(') && maxPasses > 0) {
    maxPasses--;
    cleaned = cleaned.replace(/frac\(\s*([^,]*)\s*,\s*([^)]*)\s*\)/g, (_match, num, den) => {
      const n = num.trim() || '0';
      const d = den.trim() || '1';
      return `((${n})/(${d}))`;
    });
  }
  return cleaned;
}
