import React, { useState } from 'react';
import { Copy, Check, Percent } from 'lucide-react';
import { CalculatorState } from '../types';
import { FormattedResultDisplay, FormattedMathText } from './FormattedResultDisplay';
import { parseExpressionToNodes, ExprNode } from '../utils/fractionUtils';
import { FractionInputNode } from './FractionInputNode';
import { RootInputNode } from './RootInputNode';
import { formatMathOperatorsForDisplay } from '../utils/resultFormatter';
import { playCopySound } from '../utils/haptics';

interface HeaderDisplayProps {
  state: CalculatorState;
  onClear: () => void;
  onOpenMenu: () => void;
  onOpenResultFormatModal?: () => void;
  onSetCursorPosition?: (pos: number) => void;
  onPercentage?: () => void;
}

interface StackedExpressionDisplayProps {
  expression: string;
  cursorPosition: number;
  onSetCursorPosition?: (pos: number) => void;
}

export const StackedExpressionDisplay: React.FC<StackedExpressionDisplayProps> = ({
  expression,
  cursorPosition,
  onSetCursorPosition,
}) => {
  const handleSetCursor = (pos: number) => {
    if (onSetCursorPosition) {
      onSetCursorPosition(pos);
    }
  };

  const cursorEl = (
    <span
      key="cursor"
      className="inline-block w-[2px] sm:w-[2.5px] h-[1.15em] bg-amber-400 mx-[0.5px] align-middle animate-pulse shadow-[0_0_8px_#fbbf24] rounded-full shrink-0"
    />
  );

  if (!expression) {
    return (
      <span className="inline-flex items-center justify-end py-1">
        <span className="opacity-0">0</span>
        {cursorEl}
      </span>
    );
  }

  const nodes = parseExpressionToNodes(expression);

  const renderNodeList = (nodeList: ExprNode[]): React.ReactNode[] => {
    return nodeList.map((node, i) => {
      if (node.type === 'text') {
        const text = node.text;
        const start = node.startIdx;
        const end = node.endIdx;

        if (cursorPosition >= start && cursorPosition <= end) {
          const offset = cursorPosition - start;
          const before = text.slice(0, offset);
          const after = text.slice(offset);

          return (
            <span key={`text-${start}-${i}`} className="inline-flex items-center align-middle whitespace-pre">
              <FormattedMathText value={before} />
              {cursorEl}
              <FormattedMathText value={after} />
            </span>
          );
        }

        return (
          <span key={`text-${start}-${i}`} className="inline-flex items-center align-middle whitespace-pre">
            <FormattedMathText value={text} />
          </span>
        );
      }

      if (node.type === 'fraction' || node.type === 'mixedFraction') {
        return (
          <FractionInputNode
            key={`frac-${node.fullStart}-${i}`}
            node={node}
            cursorPosition={cursorPosition}
            handleSetCursor={handleSetCursor}
            renderNodeList={renderNodeList}
            cursorEl={cursorEl}
          />
        );
      }

      if (node.type === 'root') {
        return (
          <RootInputNode
            key={`root-${node.fullStart}-${i}`}
            node={node}
            cursorPosition={cursorPosition}
            handleSetCursor={handleSetCursor}
            renderNodeList={renderNodeList}
            cursorEl={cursorEl}
          />
        );
      }

      return null;
    });
  };

  return (
    <div className="inline-flex items-center justify-end whitespace-pre py-1 pr-1 pl-2">
      {renderNodeList(nodes)}
    </div>
  );
};

interface DynamicResultDisplayProps {
  result: string;
  fontClass: string;
  onClick?: () => void;
}

