import { formatNumberWithSeparator } from './mathEngine';

export interface CartesianCoord {
  x: number;
  y: number;
}

export interface Fraction {
  n: number;
  d: number;
}

/**
 * Calculate Greatest Common Divisor
 */
export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

/**
 * Simplify fraction n/d
 */
export function simplifyFraction(n: number, d: number): Fraction {
  if (d === 0) return { n, d };
  if (n === 0) return { n: 0, d: 1 };
  const g = gcd(n, d);
  let num = Math.round(n / g);
  let den = Math.round(d / g);
  if (den < 0) {
    num = -num;
    den = -den;
  }
  return { n: num, d: den };
}

/**
 * Convert floating point value to exact simplified fraction using continued fractions algorithm
 */
export function floatToFraction(val: number, maxDen = 5000, tolerance = 1e-8): Fraction | null {
  if (!isFinite(val) || isNaN(val)) return null;
  if (Number.isInteger(val)) return { n: val, d: 1 };

  const sign = val < 0 ? -1 : 1;
  const absVal = Math.abs(val);

  let h1 = 1, h2 = 0;
  let k1 = 0, k2 = 1;
  let b = absVal;

  for (let i = 0; i < 25; i++) {
    const a = Math.floor(b);
    let aux = h1;
    h1 = a * h1 + h2;
    h2 = aux;
    aux = k1;
    k1 = a * k1 + k2;
    k2 = aux;

    if (k1 > maxDen) break;

    const approx = h1 / k1;
    if (Math.abs(absVal - approx) < tolerance) {
      return simplifyFraction(sign * h1, k1);
    }

    b = 1 / (b - a);
    if (!isFinite(b)) break;
  }

  if (k1 <= maxDen && Math.abs(absVal - h1 / k1) < tolerance) {
    return simplifyFraction(sign * h1, k1);
  }

  return null;
}

/**
 * Format fraction as Mixed Number (e.g., 5/3 -> "1 2/3", 8/3 -> "2 2/3", 17/5 -> "3 2/5")
 */
export function formatMixedNumberFromFraction(frac: Fraction): string {
  if (frac.d === 1) return frac.n.toString();
  const absN = Math.abs(frac.n);
  const whole = Math.floor(absN / frac.d);
  const rem = absN % frac.d;
  const sign = frac.n < 0 ? '-' : '';

  if (rem === 0) return `${sign}${whole}`;
  if (whole === 0) return `${sign}${rem}/${frac.d}`;
  return `${sign}${whole} ${rem}/${frac.d}`;
}

/**
 * Check if an expression or value represents an irrational number (π, e, √2, etc.)
 */
export function isIrrationalExpression(expr: string, val: number): boolean {
  if (Number.isInteger(val)) return false;
  const trimmed = expr.trim().toLowerCase();
  
  if (trimmed === 'pi' || trimmed === 'π' || trimmed === 'e') return true;

  // Check if expression contains pi, π, e or sqrt/√ where value is not a simple rational
  if (trimmed.includes('pi') || trimmed.includes('π') || trimmed.includes('e')) {
    const piFactor = val / Math.PI;
    const piFrac = floatToFraction(piFactor, 100);
    if (piFrac && piFrac.d === 1) return true;
  }

  if (trimmed.includes('sqrt') || trimmed.includes('√')) {
    const sq = val * val;
    // If square is integer or integer ratio but val itself is irrational
    if (Math.abs(sq - Math.round(sq)) < 1e-8 && !Number.isInteger(val)) {
      return true;
    }
  }

  return false;
}

/**
 * Format decimal value to Mixed Number
 */
export function formatMixedNumber(val: number, expressionInput = ''): string {
  if (isNaN(val) || !isFinite(val)) return 'Error';

  if (isIrrationalExpression(expressionInput, val)) {
    return 'Mixed fraction not available for irrational numbers.';
  }

  const frac = floatToFraction(val);
  if (frac) {
    return formatMixedNumberFromFraction(frac);
  }

  return 'Mixed fraction not available for irrational numbers.';
}

