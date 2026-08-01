import { create, all } from 'mathjs';
import { AngleUnit, BaseNumberSystem, DataRange } from '../types';
import { normalizeSuperscripts, processSymbolicOrEquation, preprocessExpression } from './symbolicEngine';
import { expandFractionsInExpression } from './fractionUtils';

const math = create(all, {});

// Config mathjs to use BigNumber with 64-digit precision to support large exponents (up to 100000)
math.config({
  number: 'BigNumber',
  precision: 64,
});

const bigNumberCtor = (math as any).BigNumber;
if (bigNumberCtor && typeof bigNumberCtor.config === 'function') {
  bigNumberCtor.config({
    EXPONENTIAL_AT: [-1e9, 1e9],
    RANGE: [-1e9, 1e9],
  });
}

function customNthRoot(rad: any, deg: any): any {
  let rNum: number;
  let dNum: number;

  if (math.isBigNumber(rad)) {
    rNum = rad.toNumber();
  } else if (typeof rad === 'number') {
    rNum = rad;
  } else {
    rNum = Number(rad);
  }

  if (math.isBigNumber(deg)) {
    dNum = deg.toNumber();
  } else if (typeof deg === 'number') {
    dNum = deg;
  } else {
    dNum = Number(deg);
  }

  if (isNaN(rNum) || isNaN(dNum)) {
    throw new Error('Invalid input to root function');
  }

  if (dNum === 0) {
    throw new Error('Division by zero: root degree cannot be zero');
  }

  if (rNum === 0) {
    if (dNum < 0) {
      throw new Error('Division by zero');
    }
    return math.bignumber ? math.bignumber(0) : 0;
  }

  if (rNum > 0) {
    if (math.bignumber) {
      try {
        const bigR = math.bignumber(rad);
        const bigD = math.bignumber(deg);
        const invD = math.divide(math.bignumber(1), bigD) as any;
        return math.pow(bigR, invD);
      } catch {
        const val = Math.pow(rNum, 1 / dNum);
        return math.bignumber ? math.bignumber(val) : val;
      }
    }
    return Math.pow(rNum, 1 / dNum);
  }

  // Negative base
  const isOddInt = Math.abs(dNum - Math.round(dNum)) < 1e-11 && Math.round(dNum) % 2 !== 0;
  if (isOddInt) {
    const posPow = Math.pow(Math.abs(rNum), 1 / dNum);
    const val = -posPow;
    return math.bignumber ? math.bignumber(val) : val;
  }

  // Complex root for negative base with non-odd degree
  const absPow = Math.pow(Math.abs(rNum), 1 / dNum);
  const angle = Math.PI / dNum;
  const re = absPow * Math.cos(angle);
  const im = absPow * Math.sin(angle);
  return math.complex(re, im);
}

math.import({
  root: function(deg: any, rad?: any) {
    if (rad === undefined) {
      rad = deg;
      deg = 2;
    }
    return customNthRoot(rad, deg);
  },
  nthRoot: function(rad: any, deg?: any) {
    if (deg === undefined) {
      deg = 2;
    }
    return customNthRoot(rad, deg);
  },
}, { override: true });

export interface EvaluationResult {
  success: boolean;
  value: string;
  formattedDisplay: string;
  error?: string;
  isComplex?: boolean;
}

function formatSciValForDisplay(val: string): string {
  return val.replace(/([+-]?\d+(?:\.\d+)?)[eE]\+?([+-]?\d+)/g, (_m, base, exp) => {
    const map: Record<string, string> = {
      '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
      '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
      '-': '⁻', '+': '⁺',
    };
    const supExp = exp.split('').map((c: string) => map[c] || c).join('');
    return `${base} × 10${supExp}`;
  });
}

/**
  * Fallback parser for large scientific expressions and exponents
  */
