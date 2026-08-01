import { create, all } from 'mathjs';

const math = create(all, {});

math.config({
  number: 'number',
  precision: 14,
});

function calcCustomNthRoot(rad: any, deg: any): any {
  const r = Number(rad);
  const d = Number(deg);
  if (isNaN(r) || isNaN(d)) throw new Error('Invalid input to root');
  if (d === 0) throw new Error('Division by zero: root degree cannot be zero');
  if (r === 0) return 0;
  if (r > 0) return Math.pow(r, 1 / d);

  const isOddInt = Math.abs(d - Math.round(d)) < 1e-11 && Math.round(d) % 2 !== 0;
  if (isOddInt) return -Math.pow(Math.abs(r), 1 / d);

  const absPow = Math.pow(Math.abs(r), 1 / d);
  const angle = Math.PI / d;
  return math.complex(absPow * Math.cos(angle), absPow * Math.sin(angle));
}

math.import({
  root: function(deg: any, rad?: any) {
    if (rad === undefined) return calcCustomNthRoot(deg, 2);
    return calcCustomNthRoot(rad, deg);
  },
  nthRoot: function(rad: any, deg?: any) {
    if (deg === undefined) return calcCustomNthRoot(rad, 2);
    return calcCustomNthRoot(rad, deg);
  },
}, { override: true });

export interface EquationResult {
  success: boolean;
  type: 'equation' | 'symbolic' | 'numeric' | 'error';
  value: string;
  formattedDisplay: string;
  error?: string;
}

const KNOWN_FUNCTIONS = new Set([
  'sqrt', 'cbrt', 'nthroot', 'root', 'sin', 'cos', 'tan',
  'asin', 'acos', 'atan', 'log', 'log10', 'ln',
  'abs', 'ans', 'mod', 'pi', 'e', 'i', 'combinations', 'permutations'
]);

/**
 * Tokenize an algebraic expression into numbers, keywords, variables, operators, parentheses.
 */
interface Token {
  type: 'NUMBER' | 'KEYWORD_FN' | 'VAR' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA';
  value: string;
}