/**
 * Convert Decimal degrees to Degrees, Minutes, Seconds (DMS)
 * Example: 8.5 -> 8°30'0", 12.25 -> 12°15'0"
 */
export function formatDMS(deg: number): string {
  if (isNaN(deg) || !isFinite(deg)) return '0°0\'0"';

  const sign = deg < 0 ? '-' : '';
  let absVal = Math.abs(deg);

  let d = Math.floor(absVal);
  let remainderMinutes = (absVal - d) * 60;
  let m = Math.floor(remainderMinutes);
  let remainderSeconds = (remainderMinutes - m) * 60;
  let s = Math.round(remainderSeconds);

  if (s >= 60) {
    s -= 60;
    m += 1;
  }
  if (m >= 60) {
    m -= 60;
    d += 1;
  }

  return `${sign}${d}°${m}'${s}"`;
}

/**
 * Parse string or object to Cartesian coordinate (x,y) or Complex number
 */
export function parseCartesianOrComplex(exprStr: string, resVal?: any): CartesianCoord | null {
  if (resVal && typeof resVal === 'object') {
    if ('re' in resVal || 'im' in resVal) {
      return { x: resVal.re ?? 0, y: resVal.im ?? 0 };
    }
    if ('x' in resVal && 'y' in resVal) {
      return { x: Number(resVal.x), y: Number(resVal.y) };
    }
  }

  const str = exprStr.trim();
  if (!str) return null;

  // Tuple (3, 4) or (3,4) or [3, 4] or 3, 4
  const tupleMatch = str.match(/^\(?\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)?$/);
  if (tupleMatch) {
    return { x: parseFloat(tupleMatch[1]), y: parseFloat(tupleMatch[2]) };
  }

  // Complex 3 + 4i or 3 - 4i or -3 + 4i
  const complexMatch = str.match(/^([+-]?\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)i$/);
  if (complexMatch) {
    const x = parseFloat(complexMatch[1]);
    const sign = complexMatch[2] === '-' ? -1 : 1;
    const y = sign * parseFloat(complexMatch[3]);
    return { x, y };
  }

  // Pure imaginary e.g. 4i or -4i
  const pureImMatch = str.match(/^([+-]?\d+(?:\.\d+)?)i$/);
  if (pureImMatch) {
    return { x: 0, y: parseFloat(pureImMatch[1]) };
  }

  return null;
}

/**
 * Format Cartesian coordinate to Polar coordinate (r ∠ θ°)
 * Example: (3, 4) -> (5 ∠53.130102°)
 */
export function formatPolarCoordinates(coord: CartesianCoord, precision = 6): string {
  const r = Math.hypot(coord.x, coord.y);
  let thetaRad = Math.atan2(coord.y, coord.x);
  let thetaDeg = (thetaRad * 180) / Math.PI;

  const rStr = Number(r.toFixed(precision)).toString();
  const thetaStr = Number(thetaDeg.toFixed(precision)).toString();

  return `(${rStr} ∠${thetaStr}°)`;
}

/**
 * Format exact mathematical expression form
 * Examples: 0.5 -> 1/2, 0.333333333333 -> 1/3, sqrt(2) -> √2, pi -> π
 */