export function tryScientificFallback(rawExpr: string): EvaluationResult | null {
  if (!rawExpr || !rawExpr.trim()) return null;

  let cleaned = normalizeSuperscripts(rawExpr);
  cleaned = cleaned.replace(/×/g, '*').replace(/÷/g, '/').replace(/–/g, '-').replace(/\s+/g, '');

  // 1. Check direct power pattern e.g. 1*10^1000, 2.5*10^100000, 10^100000, 1e100000
  const sciMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)?(?:\*10\^|\*10\^\(?|e|\*10\^\+?)([+-]?\d+)\)?$/i);
  if (sciMatch) {
    let coeff = sciMatch[1];
    if (!coeff || coeff === '+') coeff = '1';
    if (coeff === '-') coeff = '-1';
    const exp = sciMatch[2];
    const val = `${coeff}e${exp}`;
    return {
      success: true,
      value: val,
      formattedDisplay: formatSciValForDisplay(val),
    };
  }

  // 2. Check 10^(exp)
  const tenPowMatch = cleaned.match(/^10\^\(?([+-]?\d+)\)?$/i);
  if (tenPowMatch) {
    const exp = tenPowMatch[1];
    const val = `1e${exp}`;
    return {
      success: true,
      value: val,
      formattedDisplay: formatSciValForDisplay(val),
    };
  }

  // 3. Check simple power base^exp e.g. 2^10000
  const powerMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\^\(?([+-]?\d+)\)?$/);
  if (powerMatch) {
    const base = parseFloat(powerMatch[1]);
    const exp = parseFloat(powerMatch[2]);
    if (!isNaN(base) && !isNaN(exp)) {
      if (base === 10) {
        const val = `1e${exp}`;
        return { success: true, value: val, formattedDisplay: formatSciValForDisplay(val) };
      }
      const log10Val = exp * Math.log10(Math.abs(base));
      if (isFinite(log10Val)) {
        const exp10 = Math.floor(log10Val);
        const mantissa = Math.pow(10, log10Val - exp10) * (base < 0 && Math.abs(exp) % 2 === 1 ? -1 : 1);
        const val = `${mantissa.toFixed(4)}e${exp10}`;
        return { success: true, value: val, formattedDisplay: formatSciValForDisplay(val) };
      }
    }
  }

  return null;
}

/**
 * Format raw number with thousand separators according to user settings
 */
export function formatNumberWithSeparator(
  numStr: string,
  separator: 'space' | 'comma' | 'dot' | 'none' = 'space'
): string {
  if (!numStr || isNaN(Number(numStr.replace(/ /g, '')))) return numStr;
  
  // If scientific notation e.g. 1.23e+4
  if (numStr.includes('e') || numStr.includes('E')) return numStr;

  const parts = numStr.split('.');
  const sepChar = separator === 'space' ? ' ' : separator === 'comma' ? ',' : separator === 'dot' ? '.' : '';
  const decimalSep = separator === 'dot' ? ',' : '.';

  if (sepChar) {
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, sepChar);
  }

  return parts.join(decimalSep);
}

/**
 * Convert angle based on active unit (DEG, RAD, GRAD)
 */
function normalizeAngleToRad(val: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (val * Math.PI) / 180;
  if (unit === 'GRAD') return (val * Math.PI) / 200;
  return val; // RAD
}

function normalizeRadToAngle(val: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (val * 180) / Math.PI;
  if (unit === 'GRAD') return (val * 200) / Math.PI;
  return val; // RAD
}

/**
 * Prepare expression string for mathjs parsing
 */
