/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { CalculatorState, HistoryItem, PhysicalConstant, ThemeMode, FontStyle } from './types';
import { evaluateExpression, tryScientificFallback } from './utils/mathEngine';
import { formatCalculationResult } from './utils/resultFormatter';
import {
  findFractionContext,
  insertFractionAtCursor,
  insertRootAtCursor,
  insertMixedFractionAtCursor,
  handleFractionBackspace,
  navigateFraction,
} from './utils/fractionUtils';
import { HeaderDisplay } from './components/HeaderDisplay';
import { Keypad } from './components/Keypad';
import { MenuDropdown } from './components/MenuDropdown';
import { ThemeModal } from './components/ThemeModal';
import { TextStyleModal } from './components/TextStyleModal';
import { HistoryModal } from './components/HistoryModal';
import { QuickTourModal } from './components/QuickTourModal';
import { ConstantsModal } from './components/ConstantsModal';
import { ConverterModal } from './components/ConverterModal';
import { MatrixModal } from './components/MatrixModal';
import { EquationSolverModal } from './components/EquationSolverModal';
import { EquationsMenuModal } from './components/EquationsMenuModal';
import { ResultFormatModal } from './components/ResultFormatModal';
import { AboutModal } from './components/AboutModal';
import { SiPrefixModal } from './components/SiPrefixModal';