export function formatExactExpression(val: number, rawExpr?: string): string {
  if (rawExpr) {
    const trimmed = rawExpr.trim();
    // If raw expression is a formula like sqrt(2) or 2*pi, convert symbols
    if (trimmed.includes('sqrt') || trimmed.includes('√') || trimmed.includes('pi') || trimmed.includes('π')) {
      let pretty = trimmed
        .replace(/sqrt\(([^)]+)\)/g, '√$1')
        .replace(/sqrt/g, '√')
        .replace(/pi/g, 'π')
        .replace(/\*/g, '');
      return pretty;
    }
  }

  if (!isFinite(val) || isNaN(val)) return 'Error';
  if (Number.isInteger(val)) return val.toString();

  // Try exact fraction
  const frac = floatToFraction(val);
  if (frac && frac.d > 1 && frac.d < 100000) {
    return `${frac.n}/${frac.d}`;
  }

  // Try square root exact form e.g. √2
  const sq = val * val;
  if (Math.abs(sq - Math.round(sq)) < 1e-8 && Math.round(sq) > 0) {
    const roundedSq = Math.round(sq);
    const sign = val < 0 ? '-' : '';
    return `${sign}√${roundedSq}`;
  }

  // Try pi multiple exact form
  const piFactor = val / Math.PI;
  const piFrac = floatToFraction(piFactor, 100);
  if (piFrac) {
    if (piFrac.n === 1 && piFrac.d === 1) return 'π';
    if (piFrac.n === -1 && piFrac.d === 1) return '-π';
    if (piFrac.d === 1) return `${piFrac.n}π`;
    if (piFrac.n === 1) return `π/${piFrac.d}`;
    if (piFrac.n === -1) return `-π/${piFrac.d}`;
    return `${piFrac.n}π/${piFrac.d}`;
  }

  return val.toString();
}

export function toSuperscript(str: string): string {
  const map: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
    '-': '⁻',
    '+': '⁺',
  };
  return str.split('').map((c) => map[c] || c).join('');
}

/**
 * Format mathematical comparison operators and scientific notation for display.
 * Replaces >= with ≥, <= with ≤, != with ≠, == with =, and *10^ or e-notation with × 10 (superscript exponent).
 */