const DynamicResultDisplay: React.FC<DynamicResultDisplayProps> = ({
  result,
  fontClass,
  onClick,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [scaleFactor, setScaleFactor] = React.useState<number>(1);

  // 1. Calculate base dynamic font size, weighting superscript exponent characters lightly (~0.45 weight)
  const getBaseFontSizeStyle = (str: string) => {
    const nonSupLen = (str || '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, '').length;
    const supLen = ((str || '').match(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g) || []).length;
    const len = Math.max(1, nonSupLen + Math.ceil(supLen * 0.45));

    if (len <= 6) {
      // Short numbers: up to 4.75rem max
      return { fontSize: 'clamp(2.5rem, 8vw, 4.75rem)', lineHeight: '1.05' };
    } else if (len <= 10) {
      // Medium numbers: 2.2rem - 3.6rem
      return { fontSize: 'clamp(2rem, 6.5vw, 3.6rem)', lineHeight: '1.1' };
    } else if (len <= 15) {
      // Standard equations or medium strings: 1.5rem - 2.5rem
      return { fontSize: 'clamp(1.5rem, 5vw, 2.5rem)', lineHeight: '1.15' };
    } else if (len <= 22) {
      // Long strings: 1.25rem - 1.85rem
      return { fontSize: 'clamp(1.2rem, 3.8vw, 1.85rem)', lineHeight: '1.2' };
    } else if (len <= 30) {
      // Extra long text: 1rem - 1.45rem
      return { fontSize: 'clamp(1rem, 3.2vw, 1.45rem)', lineHeight: '1.2' };
    } else {
      // Extremely long text: 0.95rem - 1.25rem
      return { fontSize: 'clamp(0.95rem, 2.8vw, 1.25rem)', lineHeight: '1.2' };
    }
  };

  // Auto-scroll to end when exponent or result changes
  React.useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth;
    }
  }, [result]);

  // 2. Real-time DOM overflow detection with scale floor at 0.70 to prevent tiny unreadable text
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const checkOverflow = () => {
      const containerWidth = container.clientWidth;
      const contentWidth = content.scrollWidth;

      if (containerWidth > 0 && contentWidth > containerWidth) {
        const ratio = (containerWidth - 6) / contentWidth;
        // Floor at 0.70 so font size never shrinks to unreadable microscopic levels
        setScaleFactor(Math.max(0.70, Math.min(1, ratio)));
      } else {
        setScaleFactor(1);
      }
    };

    checkOverflow();

    const resizeObserver = new ResizeObserver(() => {
      checkOverflow();
    });

    resizeObserver.observe(container);
    if (content) resizeObserver.observe(content);

    return () => {
      resizeObserver.disconnect();
    };
  }, [result]);

  const baseStyle = getBaseFontSizeStyle(result);

  return (
    <div
      ref={containerRef}
      id="lcd-result"
      onClick={onClick}
      title="Click to select result format"
      className={`w-full max-w-full overflow-x-auto no-scrollbar scroll-smooth flex items-center justify-end text-right drop-shadow-sm cursor-pointer hover:opacity-90 active:scale-[0.99] transition-all select-none min-h-[3.8rem] sm:min-h-[4.5rem] ${fontClass}`}
    >
      <div
        ref={contentRef}
        style={{
          fontSize: baseStyle.fontSize,
          lineHeight: baseStyle.lineHeight,
          transform: scaleFactor < 1 ? `scale(${scaleFactor})` : 'none',
          transformOrigin: 'right center',
          transition: 'transform 0.12s ease-out, font-size 0.12s ease-out',
        }}
        className="font-extrabold tracking-tight whitespace-nowrap inline-flex items-center justify-end max-w-full shrink-0"
      >
        <FormattedResultDisplay value={result} />
      </div>
    </div>
  );
};

