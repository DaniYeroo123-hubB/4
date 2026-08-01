import {
  parseExpressionToNodes,
  findFractionContext,
  insertFractionAtCursor,
  insertRootAtCursor,
  handleFractionBackspace,
  navigateFraction,
  expandFractionsInExpression,
} from './fractionUtils';
import { evaluateExpression } from './mathEngine';

export function runFractionUtilsTests() {
  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assertEqual(actual: unknown, expected: unknown, label: string) {
    const actStr = JSON.stringify(actual);
    const expStr = JSON.stringify(expected);
    if (actStr === expStr) {
      passed++;
    } else {
      failed++;
      errors.push(`${label}: expected ${expStr}, got ${actStr}`);
    }
  }

  // 1. Test insertion
  const ins1 = insertFractionAtCursor('', 0);
  assertEqual(ins1.newExpr, 'frac(,)', 'Insert fraction into empty string');
  assertEqual(ins1.newPos, 5, 'Cursor position in empty fraction numerator');

  const insRoot = insertRootAtCursor('', 0);
  assertEqual(insRoot.newExpr, 'root(,)', 'Insert root into empty string');
  assertEqual(insRoot.newPos, 5, 'Cursor position in empty root degree');

  const ins2 = insertFractionAtCursor('2 + ', 4);
  assertEqual(ins2.newExpr, '2 + frac(,)', 'Insert fraction after text');
  assertEqual(ins2.newPos, 9, 'Cursor position after text in fraction numerator');

  // 2. Test parsing nodes
  const nodes1 = parseExpressionToNodes('frac(5,3)');
  assertEqual(nodes1.length, 1, 'Parse frac(5,3) node count');
  assertEqual(nodes1[0].type, 'fraction', 'Node type fraction');

  const nodesRoot = parseExpressionToNodes('root(3,8)');
  assertEqual(nodesRoot.length, 1, 'Parse root(3,8) node count');
  assertEqual(nodesRoot[0].type, 'root', 'Node type root');

  // 3. Test find context
  const ctx1 = findFractionContext('frac(5,3)', 5);
  assertEqual(ctx1?.inFraction, true, 'Context inside numerator');
  assertEqual(ctx1?.isNumerator, true, 'Is numerator');

  const ctx2 = findFractionContext('frac(5,3)', 7);
  assertEqual(ctx2?.inFraction, true, 'Context inside denominator');
  assertEqual(ctx2?.isDenominator, true, 'Is denominator');

  // 4. Test expansion
  const exp1 = expandFractionsInExpression('frac(5,3)');
  assertEqual(exp1, '((5)/(3))', 'Expand simple fraction');

  const exp2 = expandFractionsInExpression('frac(frac(1,2), 3)');
  assertEqual(exp2, '((((1)/(2)))/(3))', 'Expand nested fraction');

  const exp3 = expandFractionsInExpression('frac(,3)');
  assertEqual(exp3, '((0)/(3))', 'Expand empty numerator fraction');

  // 5. Test navigation
  const nav1 = navigateFraction('frac(5,3)', 5, 'down');
  assertEqual(nav1.handled, true, 'Navigate down from numerator');

  // 6. Test function backspace
  const bsCos = handleFractionBackspace('cos()', 4);
  assertEqual(bsCos.newExpr, '', 'Backspace inside empty cos()');
  assertEqual(bsCos.newPos, 0, 'Cursor position after deleting cos()');
  assertEqual(nav1.newPos, 7, 'Navigate down position');

  // 7. Test backspace
  const bs1 = handleFractionBackspace('frac(5,3)', 9); // right after ')'
  assertEqual(bs1.newExpr, '', 'Backspace over entire fraction');

  // 8. Test nth-root evaluation
  const res8Root9 = evaluateExpression('root(8, 9)');
  assertEqual(res8Root9.success, true, 'root(8, 9) evaluation success');
  assertEqual(res8Root9.value.substring(0, 7), '1.31607', '8th root of 9 result value');

  const resInfix8Root9 = evaluateExpression('8√9');
  assertEqual(resInfix8Root9.success, true, '8√9 evaluation success');
  assertEqual(resInfix8Root9.value.substring(0, 7), '1.31607', '8√9 result value');

  const resCubeRootNeg8 = evaluateExpression('root(3, -8)');
  assertEqual(resCubeRootNeg8.success, true, 'root(3, -8) evaluation success');
  assertEqual(resCubeRootNeg8.value, '-2', 'root(3, -8) result value');

  // 9. Test percentage evaluation
  const resPct50 = evaluateExpression('50%');
  assertEqual(resPct50.success, true, '50% evaluation success');
  assertEqual(resPct50.value, '0.5', '50% result value');

  const resPctSum = evaluateExpression('10+20%');
  assertEqual(resPctSum.success, true, '10+20% evaluation success');
  assertEqual(resPctSum.value, '10.2', '10+20% result value');

  return { passed, failed, errors };
}