export function sanitizeExpression(
  expr: string,
  angleUnit: AngleUnit,
  baseSystem: BaseNumberSystem,
  dataRange: DataRange
): string {
  let cleaned = normalizeSuperscripts(expr);
  cleaned = expandFractionsInExpression(cleaned);
  cleaned = preprocessExpression(cleaned);
  if (!cleaned) cleaned = normalizeSuperscripts(expr);

  cleaned = cleaned.replace(/×/g, '*');
  cleaned = cleaned.replace(/÷/g, '/');
  cleaned = cleaned.replace(/–/g, '-');
  cleaned = cleaned.replace(/%/g, '/100');

  // Handle scientific notation *10^ without trailing exponent digits e.g. "1*10^" -> "1*10^0", "1*10^-" -> "1*10^-0"
  cleaned = cleaned.replace(/\*10\^\+?(?!\d|\()/g, '*10^0');
  cleaned = cleaned.replace(/\*10\^-(?!\d|\()/g, '*10^-0');
  cleaned = cleaned.replace(/π/g, 'pi');
  // Convert raw infix nth-roots e.g. 8√9 or 8ⁿ√9 -> root(8, 9)
  cleaned = cleaned.replace(/([0-9a-zA-Z_.]+|\([^\)]+\))\s*(?:ⁿ√|√)\s*(\([^\)]+\)|[0-9a-zA-Z_.]+)/g, 'root($1, $2)');
  cleaned = cleaned.replace(/ⁿ√\s*(\([^\)]+\)|[0-9a-zA-Z_.]+)/g, 'sqrt($1)');

  cleaned = cleaned.replace(/³√\((.*?)\)/g, 'cbrt($1)');
  cleaned = cleaned.replace(/³√([0-9a-zA-Z._]+)/g, 'cbrt($1)');
  cleaned = cleaned.replace(/∛\((.*?)\)/g, 'cbrt($1)');
  cleaned = cleaned.replace(/∛([0-9a-zA-Z._]+)/g, 'cbrt($1)');
  cleaned = cleaned.replace(/√\((.*?)\)/g, 'sqrt($1)');
  cleaned = cleaned.replace(/√([0-9a-zA-Z._]+)/g, 'sqrt($1)');
  cleaned = cleaned.replace(/sin⁻¹\(/g, 'asin(');
  cleaned = cleaned.replace(/cos⁻¹\(/g, 'acos(');
  cleaned = cleaned.replace(/tan⁻¹\(/g, 'atan(');

  // Normalize root(,) arguments
  cleaned = cleaned.replace(/root\s*\(\s*,\s*([^)]+)\)/g, 'root(2, $1)');
  cleaned = cleaned.replace(/root\s*\(\s*([^,]+)\s*,\s*\)/g, 'root($1, 0)');
  cleaned = cleaned.replace(/root\s*\(\s*,\s*\)/g, 'root(2, 0)');

  cleaned = cleaned.replace(/Ans/g, 'ans');
  cleaned = cleaned.replace(/mod/g, 'mod');
  cleaned = cleaned.replace(/\bln\(/g, 'log(');
  cleaned = cleaned.replace(/(\d+(\.\d+)?|\w+)\s*nCr\s*(\d+(\.\d+)?|\w+)/gi, 'combinations($1, $3)');
  cleaned = cleaned.replace(/(\d+(\.\d+)?|\w+)\s*nPr\s*(\d+(\.\d+)?|\w+)/gi, 'permutations($1, $3)');

  return cleaned;
}

/**
 * Evaluate mathematical expressions safely
 */
export function evaluateExpression(
  expression: string,
  angleUnit: AngleUnit = 'DEG',
  baseSystem: BaseNumberSystem = 'DEC',
  dataRange: DataRange = 'Real',
  precision: number = 10,
  thousandSep: 'space' | 'comma' | 'dot' | 'none' = 'space',
  lastAns: string = '0'
): EvaluationResult {
  if (!expression.trim()) {
    return { success: true, value: '0', formattedDisplay: '0' };
  }

  try {
    // Handle Base-N conversions
    if (baseSystem !== 'DEC') {
      return evaluateBaseN(expression, baseSystem);
    }

    // First, check if expression contains variables, equations, or inequalities
    const symRes = processSymbolicOrEquation(expression, dataRange === 'Complex');
    if (symRes) {
      if (symRes.success) {
        return {
          success: true,
          value: symRes.value,
          formattedDisplay: symRes.formattedDisplay,
        };
      } else {
        return {
          success: false,
          value: symRes.value || 'Syntax Error',
          formattedDisplay: symRes.formattedDisplay || 'Syntax Error',
          error: symRes.error || 'Syntax Error',
        };
      }
    }

    let parsedAns: any = 0;
    try {
      if (lastAns && (lastAns.includes('e') || lastAns.includes('E') || lastAns.length > 15)) {
        parsedAns = math.bignumber ? math.bignumber(lastAns) : parseFloat(lastAns);
      } else {
        parsedAns = parseFloat(lastAns) || 0;
      }
    } catch {
      parsedAns = 0;
    }

    const scope = {
      ans: parsedAns,
      pi: math.bignumber ? math.bignumber('3.1415926535897932384626433832795028841971693993751058209749445923078164') : Math.PI,
      e: math.bignumber ? math.bignumber('2.7182818284590452353602874713526624977572470936999595749669676277240766') : Math.E,
      i: math.complex(0, 1),
    };

    // Replace trigonometric functions to respect DEG / RAD / GRAD mode using high precision expressions
    let parsedExpr = sanitizeExpression(expression, angleUnit, baseSystem, dataRange);

    if (angleUnit !== 'RAD') {
      const angleExpr = angleUnit === 'DEG' ? '(pi / 180)' : '(pi / 200)';
      const invExpr = angleUnit === 'DEG' ? '(180 / pi)' : '(200 / pi)';

      // Wrap trig arguments
      parsedExpr = parsedExpr.replace(/\bsin\(([^)]+)\)/g, `sin(($1) * ${angleExpr})`);
      parsedExpr = parsedExpr.replace(/\bcos\(([^)]+)\)/g, `cos(($1) * ${angleExpr})`);
      parsedExpr = parsedExpr.replace(/\btan\(([^)]+)\)/g, `tan(($1) * ${angleExpr})`);

      // Inverse trig result conversion
      parsedExpr = parsedExpr.replace(/\basin\(([^)]+)\)/g, `(asin($1) * ${invExpr})`);
      parsedExpr = parsedExpr.replace(/\bacos\(([^)]+)\)/g, `(acos($1) * ${invExpr})`);
      parsedExpr = parsedExpr.replace(/\batan\(([^)]+)\)/g, `(atan($1) * ${invExpr})`);
    }

    const compiled = math.compile(parsedExpr);
    let result = compiled.evaluate(scope);

    // Format output
    if (math.isComplex(result)) {
      const reVal = Number(result.re);
      const imVal = Number(result.im);
      const re = Math.abs(reVal) < 1e-12 ? 0 : reVal;
      const im = Math.abs(imVal) < 1e-12 ? 0 : imVal;
      
      let resStr = '';
      if (re !== 0 || im === 0) resStr += math.format(re, { precision });
      if (im !== 0) {
        const imSign = im > 0 ? (re !== 0 ? ' + ' : '') : (re !== 0 ? ' - ' : '-');
        const absIm = Math.abs(im) === 1 ? '' : math.format(Math.abs(im), { precision });
        resStr += `${imSign}${absIm}i`;
      }
      return {
        success: true,
        value: resStr,
        formattedDisplay: resStr,
        isComplex: true,
      };
    }

    if (math.isBigNumber(result)) {
      if (!result.isFinite()) {
        return { success: false, value: 'Math Error', formattedDisplay: 'Math Error', error: 'Overflow or undefined' };
      }

      // Format BigNumber result using math.format
      const strVal = math.format(result, { lowerExp: -12, upperExp: 12, precision });
      const formatted = formatNumberWithSeparator(strVal, thousandSep);

      return {
        success: true,
        value: strVal,
        formattedDisplay: formatted,
      };
    }

    if (typeof result === 'number') {
      if (!isFinite(result)) {
        try {
          const bigRes = math.bignumber(parsedExpr);
          const strVal = math.format(bigRes, { lowerExp: -12, upperExp: 12, precision });
          return {
            success: true,
            value: strVal,
            formattedDisplay: formatNumberWithSeparator(strVal, thousandSep),
          };
        } catch {
          const fallback = tryScientificFallback(expression);
          if (fallback) return fallback;
          return { success: false, value: 'Math Error', formattedDisplay: 'Math Error', error: 'Division by zero or overflow' };
        }
      }
      // Round small precision artifacts
      if (Math.abs(result) < 1e-14 && result !== 0) result = 0;

      const numVal = Number(math.format(result, { precision }));
      const strVal = numVal.toString();
      const formatted = formatNumberWithSeparator(strVal, thousandSep);

      return {
        success: true,
        value: strVal,
        formattedDisplay: formatted,
      };
    }

    if (typeof result === 'boolean') {
      return { success: true, value: result ? '1' : '0', formattedDisplay: result ? '1' : '0' };
    }

    const strRes = String(result);
    return { success: true, value: strRes, formattedDisplay: strRes };
  } catch (err: unknown) {
    const fallback = tryScientificFallback(expression);
    if (fallback) return fallback;
    const msg = err instanceof Error ? err.message : 'Syntax Error';
    return {
      success: false,
      value: 'Syntax Error',
      formattedDisplay: 'Syntax Error',
      error: msg,
    };
  }
}