export const HeaderDisplay: React.FC<HeaderDisplayProps> = ({
  state,
  onOpenMenu,
  onOpenResultFormatModal,
  onSetCursorPosition,
  onPercentage,
}) => {
  const [copied, setCopied] = useState(false);

  const {
    expression,
    result,
    isShift,
    isHyp,
    angleUnit,
    memory,
    dataRange,
    baseSystem,
    theme,
    fontStyle,
    inputMethod,
  } = state;

  const handleCopy = async () => {
    const textToCopy =
      expression && expression.trim().length > 0
        ? `${expression} = ${result}`
        : result;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }

      if (state.hapticFeedback && navigator.vibrate) {
        navigator.vibrate(40);
      }

      playCopySound(state.soundEffects ?? true);

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const fontClass =
    fontStyle === 'Handwriting'
      ? 'font-handwriting'
      : fontStyle === 'Digital'
      ? 'font-mono'
      : 'font-sans';

  // Theme-specific styles for LCD display
  const getLcdBg = () => {
    switch (theme) {
      case 'Classic':
        return 'bg-[#a7caac] border-b-2 border-[#7a9e7f] text-[#0a1a0d]';
      case 'Amoled':
        return 'bg-black border-b border-[#333333] text-white';
      case 'Deep Ocean':
        return 'bg-[#0a2038] border-b border-[#184470] text-[#7dd3fc]';
      case 'Neon Cyber':
        return 'bg-[#240638] border-b border-[#6b08a3] text-[#00ffff]';
      case 'Retro Gold':
        return 'bg-[#221c08] border-b border-[#5e4d14] text-[#ffc107]';
      case 'Emerald Matrix':
        return 'bg-[#021f0b] border-b border-[#005c21] text-[#00ff66]';
      case 'Modern Light':
        return 'bg-[#cbd5e1] border-b border-[#94a3b8] text-[#0f172a]';
      default:
        return 'bg-[#a7caac] border-b-2 border-[#7a9e7f] text-[#0a1a0d]';
    }
  };

  return (
    <div className={`relative w-full max-w-full overflow-hidden px-4 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 flex flex-col justify-between transition-colors ${getLcdBg()} min-h-[195px] sm:min-h-[225px] md:min-h-[260px] box-border`}>
      {/* Status Bar Indicators */}
      <div className="flex items-center justify-between text-xs sm:text-sm tracking-wider opacity-90 font-medium select-none mb-2 w-full max-w-full overflow-hidden shrink-0">
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar shrink">
          <span className={`${angleUnit ? 'text-amber-400 font-bold' : 'opacity-40'}`}>{angleUnit}</span>
          {memory !== 0 && <span className="text-emerald-400 font-bold">M</span>}
          {dataRange === 'Complex' && <span className="text-cyan-400 font-bold">CPLX</span>}
          {baseSystem !== 'DEC' && <span className="text-purple-400 font-bold">{baseSystem}</span>}
          {state.resultDisplayMode === 'improperFraction' && <span className="bg-amber-500 text-black px-1.5 py-0.5 rounded text-xs font-bold">d/c</span>}
          {(state.resultDisplayMode === 'mixedFraction' || expression.includes('frac3(')) && <span className="bg-amber-500 text-black px-1.5 py-0.5 rounded text-xs font-bold">a b/c</span>}
          {state.resultDisplayMode === 'dms' && <span className="bg-amber-500 text-black px-1.5 py-0.5 rounded text-xs font-bold">DMS</span>}
          {state.resultDisplayMode === 'sci' && <span className="bg-amber-500 text-black px-1.5 py-0.5 rounded text-xs font-bold">FSE</span>}
          {isShift && <span className="bg-amber-500 text-black px-2 py-0.5 rounded text-xs font-bold animate-pulse">SHIFT</span>}
          {isHyp && <span className="bg-cyan-500 text-black px-2 py-0.5 rounded text-xs font-bold">HYP</span>}
        </div>

        <button
          id="btn-more"
          onClick={onOpenMenu}
          className="px-2.5 sm:px-3 py-1 text-xs sm:text-sm rounded-md border border-current/40 hover:bg-current/10 transition-all cursor-pointer font-bold shadow-sm shrink-0"
          title="More Information"
        >
          More...
        </button>
      </div>

      {/* Main Calculation Display Area */}
      <div className="flex flex-col justify-end text-right space-y-2 my-auto w-full max-w-full overflow-hidden py-1">
        {/* Upper expression / input method preview line with Copy & Percentage buttons on left */}
        <div className="flex items-center justify-between gap-2 min-h-[30px] w-full max-w-full overflow-hidden">
          <div className="flex items-center gap-1.5 shrink-0 z-10">
            <button
              id="btn-copy-calc"
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-all active:scale-95 select-none shadow-sm shrink-0 ${
                copied
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                  : 'border-current/30 hover:bg-current/15 opacity-80 hover:opacity-100'
              }`}
              title="Copy Operation & Result"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[11px] text-emerald-400 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-semibold">Copy</span>
                </>
              )}
            </button>

            <button
              id="btn-percent-calc"
              onClick={onPercentage}
              className="flex items-center gap-1 px-2 py-1 rounded-lg border border-current/30 text-xs font-semibold cursor-pointer transition-all active:scale-95 select-none shadow-sm shrink-0 hover:bg-current/15 opacity-80 hover:opacity-100"
              title="Convert to Percentage (% / 100)"
            >
              <Percent className="w-3.5 h-3.5" />
            </button>
          </div>

          <div id="lcd-expression" className={`text-sm sm:text-base md:text-lg opacity-90 font-medium overflow-x-auto no-scrollbar whitespace-nowrap tracking-wide text-right flex-1 max-w-full min-h-[2.5rem] flex items-center justify-end px-2 py-0.5 ${fontClass}`}>
            {inputMethod === 'RPN' ? (
              <div className="text-xs sm:text-sm text-emerald-400 font-semibold">RPN Stack: [{state.rpnStack.join(', ')}]</div>
            ) : (
              <StackedExpressionDisplay
                expression={expression || ''}
                cursorPosition={Math.max(0, Math.min(state.cursorPosition ?? (expression || '').length, (expression || '').length))}
                onSetCursorPosition={onSetCursorPosition}
              />
            )}
          </div>
        </div>

        {/* Lower result line with dynamic responsive font scaling */}
        <DynamicResultDisplay
          result={result}
          fontClass={fontClass}
          onClick={onOpenResultFormatModal}
        />
      </div>
    </div>
  );
};