export function normalizeSuperscripts(expr: string): string {
  if (!expr) return '';

  let clean = expr
    .replace(/³√\((.*?)\)/g, 'cbrt($1)')
    .replace(/³√([0-9a-zA-Z._]+)/g, 'cbrt($1)')
    .replace(/³√\(/g, 'cbrt(')
    .replace(/³√/g, 'cbrt(')
    .replace(/∛\((.*?)\)/g, 'cbrt($1)')
    .replace(/∛([0-9a-zA-Z._]+)/g, 'cbrt($1)')
    .replace(/∛\(/g, 'cbrt(')
    .replace(/∛/g, 'cbrt(')
    .replace(/sin⁻¹\(/g, 'asin(')
    .replace(/cos⁻¹\(/g, 'acos(')
    .replace(/tan⁻¹\(/g, 'atan(');

  const supMap: Record<string, string> = {
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '⁹': '9',
    '⁻': '-',
    '⁺': '+',
  };

  return clean.replace(/([0-9a-zA-Z_\)]|\b)?([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, (match, prefix, sups) => {
    const converted = sups.split('').map((c) => supMap[c] || c).join('');
    if (prefix) {
      return `${prefix}^(${converted})`;
    }
    return converted;
  });
}

export function lexExpression(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number (including scientific e-notation e.g. 1e100000, 1.23e+5, 2e-10)
    if (/\d/.test(ch) || (ch === '.' && i + 1 < len && /\d/.test(expr[i + 1]))) {
      let numStr = '';
      while (i < len) {
        const c = expr[i];
        if (/\d/.test(c) || c === '.') {
          numStr += c;
          i++;
        } else if (
          (c === 'e' || c === 'E') &&
          i + 1 < len &&
          (/\d/.test(expr[i + 1]) || expr[i + 1] === '+' || expr[i + 1] === '-')
        ) {
          numStr += c;
          i++;
          if (i < len && (expr[i] === '+' || expr[i] === '-')) {
            numStr += expr[i];
            i++;
          }
        } else {
          break;
        }
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    // Identifiers (functions or variables)
    if (/[a-zA-Z_]/.test(ch)) {
      let idStr = '';
      while (i < len && /[a-zA-Z0-9_]/.test(expr[i])) {
        idStr += expr[i];
        i++;
      }

      const lower = idStr.toLowerCase();
      if (KNOWN_FUNCTIONS.has(lower)) {
        tokens.push({ type: 'KEYWORD_FN', value: lower });
      } else {
        // Variable
        tokens.push({ type: 'VAR', value: idStr });
      }
      continue;
    }

    // Parentheses
    if (ch === '(' || ch === '[') {
      tokens.push({ type: 'LPAREN', value: ch });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      tokens.push({ type: 'RPAREN', value: ch });
      i++;
      continue;
    }

    // Comma or semicolon
    if (ch === ',' || ch === ';') {
      tokens.push({ type: 'COMMA', value: ch });
      i++;
      continue;
    }

    // Relational or Math Operators
    if (['=', '<', '>', '!', '+', '-', '*', '/', '^', '%', '≤', '≥'].includes(ch)) {
      let op = ch;
      if (i + 1 < len) {
        const nextCh = expr[i + 1];
        if (
          (ch === '=' && nextCh === '=') ||
          (ch === '<' && nextCh === '=') ||
          (ch === '>' && nextCh === '=') ||
          (ch === '!' && nextCh === '=')
        ) {
          op += nextCh;
          i++;
        }
      }
      tokens.push({ type: 'OP', value: op });
      i++;
      continue;
    }

    // Unknown character, skip
    i++;
  }

  return tokens;
}

/**
 * Preprocess raw user input to normalize visual symbols and insert implicit multiplication (*).
 */
export function preprocessExpression(rawExpr: string): string {
  if (!rawExpr || !rawExpr.trim()) return '';

  let s = normalizeSuperscripts(rawExpr);

  // Visual replacement
  s = s.replace(/×/g, '*');
  s = s.replace(/÷/g, '/');
  s = s.replace(/–|—/g, '-');
  s = s.replace(/%/g, '/100');
  s = s.replace(/π/g, 'pi');
  s = s.replace(/≤/g, '<=');
  s = s.replace(/≥/g, '>=');
  s = s.replace(/≠/g, '!=');
  s = s.replace(/≈/g, '==');
  
  // Handle nth-root conversion e.g. 8√9 or 8ⁿ√9 -> root(8, 9)
  s = s.replace(/([0-9a-zA-Z_.]+|\([^\)]+\))\s*(?:ⁿ√|√)\s*(\([^\)]+\)|[0-9a-zA-Z_.]+)/g, 'root($1, $2)');
  s = s.replace(/ⁿ√\s*(\([^\)]+\)|[0-9a-zA-Z_.]+)/g, 'sqrt($1)');
  s = s.replace(/√\((.*?)\)/g, 'sqrt($1)');
  s = s.replace(/√([a-zA-Z0-9_.]+)/g, 'sqrt($1)');
  s = s.replace(/√/g, 'sqrt');
  s = s.replace(/³√\((.*?)\)/g, 'cbrt($1)');
  s = s.replace(/\bAns\b/gi, 'ans');
  s = s.replace(/\bln\(/g, 'log(');

  const tokens = lexExpression(s);
  if (tokens.length === 0) return '';

  let result = '';

  for (let i = 0; i < tokens.length; i++) {
    const curr = tokens[i];
    const next = i + 1 < tokens.length ? tokens[i + 1] : null;

    let val = curr.value;
    if (curr.value === '<=') val = '<=';
    if (curr.value === '>=') val = '>=';

    result += val;

    if (next) {
      let needMult = false;

      // Rule 1: NUMBER followed by VAR, KEYWORD_FN, or LPAREN
      if (curr.type === 'NUMBER' && (next.type === 'VAR' || next.type === 'KEYWORD_FN' || next.type === 'LPAREN')) {
        needMult = true;
      }
      // Rule 2: RPAREN followed by NUMBER, VAR, KEYWORD_FN, or LPAREN
      else if (curr.type === 'RPAREN' && (next.type === 'NUMBER' || next.type === 'VAR' || next.type === 'KEYWORD_FN' || next.type === 'LPAREN')) {
        needMult = true;
      }
      // Rule 3: VAR followed by NUMBER, VAR, KEYWORD_FN, or LPAREN
      else if (curr.type === 'VAR' && (next.type === 'NUMBER' || next.type === 'VAR' || next.type === 'KEYWORD_FN' || next.type === 'LPAREN')) {
        needMult = true;
      }
      // Rule 4: Constant KEYWORD_FN (pi, e, ans) followed by NUMBER, VAR, KEYWORD_FN, or LPAREN
      else if (['pi', 'e', 'ans'].includes(curr.value) && (next.type === 'NUMBER' || next.type === 'VAR' || next.type === 'KEYWORD_FN' || next.type === 'LPAREN')) {
        needMult = true;
      }

      if (needMult) {
        result += ' * ';
      } else {
        result += ' ';
      }
    }
  }

  return result.trim();
}

/**
 * Check if the input expression contains syntax errors (like unbalanced parens or missing sides)
 */
export function validateSyntax(rawExpr: string): { valid: boolean; error?: string } {
  let openParen = 0;
  for (let i = 0; i < rawExpr.length; i++) {
    if (rawExpr[i] === '(' || rawExpr[i] === '[') openParen++;
    if (rawExpr[i] === ')' || rawExpr[i] === ']') openParen--;
    if (openParen < 0) {
      return { valid: false, error: 'Unbalanced Parentheses: Extra closing bracket' };
    }
  }
  if (openParen > 0) {
    return { valid: false, error: 'Unbalanced Parentheses: Missing closing bracket' };
  }

  if (rawExpr.includes('=')) {
    const parts = rawExpr.split('=');
    if (parts.length > 2) {
      // Multiple = signs
      return { valid: false, error: 'Multiple = signs in equation' };
    }
    if (!parts[0].trim() || !parts[1].trim()) {
      return { valid: false, error: 'Empty side in equation' };
    }
  }

  return { valid: true };
}

/**
 * Extract list of variables from a parsed Math.js AST node
 */
function extractVariables(node: any): string[] {
  const vars = new Set<string>();

  function traverse(n: any) {
    if (!n) return;
    if (n.isSymbolNode) {
      const name = n.name;
      if (!KNOWN_FUNCTIONS.has(name.toLowerCase())) {
        vars.add(name);
      }
    }
    if (n.args) {
      n.args.forEach(traverse);
    }
    if (n.content) {
      traverse(n.content);
    }
  }

  traverse(node);
  return Array.from(vars);
}

/**
 * Helper to convert float number to integer or clean fraction string if close
 */
function formatNumberExact(val: number): string {
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val - Math.round(val)) < 1e-9) {
    return Math.round(val).toString();
  }

  try {
    const f = math.fraction(val);
    const n = typeof f.n === 'bigint' ? Number(f.n) : f.n;
    const d = typeof f.d === 'bigint' ? Number(f.d) : f.d;
    if (d < 100 && d > 1) {
      return `${n}/${d}`;
    }
  } catch {
    // ignore
  }

  return Number(val.toFixed(8)).toString();
}

/**
 * Format mathjs expression back to human readable output with superscripts
 */
function formatPrettySymbolic(exprStr: string): string {
  let prettified = exprStr;
  prettified = prettified.replace(/\*\s*/g, ''); // remove * for implicit mult display
  prettified = prettified.replace(/\^2\b/g, '²');
  prettified = prettified.replace(/\^3\b/g, '³');
  prettified = prettified.replace(/\^4\b/g, '⁴');
  return prettified;
}

/**
 * Solve single variable equation f(x) = 0
 */
function solveSingleVariableEquation(
  eqExprStr: string,
  variableName: string,
  isComplexAllowed = false
): EquationResult {
  try {
    const parsed = math.parse(eqExprStr);
    const scope = { [variableName]: 0 };

    // Function to evaluate expression at x
    const evalAt = (xVal: number): number => {
      try {
        return Number(parsed.evaluate({ [variableName]: xVal }));
      } catch {
        return NaN;
      }
    };

    // Evaluate derivatives at x = 0 to get polynomial coefficients
    const d0 = evalAt(0);

    let dev1Node: any;
    try { dev1Node = math.derivative(parsed, variableName); } catch { dev1Node = null; }
    const d1 = dev1Node ? Number(dev1Node.evaluate({ [variableName]: 0 })) : NaN;

    let dev2Node: any;
    try { dev2Node = dev1Node ? math.derivative(dev1Node, variableName) : null; } catch { dev2Node = null; }
    const d2 = dev2Node ? Number(dev2Node.evaluate({ [variableName]: 0 })) / 2 : NaN;

    let dev3Node: any;
    try { dev3Node = dev2Node ? math.derivative(dev2Node, variableName) : null; } catch { dev3Node = null; }
    const d3 = dev3Node ? Number(dev3Node.evaluate({ [variableName]: 0 })) / 6 : NaN;

    let dev4Node: any;
    try { dev4Node = dev3Node ? math.derivative(dev3Node, variableName) : null; } catch { dev4Node = null; }
    const d4 = dev4Node ? Number(dev4Node.evaluate({ [variableName]: 0 })) / 24 : NaN;

    // Check if degree 1 (Linear)
    const testLinear1 = evalAt(1);
    const testLinear2 = evalAt(10);
    const isLinear =
      !isNaN(d1) &&
      d1 !== 0 &&
      Math.abs((d0 + d1 * 1) - testLinear1) < 1e-7 &&
      Math.abs((d0 + d1 * 10) - testLinear2) < 1e-7;

    if (isLinear) {
      const root = -d0 / d1;
      const formattedRoot = formatNumberExact(root);
      return {
        success: true,
        type: 'equation',
        value: `${variableName} = ${formattedRoot}`,
        formattedDisplay: `${variableName} = ${formattedRoot}`,
      };
    }

    // Check if degree 2 (Quadratic: a*x^2 + b*x + c = 0)
    const isQuadratic =
      !isNaN(d2) &&
      Math.abs(d2) > 1e-9 &&
      Math.abs((d0 + d1 * 2 + d2 * 4) - evalAt(2)) < 1e-6 &&
      Math.abs((d0 + d1 * 3 + d2 * 9) - evalAt(3)) < 1e-6;

    if (isQuadratic) {
      const a = d2;
      const b = d1;
      const c = d0;
      const disc = b * b - 4 * a * c;

      if (disc > 0) {
        let r1 = (-b - Math.sqrt(disc)) / (2 * a);
        let r2 = (-b + Math.sqrt(disc)) / (2 * a);
        if (r1 > r2) [r1, r2] = [r2, r1];

        const str1 = formatNumberExact(r1);
        const str2 = formatNumberExact(r2);

        if (str1 === str2) {
          return {
            success: true,
            type: 'equation',
            value: `${variableName} = ${str1}`,
            formattedDisplay: `${variableName} = ${str1}`,
          };
        }

        return {
          success: true,
          type: 'equation',
          value: `${variableName}₁ = ${str1}\n${variableName}₂ = ${str2}`,
          formattedDisplay: `${variableName}₁ = ${str1}\n${variableName}₂ = ${str2}`,
        };
      } else if (Math.abs(disc) < 1e-10) {
        const root = -b / (2 * a);
        const str = formatNumberExact(root);
        return {
          success: true,
          type: 'equation',
          value: `${variableName} = ${str}`,
          formattedDisplay: `${variableName} = ${str}`,
        };
      } else {
        // Complex roots
        if (!isComplexAllowed) {
          return {
            success: true,
            type: 'equation',
            value: 'No real solution',
            formattedDisplay: 'No real solution',
          };
        }
        const realPart = formatNumberExact(-b / (2 * a));
        const imagPart = formatNumberExact(Math.sqrt(-disc) / (2 * Math.abs(a)));
        return {
          success: true,
          type: 'equation',
          value: `${variableName}₁ = ${realPart} - ${imagPart}i\n${variableName}₂ = ${realPart} + ${imagPart}i`,
          formattedDisplay: `${variableName}₁ = ${realPart} - ${imagPart}i\n${variableName}₂ = ${realPart} + ${imagPart}i`,
        };
      }
    }

    // Check if degree 3 (Cubic: a*x^3 + b*x^2 + c*x + d = 0)
    const isCubic =
      !isNaN(d3) &&
      Math.abs(d3) > 1e-9 &&
      Math.abs((d0 + d1 * 2 + d2 * 4 + d3 * 8) - evalAt(2)) < 1e-5;

    if (isCubic) {
      const a = d3;
      const b = d2;
      const c = d1;
      const d = d0;

      // Cardano's cubic formula
      const p = (3 * a * c - b * b) / (3 * a * a);
      const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);

      const delta = (q / 2) ** 2 + (p / 3) ** 3;
      const roots: number[] = [];

      if (delta < 0) {
        const r = Math.sqrt(-((p / 3) ** 3));
        const phi = Math.acos(-q / (2 * r));
        for (let k = 0; k < 3; k++) {
          const tk = 2 * Math.cbrt(r) * Math.cos((phi + 2 * Math.PI * k) / 3);
          roots.push(tk - b / (3 * a));
        }
      } else {
        const u = Math.cbrt(-q / 2 + Math.sqrt(delta));
        const v = Math.cbrt(-q / 2 - Math.sqrt(delta));
        roots.push(u + v - b / (3 * a));
      }

      roots.sort((x, y) => x - y);
      const uniqueRoots: number[] = [];
      roots.forEach((r) => {
        if (!uniqueRoots.some((u) => Math.abs(u - r) < 1e-6)) {
          uniqueRoots.push(r);
        }
      });

      if (uniqueRoots.length === 1) {
        const str = formatNumberExact(uniqueRoots[0]);
        return {
          success: true,
          type: 'equation',
          value: `${variableName} = ${str}`,
          formattedDisplay: `${variableName} = ${str}`,
        };
      }

      const formattedList = uniqueRoots.map((r, idx) => `${variableName}${idx + 1} = ${formatNumberExact(r)}`).join('\n');
      return {
        success: true,
        type: 'equation',
        value: formattedList,
        formattedDisplay: formattedList,
      };
    }

    // Numerical root search for general non-linear equations
    const foundRoots: number[] = [];
    const step = 0.5;
    for (let x = -50; x <= 50; x += step) {
      const y1 = evalAt(x);
      const y2 = evalAt(x + step);

      if (Math.abs(y1) < 1e-7) {
        foundRoots.push(x);
      } else if (y1 * y2 < 0) {
        // Bisection / Newton
        let low = x;
        let high = x + step;
        let mid = (low + high) / 2;
        for (let iter = 0; iter < 30; iter++) {
          mid = (low + high) / 2;
          const yMid = evalAt(mid);
          if (Math.abs(yMid) < 1e-10) break;
          if (evalAt(low) * yMid < 0) high = mid;
          else low = mid;
        }
        foundRoots.push(mid);
      }
    }

    const uniqueFound: number[] = [];
    foundRoots.forEach((r) => {
      if (!uniqueFound.some((u) => Math.abs(u - r) < 1e-5)) {
        uniqueFound.push(r);
      }
    });

    if (uniqueFound.length > 0) {
      if (uniqueFound.length === 1) {
        const str = formatNumberExact(uniqueFound[0]);
        return {
          success: true,
          type: 'equation',
          value: `${variableName} = ${str}`,
          formattedDisplay: `${variableName} = ${str}`,
        };
      }

      const formattedList = uniqueFound.map((r, idx) => `${variableName}${idx + 1} = ${formatNumberExact(r)}`).join('\n');
      return {
        success: true,
        type: 'equation',
        value: formattedList,
        formattedDisplay: formattedList,
      };
    }

    return {
      success: false,
      type: 'error',
      value: 'No real solution',
      formattedDisplay: 'No real solution',
      error: 'Could not find real roots for equation',
    };
  } catch (err: any) {
    return {
      success: false,
      type: 'error',
      value: 'Equation Error',
      formattedDisplay: 'Equation Error',
      error: err.message || 'Error solving equation',
    };
  }
}

/**
 * Main Symbolic & Equation Resolver Router
 */
export function processSymbolicOrEquation(
  rawExpr: string,
  isComplexAllowed = false
): EquationResult | null {
  const preprocessed = preprocessExpression(rawExpr);
  if (!preprocessed) return null;

  const syntaxCheck = validateSyntax(rawExpr);
  if (!syntaxCheck.valid) {
    return {
      success: false,
      type: 'error',
      value: 'Syntax Error',
      formattedDisplay: syntaxCheck.error || 'Syntax Error',
      error: syntaxCheck.error,
    };
  }

  // Check if expression contains equality or relational operator
  const isEquation = preprocessed.includes('=') && !preprocessed.includes('<=') && !preprocessed.includes('>=') && !preprocessed.includes('!=');
  const isInequality = preprocessed.includes('<') || preprocessed.includes('>') || preprocessed.includes('<=') || preprocessed.includes('>=') || preprocessed.includes('!=');

  // Check if system of equations separated by comma or semicolon
  if (preprocessed.includes(',') || preprocessed.includes(';')) {
    const eqList = preprocessed.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    if (eqList.length > 1 && eqList.every((eq) => eq.includes('='))) {
      // Solve system of equations
      try {
        const varsSet = new Set<string>();
        const eqDiffs: string[] = [];

        for (const eq of eqList) {
          const parts = eq.split('=');
          const diffStr = `(${parts[0]}) - (${parts[1]})`;
          eqDiffs.push(diffStr);
          const parsed = math.parse(diffStr);
          extractVariables(parsed).forEach((v) => varsSet.add(v));
        }

        const varList = Array.from(varsSet).sort();

        if (varList.length === eqList.length) {
          // Build N x N matrix
          const A: number[][] = [];
          const B: number[] = [];

          for (let i = 0; i < eqList.length; i++) {
            const parsedEq = math.parse(eqDiffs[i]);
            const rowA: number[] = [];

            const scopeZeros: Record<string, number> = {};
            varList.forEach((v) => (scopeZeros[v] = 0));
            const cVal = Number(parsedEq.evaluate(scopeZeros));

            for (const v of varList) {
              const devNode = math.derivative(parsedEq, v);
              const coeff = Number(devNode.evaluate(scopeZeros));
              rowA.push(coeff);
            }

            A.push(rowA);
            B.push(-cVal);
          }

          const solMatrix = math.lusolve(A, B) as number[][];
          const solLines = varList.map((v, idx) => `${v} = ${formatNumberExact(solMatrix[idx][0])}`);
          const solStr = solLines.join('\n');

          return {
            success: true,
            type: 'equation',
            value: solStr,
            formattedDisplay: solStr,
          };
        }
      } catch {
        // Fallback
      }
    }
  }

  // Handle single Inequality (e.g., 2x - 4 < 10)
  if (isInequality) {
    try {
      let op = '<=';
      if (preprocessed.includes('<=')) op = '<=';
      else if (preprocessed.includes('>=')) op = '>=';
      else if (preprocessed.includes('!=')) op = '!=';
      else if (preprocessed.includes('<')) op = '<';
      else if (preprocessed.includes('>')) op = '>';

      const parts = preprocessed.split(op);
      const diffStr = `(${parts[0]}) - (${parts[1]})`;
      const parsed = math.parse(diffStr);
      const vars = extractVariables(parsed);

      if (vars.length === 1) {
        const varName = vars[0];
        const devNode = math.derivative(parsed, varName);
        const a = Number(devNode.evaluate({ [varName]: 0 }));
        const b = Number(parsed.evaluate({ [varName]: 0 }));

        // a * x + b op 0 => a * x op -b
        if (a !== 0) {
          let rootVal = -b / a;
          let finalOp = op;

          if (a < 0 && op !== '!=') {
            // Flip inequality
            if (op === '<') finalOp = '>';
            else if (op === '>') finalOp = '<';
            else if (op === '<=') finalOp = '>=';
            else if (op === '>=') finalOp = '<=';
          }

          const formattedRoot = formatNumberExact(rootVal);
          const displayOp = finalOp === '<=' ? '≤' : finalOp === '>=' ? '≥' : finalOp === '!=' ? '≠' : finalOp;
          const ansStr = `${varName} ${displayOp} ${formattedRoot}`;

          return {
            success: true,
            type: 'equation',
            value: ansStr,
            formattedDisplay: ansStr,
          };
        }
      }
    } catch {
      // Fallback
    }
  }

  // Handle single Equation with = (e.g. 2x - 7 = 9 or x^2 + 5x + 6 = 0)
  if (isEquation) {
    const parts = preprocessed.split('=');
    const diffStr = `(${parts[0]}) - (${parts[1]})`;
    let parsed: any;
    try {
      parsed = math.parse(diffStr);
    } catch {
      return {
        success: false,
        type: 'error',
        value: 'Syntax Error',
        formattedDisplay: 'Invalid Equation Syntax',
        error: 'Could not parse equation',
      };
    }

    const vars = extractVariables(parsed);

    if (vars.length === 0) {
      try {
        const lhsVal = Number(math.evaluate(parts[0]));
        const rhsVal = Number(math.evaluate(parts[1]));
        const isIdent = Math.abs(lhsVal - rhsVal) < 1e-10;
        return {
          success: true,
          type: 'equation',
          value: isIdent ? 'True (Identity)' : 'False (No solution)',
          formattedDisplay: isIdent ? 'True (Identity)' : 'False (No solution)',
        };
      } catch {
        return {
          success: false,
          type: 'error',
          value: 'Syntax Error',
          formattedDisplay: 'Invalid Equation',
        };
      }
    }

    if (vars.length === 1) {
      return solveSingleVariableEquation(diffStr, vars[0], isComplexAllowed);
    }
  }

  // Check if expression contains variables without = (Symbolic simplification e.g. 5x + 3x, (x+1)(x+2))
  let parsedExpr: any;
  try {
    parsedExpr = math.parse(preprocessed);
  } catch {
    return null; // Not a symbolic expression, let numeric engine handle or error
  }

  const vars = extractVariables(parsedExpr);
  if (vars.length > 0 && !isEquation && !isInequality) {
    try {
      const simplified = math.simplify(parsedExpr);
      const prettyStr = formatPrettySymbolic(simplified.toString());
      return {
        success: true,
        type: 'symbolic',
        value: prettyStr,
        formattedDisplay: prettyStr,
      };
    } catch {
      // Fallback
    }
  }

  return null;
}