/**
 * Base-N evaluator (BIN, OCT, DEC, HEX)
 */
function evaluateBaseN(expression: string, base: BaseNumberSystem): EvaluationResult {
  try {
    let clean = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/–/g, '-').trim();

    // Map operators
    clean = clean.replace(/AND/gi, '&').replace(/OR/gi, '|').replace(/XOR/gi, '^').replace(/NOT/gi, '~');

    // Parse base integers
    const radix = base === 'BIN' ? 2 : base === 'OCT' ? 8 : base === 'HEX' ? 16 : 10;
    
    // Evaluate via JS BigInt or integer math
    // Simple integer evaluation
    let numVal = parseInt(clean, radix);
    if (isNaN(numVal)) {
      // Try evaluating as mathematical expression
      numVal = Math.floor(math.evaluate(clean) || 0);
    }

    const resHex = numVal.toString(16).toUpperCase();
    const resDec = numVal.toString(10);
    const resOct = numVal.toString(8);
    const resBin = numVal.toString(2);

    let display = resDec;
    if (base === 'BIN') display = resBin;
    if (base === 'OCT') display = resOct;
    if (base === 'HEX') display = resHex;

    return {
      success: true,
      value: display,
      formattedDisplay: display,
    };
  } catch (err) {
    return { success: false, value: 'Base Error', formattedDisplay: 'Base Error' };
  }
}