export function formatMathOperatorsForDisplay(expr: string, isAfterExponent = false): string {
  if (!expr) return expr;

  let formatted = expr;

  if (isAfterExponent) {
    formatted = formatted.replace(/^([\+\-0-9]+)/, (match) => toSuperscript(match.replace(/^\+/, '')));
  }

  // Format *10^ with exponent digits/sign into × 10 Superscript
  formatted = formatted.replace(/\*10\^([\+\-0-9]+)/g, (_match, exp) => ` × 10${toSuperscript(exp.replace(/^\+/, ''))}`);

  // Format standalone *10^ (when no exponent typed yet or cursor right after ^)
  formatted = formatted.replace(/\*10\^/g, ' × 10');

  // Format e-notation numbers e.g. 1.23e+5 or 1e-10000 or 1e10000
  formatted = formatted.replace(/([+-]?\d+(?:\.\d+)?)[eE]\+?([+-]?\d+)/g, (_match, base, exp) => `${base} × 10${toSuperscript(exp.replace(/^\+/, ''))}`);

  // Format general ^ exponents with digits e.g. 10^3 -> 10³, 2^-1 -> 2⁻¹
  formatted = formatted.replace(/\^([\+\-0-9]+)/g, (_match, exp) => toSuperscript(exp.replace(/^\+/, '')));

  return formatted
    .replace(/>=/g, '≥')
    .replace(/<=/g, '≤')
    .replace(/!=/g, '≠')
    .replace(/==/g, '=')
    .replace(/\^2\b/g, '²')
    .replace(/\^\(2\)/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/\^\(3\)/g, '³')
    .replace(/\bcbrt\(/g, '³√(')
    .replace(/\bcbrt\b/g, '³√')
    .replace(/∛\(/g, '³√(')
    .replace(/∛/g, '³√')
    .replace(/\bsqrt\(/g, '√(')
    .replace(/\bsqrt\b/g, '√')
    .replace(/\basin\(/g, 'sin⁻¹(')
    .replace(/\bacos\(/g, 'cos⁻¹(')
    .replace(/\batan\(/g, 'tan⁻¹(');
}

/**
 * Master Result Format Display Engine
 * Converts internal calculation result to requested display mode
 */
export function formatCalculationResult(
  rawResultValue: string | number,
  mode: 'normal' | 'decimal' | 'expression' | 'improperFraction' | 'mixedFraction' | 'sci' | 'dms' | 'polar',
  precision = 10,
  thousandSep: 'space' | 'comma' | 'dot' | 'none' = 'space',
  expressionInput = ''
): string {
  if (rawResultValue === '' || rawResultValue === null || rawResultValue === undefined) {
    return '0';
  }

  const strVal = String(rawResultValue).trim();

  // Handle special non-numeric string outputs (equations, errors, symbolic solutions like "x = 5")
  if (
    strVal === 'Syntax Error' ||
    strVal === 'Math Error' ||
    strVal === 'Base Error' ||
    strVal.includes('=') ||
    strVal.includes('No real solution') ||
    strVal.includes('True') ||
    strVal.includes('False')
  ) {
    return formatMathOperatorsForDisplay(strVal);
  }

  // Check if Cartesian coordinate or complex number
  const cartesian = parseCartesianOrComplex(expressionInput) || parseCartesianOrComplex(strVal);

  if (mode === 'polar') {
    if (cartesian) {
      return formatPolarCoordinates(cartesian, precision < 6 ? precision : 6);
    }
    return 'N/A (Requires Cartesian (x,y) or Complex)';
  }

  // Parse numeric value if possible
  const cleanStrVal = strVal.replace(/ /g, '');

  // If already formatted in scientific notation or contains 'e' / 'E' (e.g. 1e+10000, 2.5e-10000)
  if (cleanStrVal.includes('e') || cleanStrVal.includes('E')) {
    if (mode === 'normal' || mode === 'decimal' || mode === 'sci') {
      return formatMathOperatorsForDisplay(cleanStrVal);
    }
  }

  // Check fraction string format like "16/20" or "5/3"
  if (cleanStrVal.includes('/') && !cleanStrVal.includes('.')) {
    const parts = cleanStrVal.split('/');
    if (parts.length === 2) {
      const n = parseInt(parts[0], 10);
      const d = parseInt(parts[1], 10);
      if (!isNaN(n) && !isNaN(d) && d !== 0) {
        const simplified = simplifyFraction(n, d);

        if (mode === 'decimal' || mode === 'normal') {
          const decVal = simplified.n / simplified.d;
          const formattedNum = Number(decVal.toFixed(precision)).toString();
          return formatNumberWithSeparator(formattedNum, thousandSep);
        }
        if (mode === 'mixedFraction') {
          return formatMixedNumberFromFraction(simplified);
        }
        if (mode === 'improperFraction' || mode === 'expression') {
          if (simplified.d === 1) return simplified.n.toString();
          return `${simplified.n}/${simplified.d}`;
        }
        if (mode === 'dms') {
          return formatDMS(simplified.n / simplified.d);
        }
        if (mode === 'sci') {
          return (simplified.n / simplified.d).toExponential(precision);
        }
      }
    }
  }

  const numVal = parseFloat(cleanStrVal);

  if (isNaN(numVal)) {
    return formatMathOperatorsForDisplay(strVal);
  }

  if (!isFinite(numVal)) {
    // Large number that overflowed standard JS float, format directly
    return formatMathOperatorsForDisplay(cleanStrVal);
  }

  // 1. Decimal / Normal
  if (mode === 'decimal' || mode === 'normal') {
    // If numVal is fraction/exact, format with precision
    const formattedNum = Number(numVal.toFixed(precision)).toString();
    return formatNumberWithSeparator(formattedNum, thousandSep);
  }

  // 2. Expression (Exact)
  if (mode === 'expression') {
    return formatExactExpression(numVal, expressionInput);
  }

  // 3. Mixed Number
  if (mode === 'mixedFraction') {
    return formatMixedNumber(numVal, expressionInput);
  }

  // 4. Improper Fraction
  if (mode === 'improperFraction') {
    const frac = floatToFraction(numVal);
    if (frac) {
      if (frac.d === 1) return frac.n.toString();
      return `${frac.n}/${frac.d}`;
    }
    return numVal.toString();
  }

  // 5. Degrees, Minutes, Seconds (DMS)
  if (mode === 'dms') {
    return formatDMS(numVal);
  }

  // 6. Scientific notation
  if (mode === 'sci') {
    return numVal.toExponential(precision);
  }

  return formatNumberWithSeparator(numVal.toString(), thousandSep);
}
