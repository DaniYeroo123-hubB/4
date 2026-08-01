import {
  gcd,
  simplifyFraction,
  floatToFraction,
  formatMixedNumber,
  formatDMS,
  parseCartesianOrComplex,
  formatPolarCoordinates,
  formatExactExpression,
  formatCalculationResult,
  formatMathOperatorsForDisplay,
} from './resultFormatter';
import { parseFractionDisplay } from '../components/FormattedResultDisplay';

/**
 * Automated Test Suite for Result Formatter & Display Engine
 */
export function runResultFormatterTests(): { passed: number; failed: number; errors: string[] } {
  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assertEqual(actual: any, expected: any, testName: string) {
    const actualStr = JSON.stringify(actual);
    const expectedStr = JSON.stringify(expected);
    if (actualStr === expectedStr) {
      passed++;
    } else {
      failed++;
      errors.push(`[FAILED] ${testName}: Expected ${expectedStr}, got ${actualStr}`);
    }
  }

  // 1. Fraction Simplification & GCD
  assertEqual(simplifyFraction(16, 20), { n: 4, d: 5 }, 'simplifyFraction 16/20 -> 4/5');
  assertEqual(simplifyFraction(18, 24), { n: 3, d: 4 }, 'simplifyFraction 18/24 -> 3/4');
  assertEqual(simplifyFraction(50, 100), { n: 1, d: 2 }, 'simplifyFraction 50/100 -> 1/2');
  assertEqual(simplifyFraction(5, 3), { n: 5, d: 3 }, 'simplifyFraction 5/3');
  assertEqual(gcd(48, 18), 6, 'gcd 48,18');

  // 2. Float to Fraction
  assertEqual(floatToFraction(0.5), { n: 1, d: 2 }, 'floatToFraction 0.5');
  assertEqual(floatToFraction(0.125), { n: 1, d: 8 }, 'floatToFraction 0.125');
  assertEqual(floatToFraction(0.333333333333), { n: 1, d: 3 }, 'floatToFraction 1/3');
  assertEqual(floatToFraction(0.888888888889), { n: 8, d: 9 }, 'floatToFraction 8/9');
  assertEqual(floatToFraction(1.6666666667), { n: 5, d: 3 }, 'floatToFraction 1.6666666667');
  assertEqual(floatToFraction(2.75), { n: 11, d: 4 }, 'floatToFraction 2.75');

  // 3. Mixed Number Engine - Prompt Requirements
  // - Improper Fractions
  assertEqual(formatCalculationResult('5/3', 'mixedFraction'), '1 2/3', 'Mixed Number 5/3 -> 1 2/3');
  assertEqual(formatCalculationResult('8/3', 'mixedFraction'), '2 2/3', 'Mixed Number 8/3 -> 2 2/3');
  assertEqual(formatCalculationResult('7/4', 'mixedFraction'), '1 3/4', 'Mixed Number 7/4 -> 1 3/4');
  assertEqual(formatCalculationResult('17/5', 'mixedFraction'), '3 2/5', 'Mixed Number 17/5 -> 3 2/5');
  assertEqual(formatCalculationResult('22/7', 'mixedFraction'), '3 1/7', 'Mixed Number 22/7 -> 3 1/7');
  assertEqual(formatCalculationResult('10/2', 'mixedFraction'), '5', 'Mixed Number 10/2 -> 5');
  assertEqual(formatCalculationResult('4/2', 'mixedFraction'), '2', 'Mixed Number 4/2 -> 2');
  assertEqual(formatCalculationResult('1/2', 'mixedFraction'), '1/2', 'Mixed Number 1/2 -> 1/2');
  assertEqual(formatCalculationResult('-5/3', 'mixedFraction'), '-1 2/3', 'Mixed Number -5/3 -> -1 2/3');

  // - Decimals to Rational Mixed Fractions
  assertEqual(formatCalculationResult('1.6666666667', 'mixedFraction'), '1 2/3', 'Mixed Number 1.6666666667 -> 1 2/3');
  assertEqual(formatCalculationResult('2.75', 'mixedFraction'), '2 3/4', 'Mixed Number 2.75 -> 2 3/4');
  assertEqual(formatCalculationResult('0.5', 'mixedFraction'), '1/2', 'Mixed Number 0.5 -> 1/2');
  assertEqual(formatCalculationResult('0.125', 'mixedFraction'), '1/8', 'Mixed Number 0.125 -> 1/8');

  // - GCD Fraction Simplification
  assertEqual(formatCalculationResult('18/24', 'mixedFraction'), '3/4', 'Mixed Number 18/24 -> 3/4');
  assertEqual(formatCalculationResult('50/100', 'mixedFraction'), '1/2', 'Mixed Number 50/100 -> 1/2');

  // - Whole Numbers
  assertEqual(formatCalculationResult('8', 'mixedFraction'), '8', 'Mixed Number 8 -> 8');
  assertEqual(formatCalculationResult('100', 'mixedFraction'), '100', 'Mixed Number 100 -> 100');

  // - UI Layout Parsing for Stacked Mixed Fractions
  assertEqual(parseFractionDisplay('1 2/3'), { whole: '1', numerator: '2', denominator: '3' }, 'parseFractionDisplay 1 2/3');
  assertEqual(parseFractionDisplay('2 2/3'), { whole: '2', numerator: '2', denominator: '3' }, 'parseFractionDisplay 2 2/3');
  assertEqual(parseFractionDisplay('-1 2/3'), { whole: '-1', numerator: '2', denominator: '3' }, 'parseFractionDisplay -1 2/3');
  assertEqual(parseFractionDisplay('3/4'), { whole: '', numerator: '3', denominator: '4' }, 'parseFractionDisplay 3/4');
  assertEqual(parseFractionDisplay('100'), null, 'parseFractionDisplay 100 (not fraction)');

  // - Irrational Numbers
  const irrMsg = 'Mixed fraction not available for irrational numbers.';
  assertEqual(formatMixedNumber(Math.PI, 'pi'), irrMsg, 'Mixed Number pi -> irrational error');
  assertEqual(formatMixedNumber(Math.E, 'e'), irrMsg, 'Mixed Number e -> irrational error');
  assertEqual(formatMixedNumber(Math.SQRT2, 'sqrt(2)'), irrMsg, 'Mixed Number sqrt(2) -> irrational error');

  // 4. DMS (Degrees, Minutes, Seconds)
  assertEqual(formatDMS(8.5), "8°30'0\"", 'formatDMS 8.5');
  assertEqual(formatDMS(12.25), "12°15'0\"", 'formatDMS 12.25');
  assertEqual(formatDMS(-12.25), "-12°15'0\"", 'formatDMS -12.25');

  // 5. Polar Coordinates
  assertEqual(parseCartesianOrComplex('(3, 4)'), { x: 3, y: 4 }, 'parseCartesian (3,4)');
  assertEqual(formatPolarCoordinates({ x: 3, y: 4 }, 6), '(5 ∠53.130102°)', 'formatPolarCoordinates (3,4)');

  // 6. Exact Expression
  assertEqual(formatExactExpression(0.5), '1/2', 'formatExactExpression 0.5');
  assertEqual(formatExactExpression(1 / 3), '1/3', 'formatExactExpression 1/3');
  assertEqual(formatExactExpression(Math.SQRT2), '√2', 'formatExactExpression sqrt(2)');

  // 7. Master Display Engine Mode Switching
  assertEqual(formatCalculationResult('0.888888888889', 'decimal', 8, 'none'), '0.88888889', 'Display Decimal 8/9');
  assertEqual(formatCalculationResult('0.5', 'expression'), '1/2', 'Display Expression 0.5');
  assertEqual(formatCalculationResult('1.666666666667', 'mixedFraction'), '1 2/3', 'Display MixedNumber 5/3');
  assertEqual(formatCalculationResult('8.5', 'dms'), "8°30'0\"", 'Display DMS 8.5');
  assertEqual(formatCalculationResult('(3, 4)', 'polar'), '(5 ∠53.130102°)', 'Display Polar (3,4)');
  assertEqual(formatCalculationResult('5', 'polar'), 'N/A (Requires Cartesian (x,y) or Complex)', 'Display Polar for scalar 5');

  // 8. Mathematical Comparison Operators & Exponent Format
  assertEqual(formatMathOperatorsForDisplay('x >= 5'), 'x ≥ 5', 'Operator >= to ≥');
  assertEqual(formatMathOperatorsForDisplay('a <= b'), 'a ≤ b', 'Operator <= to ≤');
  assertEqual(formatMathOperatorsForDisplay('x != 0'), 'x ≠ 0', 'Operator != to ≠');
  assertEqual(formatMathOperatorsForDisplay('y == 10'), 'y = 10', 'Operator == to =');
  assertEqual(formatMathOperatorsForDisplay('x ≈ 5'), 'x ≈ 5', 'Operator ≈ remains ≈');
  assertEqual(formatMathOperatorsForDisplay('1*10^100000'), '1 × 10¹⁰⁰⁰⁰⁰', 'EXP operator 1*10^100000 -> 1 × 10¹⁰⁰⁰⁰⁰');
  assertEqual(formatMathOperatorsForDisplay('1e+100000'), '1 × 10¹⁰⁰⁰⁰⁰', 'Scientific notation 1e+100000 -> 1 × 10¹⁰⁰⁰⁰⁰');
  assertEqual(formatMathOperatorsForDisplay('2.5e-100000'), '2.5 × 10⁻¹⁰⁰⁰⁰⁰', 'Scientific notation 2.5e-100000 -> 2.5 × 10⁻¹⁰⁰⁰⁰⁰');
  assertEqual(formatCalculationResult('1e+100000', 'normal'), '1 × 10¹⁰⁰⁰⁰⁰', 'formatCalculationResult large exponent 1e+100000');
  assertEqual(formatCalculationResult('x >= 10', 'normal'), 'x ≥ 10', 'formatCalculationResult equation >=');

  return { passed, failed, errors };
}