/**
 * Numerical Derivative d/dx f(x) at x
 */
export function calculateDerivative(fnExpr: string, xVal: number): number {
  const h = 0.00001;
  const fPlus = math.evaluate(fnExpr, { x: xVal + h });
  const fMinus = math.evaluate(fnExpr, { x: xVal - h });
  return (fPlus - fMinus) / (2 * h);
}

/**
 * Definite Integral ∫ f(x) dx from a to b via Simpson's Rule
 */
export function calculateIntegral(fnExpr: string, a: number, b: number, n = 100): number {
  const h = (b - a) / n;
  let sum = math.evaluate(fnExpr, { x: a }) + math.evaluate(fnExpr, { x: b });

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    const factor = i % 2 === 0 ? 2 : 4;
    sum += factor * math.evaluate(fnExpr, { x });
  }

  return (h / 3) * sum;
}

/**
 * Convert Decimal to Fraction string (a b/c or d/c)
 */
export function toFractionString(val: number, improper = false): string {
  try {
    const f = math.fraction(val);
    const n = typeof f.n === 'bigint' ? Number(f.n) : f.n;
    const d = typeof f.d === 'bigint' ? Number(f.d) : f.d;

    if (d === 1) return n.toString();

    if (improper) {
      return `${n}/${d}`;
    } else {
      const whole = Math.floor(Math.abs(n) / d);
      const rem = Math.abs(n) % d;
      const sign = n < 0 ? '-' : '';
      if (whole === 0) return `${sign}${rem}/${d}`;
      return `${sign}${whole} ${rem}/${d}`;
    }
  } catch {
    return val.toString();
  }
}

/**
 * Convert Degrees Decimal to D°M'S"
 */
export function toDMS(deg: number): string {
  const absolute = Math.abs(deg);
  const degrees = Math.floor(absolute);
  const minutesNotTruncated = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesNotTruncated);
  const seconds = Math.round((minutesNotTruncated - minutes) * 60);

  const sign = deg < 0 ? '-' : '';
  return `${sign}${degrees}°${minutes}'${seconds}"`;
}

/**
 * Convert value to Polar coordinates string (r ∠ θ)
 */
export function toPolarString(val: number): string {
  if (isNaN(val)) return '0 ∠ 0';
  const r = Math.abs(val);
  const theta = val < 0 ? 180 : 0;
  return `${r} ∠ ${theta}`;
}