export default function App() {
  const [calcState, setCalcState] = useState<CalculatorState>(() => {
    const savedTheme = localStorage.getItem('calc_theme') as ThemeMode;
    const savedFontStyle = localStorage.getItem('calc_font_style') as FontStyle;
    return {
      expression: '',
      cursorPosition: 0,
      result: '0',
      lastAns: '0',
      memory: 0,
      isShift: false,
      isHyp: false,
      angleUnit: 'GRAD',
      baseSystem: 'DEC',
      inputMethod: 'Classic',
      dataRange: 'Real',
      layout: 'Compact',
      theme: savedTheme || 'Amoled',
      fontStyle: savedFontStyle || 'Standard',
      precision: 10,
      thousandSeparator: 'space',
      resultDisplayMode: 'normal',
      hapticFeedback: true,
      soundEffects: true,
      rpnStack: [],
    };
  });

  // Sample history matching screenshot 1
  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: '1',
      expression: '3 000 000 000',
      result: '3 000 000 000',
      timestamp: '2026-07-27T10:00:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
    {
      id: '2',
      expression: '100 000 × 100',
      result: '10 000 000',
      timestamp: '2026-07-27T10:05:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
    {
      id: '3',
      expression: '39 – 22',
      result: '17',
      timestamp: '2026-07-27T10:10:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
    {
      id: '4',
      expression: '17 – 4',
      result: '13',
      timestamp: '2026-07-27T10:15:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
    {
      id: '5',
      expression: '40 – 24',
      result: '16',
      timestamp: '2026-07-27T10:20:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
    {
      id: '6',
      expression: '10 000 + 700 000 + 400 000 + 300 000 + 300 000',
      result: '1 710 000',
      timestamp: '2026-07-27T10:25:00Z',
      dateGroup: 'Monday 27 July, 2026',
    },
  ]);

  // Modal Visibility States
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [tourKeyHighlight, setTourKeyHighlight] = useState<string | undefined>(undefined);

  // Auto-enable Quick Tour on first visit
  useEffect(() => {
    const tourSeen = localStorage.getItem('calc_quick_tour_seen');
    if (!tourSeen) {
      setActiveModal('tour');
      setTourKeyHighlight('btn-shift');
      localStorage.setItem('calc_quick_tour_seen', 'true');
    }
  }, []);

  // Save settings when theme or fontStyle changes
  useEffect(() => {
    if (calcState.theme) {
      localStorage.setItem('calc_theme', calcState.theme);
    }
  }, [calcState.theme]);

  useEffect(() => {
    if (calcState.fontStyle) {
      localStorage.setItem('calc_font_style', calcState.fontStyle);
    }
  }, [calcState.fontStyle]);

  // Real-time Live Calculation Effect
  useEffect(() => {
    const rawExpr = calcState.expression.trim();
    if (!rawExpr) {
      setCalcState((prev) => {
        if (prev.result === '0') return prev;
        return { ...prev, result: '0' };
      });
      return;
    }

    const res = evaluateExpression(
      rawExpr,
      calcState.angleUnit,
      calcState.baseSystem,
      calcState.dataRange,
      calcState.precision,
      calcState.thousandSeparator,
      calcState.lastAns
    );

    let finalDisplay = '';

    if (res.success) {
      const mode = calcState.resultDisplayMode || 'normal';
      finalDisplay = formatCalculationResult(
        res.value,
        mode,
        calcState.precision,
        calcState.thousandSeparator,
        rawExpr
      );
    } else {
      const fallbackRes = tryScientificFallback(rawExpr);
      if (fallbackRes) {
        finalDisplay = fallbackRes.formattedDisplay;
      } else {
        finalDisplay = '';
      }
    }

    setCalcState((prev) => {
      if (prev.result === finalDisplay) return prev;
      return { ...prev, result: finalDisplay };
    });
  }, [
    calcState.expression,
    calcState.angleUnit,
    calcState.baseSystem,
    calcState.dataRange,
    calcState.precision,
    calcState.thousandSeparator,
    calcState.resultDisplayMode,
    calcState.lastAns,
  ]);

  // Date formatter for History Items
  const getFormattedDateGroup = () => {
    const d = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    return d.toLocaleDateString('en-GB', options);
  };

  // Helper to insert text at cursor position
  const insertTextAtCursor = useCallback((textToInsert: string) => {
    setCalcState((prev) => {
      const expr = prev.expression;
      const curPos = prev.cursorPosition ?? expr.length;
      const pos = Math.max(0, Math.min(curPos, expr.length));
      const before = expr.slice(0, pos);
      const after = expr.slice(pos);

      let newExpr: string;
      let newPos: number;

      if (textToInsert.endsWith('(')) {
        // Functions requiring parens automatically insert both '(' and ')' with cursor placed inside
        newExpr = before + textToInsert + ')' + after;
        newPos = pos + textToInsert.length;
      } else if (textToInsert === ')' && after.startsWith(')')) {
        // If typing ')' when cursor is already right before an existing ')', step over it
        newExpr = expr;
        newPos = pos + 1;
      } else {
        newExpr = before + textToInsert + after;
        newPos = pos + textToInsert.length;
      }

      return {
        ...prev,
        expression: newExpr,
        cursorPosition: newPos,
        isShift: false,
      };
    });
  }, []);

  // Evaluation trigger
  const handleEvaluate = useCallback(() => {
    const rawExpr = calcState.expression.trim();
    if (!rawExpr) return;

    const res = evaluateExpression(
      rawExpr,
      calcState.angleUnit,
      calcState.baseSystem,
      calcState.dataRange,
      calcState.precision,
      calcState.thousandSeparator,
      calcState.lastAns
    );

    let finalDisplay = '';
    let valStr = res.value;

    if (res.success) {
      const mode = calcState.resultDisplayMode || 'normal';
      finalDisplay = formatCalculationResult(
        res.value,
        mode,
        calcState.precision,
        calcState.thousandSeparator,
        rawExpr
      );

      const newItem: HistoryItem = {
        id: Date.now().toString(),
        expression: rawExpr,
        result: finalDisplay,
        timestamp: new Date().toISOString(),
        dateGroup: getFormattedDateGroup(),
      };

      setHistory((prev) => [newItem, ...prev]);
      setCalcState((prev) => ({
        ...prev,
        result: finalDisplay,
        lastAns: valStr,
        cursorPosition: prev.expression.length,
        isShift: false,
      }));
    } else {
      const fallbackRes = tryScientificFallback(rawExpr);
      if (fallbackRes) {
        finalDisplay = fallbackRes.formattedDisplay;
        valStr = fallbackRes.value;
      } else {
        finalDisplay = res.formattedDisplay || 'Syntax Error';
        valStr = res.value || 'Syntax Error';
      }

      setCalcState((prev) => ({
        ...prev,
        result: finalDisplay,
        lastAns: valStr,
        isShift: false,
      }));
    }
  }, [calcState]);

  // Keypress Handler
  const handleKeyPress = useCallback(
    (key: string, isShiftActive: boolean) => {
      // 1. SHIFT Key
      if (key === 'SHIFT') {
        setCalcState((prev) => ({ ...prev, isShift: !prev.isShift }));
        return;
      }

      // 2. Clear (AC)
      if (key === 'AC') {
        setCalcState((prev) => ({
          ...prev,
          expression: '',
          cursorPosition: 0,
          result: '0',
          isShift: false,
        }));
        return;
      }

      // 3. Left Arrow (◄)
      if (key === '◄') {
        setCalcState((prev) => {
          const expr = prev.expression;
          const curPos = prev.cursorPosition ?? expr.length;
          const nextPos = isShiftActive ? 0 : Math.max(0, curPos - 1);
          return { ...prev, cursorPosition: nextPos, isShift: false };
        });
        return;
      }

      // 4. Right Arrow (►)
      if (key === '►') {
        setCalcState((prev) => {
          const expr = prev.expression;
          const curPos = prev.cursorPosition ?? expr.length;
          const nextPos = isShiftActive ? expr.length : Math.min(expr.length, curPos + 1);
          return { ...prev, cursorPosition: nextPos, isShift: false };
        });
        return;
      }

      // 5. Backspace (⌫)
      if (key === '⌫') {
        setCalcState((prev) => {
          const expr = prev.expression;
          const curPos = prev.cursorPosition ?? expr.length;
          const { newExpr, newPos } = handleFractionBackspace(expr, curPos);
          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newPos,
            isShift: false,
          };
        });
        return;
      }

      // 6. Equal / Calculate
      if (key === '=') {
        if (isShiftActive) {
          insertTextAtCursor(' <= ');
        } else {
          handleEvaluate();
        }
        return;
      }

      // 7. DRG Mode Toggle
      if (key === 'DRG') {
        setCalcState((prev) => {
          const nextUnit = prev.angleUnit === 'DEG' ? 'RAD' : prev.angleUnit === 'RAD' ? 'GRAD' : 'DEG';
          return { ...prev, angleUnit: nextUnit, isShift: false };
        });
        return;
      }

      // 8. MENU Button
      if (key === 'MENU') {
        setActiveModal('menu');
        setCalcState((prev) => ({ ...prev, isShift: false }));
        return;
      }

      // 9. Scientific Notation EXP Button / Modals / Tool Shortcuts
      if (key === 'EXP') {
        if (isShiftActive) {
          setActiveModal('siPrefix');
          setCalcState((prev) => ({ ...prev, isShift: false }));
          return;
        }
        setCalcState((prev) => {
          const expr = prev.expression;
          const curPos = prev.cursorPosition ?? expr.length;

          if (!expr.trim()) {
            return {
              ...prev,
              expression: '1*10^',
              cursorPosition: 5,
              isShift: false,
            };
          }

          const textBefore = expr.slice(0, curPos).trim();
          const lastChar = textBefore.length > 0 ? textBefore[textBefore.length - 1] : '';

          const isOperatorOrGrouping =
            !lastChar ||
            ['+', '-', '×', '÷', '*', '/', '^', '(', ',', '=', '<', '>', '%'].includes(lastChar);

          const tokenToInsert = isOperatorOrGrouping ? '1*10^' : '*10^';
          const before = expr.slice(0, curPos);
          const after = expr.slice(curPos);
          const newExpr = before + tokenToInsert + after;
          const newPos = curPos + tokenToInsert.length;

          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newPos,
            isShift: false,
          };
        });
        return;
      }
      if (key === '📷' || key === 'CNST') {
        setActiveModal('cnst');
        setCalcState((prev) => ({ ...prev, isShift: false }));
        return;
      }
      if (key === 'CONV') {
        setActiveModal('conv');
        setCalcState((prev) => ({ ...prev, isShift: false }));
        return;
      }
      if (key === '[ █ ]' || key === 'MTRX') {
        setActiveModal('mtrx');
        setCalcState((prev) => ({ ...prev, isShift: false }));
        return;
      }
      if (key === 'XY,M') {
        if (isShiftActive) {
          setActiveModal('history');
          setCalcState((prev) => ({ ...prev, isShift: false }));
          return;
        }
        insertTextAtCursor(',');
        return;
      }

      // 10. Memory operations
      if (key === 'MR') {
        if (isShiftActive) {
          // M+
          setCalcState((prev) => ({ ...prev, memory: prev.memory + parseFloat(prev.result || '0'), isShift: false }));
        } else {
          // Recall
          insertTextAtCursor(calcState.memory.toString());
        }
        return;
      }
      if (key === 'x→M') {
        if (isShiftActive) {
          // M-
          setCalcState((prev) => ({ ...prev, memory: prev.memory - parseFloat(prev.result || '0'), isShift: false }));
        } else {
          // Store
          setCalcState((prev) => ({ ...prev, memory: parseFloat(prev.result || '0'), isShift: false }));
        }
        return;
      }

      // 11. Special Math Conversions (Fraction / DMS / Sci)
      if (key === 'D°M\'S') {
        setCalcState((prev) => ({
          ...prev,
          resultDisplayMode: prev.resultDisplayMode === 'dms' ? 'normal' : 'dms',
          isShift: false,
        }));
        return;
      }
      if (key === 'x↔E') {
        setCalcState((prev) => ({
          ...prev,
          resultDisplayMode: prev.resultDisplayMode === 'sci' ? 'normal' : 'sci',
          isShift: false,
        }));
        return;
      }
      if (key === 'd/c') {
        setCalcState((prev) => {
          const expr = prev.expression;
          const curPos = prev.cursorPosition ?? expr.length;
          const ctx = findFractionContext(expr, curPos);

          if (isShiftActive) {
            // Secondary action: a b/c (Mixed Fraction)
            // If expression is empty/after evaluation, or if active result exists without editing, toggle result format
            if (!expr.trim() && prev.result && prev.result !== '0') {
              const nextMode =
                prev.resultDisplayMode === 'mixedFraction'
                  ? 'improperFraction'
                  : prev.resultDisplayMode === 'improperFraction'
                  ? 'normal'
                  : 'mixedFraction';
              return {
                ...prev,
                resultDisplayMode: nextMode,
                isShift: false,
              };
            } else {
              // Insert mixed fraction template [ ] [ ]/[ ] with cursor inside whole number field
              const { newExpr, newPos } = insertMixedFractionAtCursor(expr, curPos);
              return {
                ...prev,
                expression: newExpr,
                cursorPosition: newPos,
                resultDisplayMode: 'mixedFraction',
                isShift: false,
              };
            }
          } else {
            // Primary action: d/c
            if (ctx) {
              if (ctx.isDegree && ctx.radStart !== undefined) {
                // Inside degree field: jump to radicand
                return { ...prev, cursorPosition: ctx.radStart, isShift: false };
              } else if (ctx.isRadicand) {
                // Inside radicand field: exit root
                return { ...prev, cursorPosition: ctx.fullEnd, isShift: false };
              } else if (ctx.isWhole) {
                // Inside whole number field: jump to numerator
                return { ...prev, cursorPosition: ctx.numStart, isShift: false };
              } else if (ctx.isNumerator) {
                // Inside numerator field: jump to denominator
                return { ...prev, cursorPosition: ctx.denStart, isShift: false };
              } else if (ctx.isDenominator) {
                // Inside denominator field: exit fraction
                return { ...prev, cursorPosition: ctx.fullEnd, isShift: false };
              }
            }

            // If expression is empty and result exists, toggle fraction result display mode
            if (!expr.trim() && prev.result && prev.result !== '0') {
              const nextMode =
                prev.resultDisplayMode === 'improperFraction'
                  ? 'mixedFraction'
                  : prev.resultDisplayMode === 'mixedFraction'
                  ? 'normal'
                  : 'improperFraction';
              return {
                ...prev,
                resultDisplayMode: nextMode,
                isShift: false,
              };
            }

            // Insert standard fraction template: frac(,)
            const { newExpr, newPos } = insertFractionAtCursor(expr, curPos);
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: newPos,
              isShift: false,
            };
          }
        });
        return;
      }

      // Handle (10)ⁿ / (10)ˣ button specially
      if (key === '(10)ⁿ' || key === '(10)ˣ' || key === '10ⁿ' || key === '10ˣ') {
        if (isShiftActive) {
          insertTextAtCursor('log10(');
          return;
        }

        setCalcState((prev) => {
          const expr = prev.expression;
          const pos = prev.cursorPosition ?? expr.length;

          // Insert (10)^ at cursor position
          const before = expr.slice(0, pos);
          const after = expr.slice(pos);
          const newExpr = before + '(10)^' + after;
          const newPos = pos + 5; // position right after (10)^

          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newPos,
            isShift: false,
          };
        });
        return;
      }

      // Handle x⁻¹ / (x)⁻¹ button specially
      if (key === 'x⁻¹' || key === '(x)⁻¹' || key === '(◽)⁻¹') {
        if (isShiftActive) {
          insertTextAtCursor('lim(');
          return;
        }

        setCalcState((prev) => {
          const expr = prev.expression;
          const pos = prev.cursorPosition ?? expr.length;
          const expSymbol = '⁻¹';

          // If expression is completely empty or pos is 0
          if (!expr || pos === 0) {
            const newExpr = '()' + expSymbol + expr;
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: 1, // inside the parentheses
              isShift: false,
            };
          }

          // Search backwards from cursor position to find the previous term
          let start = pos - 1;

          // Skip trailing spaces if any
          while (start >= 0 && expr[start] === ' ') start--;

          if (start < 0) {
            const newExpr = '()' + expSymbol + expr.slice(pos);
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: 1,
              isShift: false,
            };
          }

          if (expr[start] === ')') {
            // Find matching opening parenthesis
            let depth = 1;
            let p = start - 1;
            while (p >= 0 && depth > 0) {
              if (expr[p] === ')') depth++;
              else if (expr[p] === '(') depth--;
              p--;
            }
            start = p + 1; // beginning of ( ... )
          } else {
            // Find start of word/number token
            while (start >= 0 && /[0-9a-zA-Z._πi]/.test(expr[start])) {
              start--;
            }
            start = start + 1;
          }

          const term = expr.slice(start, pos);

          if (!term) {
            const before = expr.slice(0, pos);
            const after = expr.slice(pos);
            return {
              ...prev,
              expression: before + '()' + expSymbol + after,
              cursorPosition: pos + 1,
              isShift: false,
            };
          }

          // If term is already wrapped in parens e.g. (5+3)
          let wrappedTerm = term;
          if (!(term.startsWith('(') && term.endsWith(')'))) {
            wrappedTerm = `(${term})`;
          }

          const before = expr.slice(0, start);
          const after = expr.slice(pos);
          const newExpr = before + wrappedTerm + expSymbol + after;
          const newPos = before.length + wrappedTerm.length + expSymbol.length;

          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newPos,
            isShift: false,
          };
        });
        return;
      }

      // Handle x² button specially (and SHIFT x² which is x³)
      if (key === 'x²') {
        setCalcState((prev) => {
          const expr = prev.expression;
          const pos = prev.cursorPosition ?? expr.length;
          const expSymbol = isShiftActive ? '³' : '²';

          // If expression is completely empty or pos is 0
          if (!expr || pos === 0) {
            const newExpr = '()' + expSymbol + expr;
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: 1, // inside the parentheses
              isShift: false,
            };
          }

          // Search backwards from cursor position to find the previous term
          let start = pos - 1;

          // Skip trailing spaces if any
          while (start >= 0 && expr[start] === ' ') start--;

          if (start < 0) {
            const newExpr = '()' + expSymbol + expr.slice(pos);
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: 1,
              isShift: false,
            };
          }

          if (expr[start] === ')') {
            // Find matching opening parenthesis
            let depth = 1;
            let p = start - 1;
            while (p >= 0 && depth > 0) {
              if (expr[p] === ')') depth++;
              else if (expr[p] === '(') depth--;
              p--;
            }
            start = p + 1; // beginning of ( ... )
          } else {
            // Find start of word/number token
            while (start >= 0 && /[0-9a-zA-Z._πi]/.test(expr[start])) {
              start--;
            }
            start = start + 1;
          }

          const term = expr.slice(start, pos);

          if (!term) {
            const before = expr.slice(0, pos);
            const after = expr.slice(pos);
            return {
              ...prev,
              expression: before + '()' + expSymbol + after,
              cursorPosition: pos + 1,
              isShift: false,
            };
          }

          // If term is already wrapped in parens e.g. (5+3)
          let wrappedTerm = term;
          if (!(term.startsWith('(') && term.endsWith(')'))) {
            wrappedTerm = `(${term})`;
          }

          const before = expr.slice(0, start);
          const after = expr.slice(pos);
          const newExpr = before + wrappedTerm + expSymbol + after;
          const newPos = before.length + wrappedTerm.length + expSymbol.length;

          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newPos,
            isShift: false,
          };
        });
        return;
      }

      // 12. Secondary function mappings when SHIFT is active
      let insertedText = key;
      if (isShiftActive) {
        if (key === 'sin') insertedText = 'asin(';
        else if (key === 'cos') insertedText = 'acos(';
        else if (key === 'tan') insertedText = 'atan(';
        else if (key === 'π') insertedText = 'sinh(';
        else if (key === 'i') insertedText = '∠';
        else if (key === 'e') insertedText = 'log(';
        else if (key === '√x') {
          setCalcState((prev) => {
            const expr = prev.expression;
            const curPos = prev.cursorPosition ?? expr.length;
            const pos = Math.max(0, Math.min(curPos, expr.length));
            const before = expr.slice(0, pos);
            const after = expr.slice(pos);
            return {
              ...prev,
              expression: before + '³√()' + after,
              cursorPosition: pos + 3,
              isShift: false,
            };
          });
          return;
        }
        else if (key === 'xʸ') {
          setCalcState((prev) => {
            const expr = prev.expression;
            const curPos = prev.cursorPosition ?? expr.length;
            const { newExpr, newPos } = insertRootAtCursor(expr, curPos);
            return {
              ...prev,
              expression: newExpr,
              cursorPosition: newPos,
              isShift: false,
            };
          });
          return;
        }
        else if (key === 'log10') insertedText = '10^(';
        else if (key === 'In') insertedText = 'e^(';
        else if (key === '4') insertedText = ' factorial(';
        else if (key === '5') insertedText = ' nCr ';
        else if (key === '6') insertedText = ' nPr ';
        else if (key === '7') insertedText = 're(';
        else if (key === '8') insertedText = 'im(';
        else if (key === '9') insertedText = 'arg(';
        else if (key === '(') insertedText = 'conj(';
        else if (key === ')') insertedText = ' mod ';
        else if (key === '0' || key === '.') insertedText = 'random()';
        else if (key === 'Σ') insertedText = 'π';
        else if (key === '∫ dx') insertedText = 'd/dx(';
        else if (key === 'x⁻¹' || key === '(x)⁻¹') insertedText = 'lim(';
        else if (key === '(10)ⁿ' || key === '(10)ˣ' || key === '10ⁿ' || key === '10ˣ') insertedText = 'log10(';
        else if (key === 'X') insertedText = 'y';
        else if (key === '×') { setCalcState((prev) => ({ ...prev, baseSystem: 'BIN', isShift: false })); return; }
        else if (key === '÷') { setCalcState((prev) => ({ ...prev, baseSystem: 'OCT', isShift: false })); return; }
        else if (key === '+') { setCalcState((prev) => ({ ...prev, baseSystem: 'DEC', isShift: false })); return; }
        else if (key === '–') { setCalcState((prev) => ({ ...prev, baseSystem: 'HEX', isShift: false })); return; }
        else if (key === '1') {
          setActiveModal('cnst');
          setCalcState((prev) => ({ ...prev, isShift: false }));
          return;
        } else if (key === '2') {
          setActiveModal('conv');
          setCalcState((prev) => ({ ...prev, isShift: false }));
          return;
        } else if (key === '3') insertedText = 'abs(';
        else if (key === '+/–') insertedText = 'Ans';
        else if (key === 'EXP') insertedText = 'e';
      } else {
        // Standard primary mappings
        if (key === 'sin') insertedText = 'sin(';
        else if (key === 'cos') insertedText = 'cos(';
        else if (key === 'tan') insertedText = 'tan(';
        else if (key === '√x') {
          setCalcState((prev) => {
            const expr = prev.expression;
            const curPos = prev.cursorPosition ?? expr.length;
            const pos = Math.max(0, Math.min(curPos, expr.length));
            const before = expr.slice(0, pos);
            const after = expr.slice(pos);
            return {
              ...prev,
              expression: before + '√()' + after,
              cursorPosition: pos + 2,
              isShift: false,
            };
          });
          return;
        }
        else if (key === 'log10') insertedText = 'log10(';
        else if (key === 'In') insertedText = 'ln(';
        else if (key === 'x⁻¹' || key === '(x)⁻¹') insertedText = '⁻¹';
        else if (key === 'xʸ') insertedText = '^';
        else if (key === '∫ dx') insertedText = '∫(';
        else if (key === 'Σ') insertedText = 'sum(';
        else if (key === 'X') insertedText = 'x';
        else if (key === '+/–') insertedText = '-';
        else if (key === 'EXP') insertedText = '*10^';
      }

      // Insert at current cursor position
      insertTextAtCursor(insertedText);
    },
    [calcState.memory, calcState.result, handleEvaluate, insertTextAtCursor]
  );

  const handleSetCursorPosition = useCallback((pos: number) => {
    setCalcState((prev) => ({
      ...prev,
      cursorPosition: Math.max(0, Math.min(pos, prev.expression.length)),
    }));
  }, []);

  const handlePercentage = useCallback(() => {
    setCalcState((prev) => {
      const expr = prev.expression;
      const curPos = prev.cursorPosition ?? expr.length;

      // Scenario B: If an expression is empty (or whitespace) and a result exists
      if (!expr.trim() && prev.result && prev.result !== 'Error' && prev.result !== 'Syntax Error') {
        const rawRes = prev.result.replace(/,/g, '').trim();
        const numVal = parseFloat(rawRes);
        if (!isNaN(numVal)) {
          const newExpr = `${rawRes}%`;
          return {
            ...prev,
            expression: newExpr,
            cursorPosition: newExpr.length,
            isShift: false,
          };
        }
      }

      // Scenario A: If an expression is currently being typed
      if (expr.length > 0) {
        const pos = Math.max(0, Math.min(curPos, expr.length));
        const before = expr.slice(0, pos);
        const after = expr.slice(pos);
        const newExpr = before + '%' + after;
        return {
          ...prev,
          expression: newExpr,
          cursorPosition: pos + 1,
          isShift: false,
        };
      }

      // Edge case: Display is empty and no result
      const emptyExpr = '0%';
      return {
        ...prev,
        expression: emptyExpr,
        cursorPosition: 2,
        isShift: false,
      };
    });
  }, []);

  // Global Physical Keyboard Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key >= '0' && e.key <= '9') handleKeyPress(e.key, false);
      else if (e.key === '.') handleKeyPress('.', false);
      else if (e.key === '+') handleKeyPress('+', false);
      else if (e.key === '-') handleKeyPress('–', false);
      else if (e.key === '*') handleKeyPress('×', false);
      else if (e.key === '/') handleKeyPress('÷', false);
      else if (e.key === '%') handlePercentage();
      else if (e.key === '(') handleKeyPress('(', false);
      else if (e.key === ')') handleKeyPress(')', false);
      else if (e.key === 'ArrowLeft') handleKeyPress('◄', false);
      else if (e.key === 'ArrowRight') handleKeyPress('►', false);
      else if (e.key === 'ArrowDown' || e.key === 'Tab') {
        e.preventDefault();
        setCalcState((prev) => {
          const { handled, newPos } = navigateFraction(
            prev.expression,
            prev.cursorPosition ?? prev.expression.length,
            'down'
          );
          if (handled) return { ...prev, cursorPosition: newPos };
          return prev;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCalcState((prev) => {
          const { handled, newPos } = navigateFraction(
            prev.expression,
            prev.cursorPosition ?? prev.expression.length,
            'up'
          );
          if (handled) return { ...prev, cursorPosition: newPos };
          return prev;
        });
      } else if (e.key === 'Enter') handleKeyPress('=', false);
      else if (e.key === 'Backspace') handleKeyPress('⌫', false);
      else if (e.key === 'Escape') handleKeyPress('AC', false);
      else if (['<', '>', '!', '='].includes(e.key)) {
        insertTextAtCursor(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyPress]);

  // Insert constant / converter value into calculator
  const handleInsertValue = (val: string) => {
    insertTextAtCursor(val);
  };

  const handleSelectConstant = (c: PhysicalConstant) => {
    handleInsertValue(c.value.toString());
  };

  const handleSelectEquationOperator = (op: string) => {
    let textToInsert = op;
    if (op === '=') textToInsert = ' = ';
    else if (op === '<') textToInsert = ' < ';
    else if (op === '≤') textToInsert = ' <= ';
    else if (op === '>') textToInsert = ' > ';
    else if (op === '≥') textToInsert = ' >= ';
    else if (op === '≠') textToInsert = ' != ';
    else if (op === '≈') textToInsert = ' ≈ ';

    insertTextAtCursor(textToInsert);
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setCalcState((prev) => ({
      ...prev,
      expression: item.expression,
      cursorPosition: item.expression.length,
      result: item.result,
    }));
  };

  const handleSelectSiPrefix = useCallback((power: number) => {
    setCalcState((prev) => {
      const expr = prev.expression;
      const curPos = prev.cursorPosition ?? expr.length;
      const pos = Math.max(0, Math.min(curPos, expr.length));
      const before = expr.slice(0, pos);

      const needsMultiply = /[\d\)\%a-zA-Zπi]$/.test(before.trim());
      const prefixStr = (needsMultiply ? '*10^' : '10^') + power;

      const after = expr.slice(pos);
      const newExpr = before + prefixStr + after;
      const newPos = pos + prefixStr.length;

      return {
        ...prev,
        expression: newExpr,
        cursorPosition: newPos,
        isShift: false,
      };
    });
    setActiveModal(null);
  }, []);

  // Main background theme styling
  const getThemeBg = () => {
    switch (calcState.theme) {
      case 'Classic':
        return 'bg-[#1a1a1e]';
      case 'Amoled':
        return 'bg-black';
      case 'Deep Ocean':
        return 'bg-[#08182b]';
      case 'Neon Cyber':
        return 'bg-[#130321]';
      case 'Retro Gold':
        return 'bg-[#181510]';
      case 'Emerald Matrix':
        return 'bg-[#030d06]';
      case 'Modern Light':
        return 'bg-[#e2e8f0]';
      default:
        return 'bg-[#1a1a1e]';
    }
  };

  return (
    <div className={`w-full h-screen flex flex-col justify-between overflow-hidden select-none ${getThemeBg()}`}>
      {/* Top LCD Display Header */}
      <HeaderDisplay
        state={calcState}
        onClear={() => handleKeyPress('AC', false)}
        onOpenMenu={() => setActiveModal('menu')}
        onOpenResultFormatModal={() => setActiveModal('resultFormat')}
        onSetCursorPosition={handleSetCursorPosition}
        onPercentage={handlePercentage}
      />

      {/* Calculator Keypad */}
      <Keypad
        state={calcState}
        onKeyPress={handleKeyPress}
        onLongPressKey={(key) => {
          if (key === '=') {
            setActiveModal('equations');
          }
        }}
        highlightedKeyId={tourKeyHighlight}
      />

      {/* Flyout Menu Dropdown */}
      <MenuDropdown
        isOpen={activeModal === 'menu'}
        onClose={() => setActiveModal(null)}
        onSelectOption={(option) => {
          setActiveModal(option);
          if (option === 'tour') setTourKeyHighlight('btn-shift');
        }}
        fontStyle={calcState.fontStyle}
      />

      {/* Modals & Screens */}
      <ThemeModal
        isOpen={activeModal === 'theme'}
        currentTheme={calcState.theme}
        onClose={() => setActiveModal(null)}
        onSelectTheme={(theme) => setCalcState((prev) => ({ ...prev, theme }))}
        fontStyle={calcState.fontStyle}
      />

      <TextStyleModal
        isOpen={activeModal === 'text-style'}
        currentStyle={calcState.fontStyle}
        onClose={() => setActiveModal(null)}
        onSelectStyle={(fontStyle) => setCalcState((prev) => ({ ...prev, fontStyle }))}
        fontStyle={calcState.fontStyle}
      />

      <HistoryModal
        isOpen={activeModal === 'history'}
        history={history}
        onClose={() => setActiveModal(null)}
        onSelectHistoryItem={handleSelectHistoryItem}
        onClearHistory={() => setHistory([])}
        fontStyle={calcState.fontStyle}
      />

      <QuickTourModal
        isOpen={activeModal === 'tour'}
        onClose={() => {
          setActiveModal(null);
          setTourKeyHighlight(undefined);
        }}
        onHighlightKey={setTourKeyHighlight}
        fontStyle={calcState.fontStyle}
      />

      <ConstantsModal
        isOpen={activeModal === 'cnst'}
        onClose={() => setActiveModal(null)}
        onSelectConstant={handleSelectConstant}
        fontStyle={calcState.fontStyle}
      />

      <ConverterModal
        isOpen={activeModal === 'conv'}
        onClose={() => setActiveModal(null)}
        onInsertResult={handleInsertValue}
        fontStyle={calcState.fontStyle}
      />

      <MatrixModal
        isOpen={activeModal === 'mtrx'}
        onClose={() => setActiveModal(null)}
        onInsertResult={handleInsertValue}
        fontStyle={calcState.fontStyle}
      />

      <EquationSolverModal
        isOpen={activeModal === 'eqsolver'}
        onClose={() => setActiveModal(null)}
        onInsertResult={handleInsertValue}
        fontStyle={calcState.fontStyle}
      />

      <EquationsMenuModal
        isOpen={activeModal === 'equations'}
        onClose={() => setActiveModal(null)}
        onSelectOperator={handleSelectEquationOperator}
        fontStyle={calcState.fontStyle}
      />

      <ResultFormatModal
        isOpen={activeModal === 'resultFormat'}
        onClose={() => setActiveModal(null)}
        state={calcState}
        onSelectFormat={(resultDisplayMode) => setCalcState((prev) => ({ ...prev, resultDisplayMode }))}
      />

      <AboutModal
        isOpen={activeModal === 'about'}
        onClose={() => setActiveModal(null)}
        fontStyle={calcState.fontStyle}
      />

      <SiPrefixModal
        isOpen={activeModal === 'siPrefix'}
        onClose={() => setActiveModal(null)}
        onSelectPrefix={handleSelectSiPrefix}
        onOpenConverter={() => setActiveModal('conv')}
        fontStyle={calcState.fontStyle}
      />
    </div>
  );
}
