import React from 'react';
import { formatMathOperatorsForDisplay } from '../utils/resultFormatter';

export interface ParsedFraction {
  whole: string;
  numerator: string;
  denominator: string;
}

/**
 * Converts Unicode superscript characters to standard numeric digits
 */
function convertSuperscriptCharsToNormal(supStr: string): string {
  const map: Record<string, string> = {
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
  return supStr.split('').map((c) => map[c] || c).join('');
}

/**
 * Renders mathematical expressions and scientific notation with clean HTML superscripts <sup>
 * ensuring multi-digit exponents maintain clean, readable font size without microscopic scaling down.
 */
export const FormattedMathText: React.FC<{ value: string; className?: string }> = ({ value, className = '' }) => {
  if (!value) return null;

  const displayVal = formatMathOperatorsForDisplay(value);
  const parts: React.ReactNode[] = [];
  const regex = /([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+|\^)/g;

  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(displayVal)) !== null) {
    if (match.index > lastIdx) {
      parts.push(displayVal.slice(lastIdx, match.index));
    }

    if (match[0] === '^') {
      parts.push(
        <sup
          key={`sup-box-${match.index}`}
          className="inline-block border-[1.5px] border-white/90 w-[0.6em] h-[0.85em] rounded-[1px] align-baseline relative -top-[0.45em] ml-[2px] mr-[1px] select-none"
        />
      );
    } else {
      const rawSup = match[1];
      const normalDigits = convertSuperscriptCharsToNormal(rawSup);

      parts.push(
        <sup
          key={`sup-${match.index}`}
          className="text-[0.78em] font-bold align-baseline relative -top-[0.42em] inline-block tracking-tight text-amber-300/90 ml-[0.5px] select-none"
        >
          {normalDigits}
        </sup>
      );
    }

    lastIdx = regex.lastIndex;
  }

  if (lastIdx < displayVal.length) {
    parts.push(displayVal.slice(lastIdx));
  }

  return <span className={`inline-flex items-center flex-wrap max-w-full ${className}`}>{parts}</span>;
};

/**
 * Parses result string into a mixed fraction or simple fraction component if applicable.
 */
export function parseFractionDisplay(value: string): ParsedFraction | null {
  if (!value) return null;
  const str = value.trim();

  // 1. Mixed Fraction e.g. "1 2/3", "-1 2/3", "3 2/5"
  const mixedMatch = str.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    return {
      whole: mixedMatch[1],
      numerator: mixedMatch[2],
      denominator: mixedMatch[3],
    };
  }

  // 2. Simple or Improper Fraction e.g. "2/3", "-4/5", "17/5"
  const fractionMatch = str.match(/^([+-]?\d+)\/(\d+)$/);
  if (fractionMatch) {
    const rawNum = fractionMatch[1];
    const isNeg = rawNum.startsWith('-');
    return {
      whole: isNeg ? '-' : '',
      numerator: isNeg ? rawNum.slice(1) : rawNum,
      denominator: fractionMatch[2],
    };
  }

  return null;
}

interface FormattedResultDisplayProps {
  value: string;
  className?: string;
  isCompactPreview?: boolean;
}

export const FormattedResultDisplay: React.FC<FormattedResultDisplayProps> = ({
  value,
  className = '',
  isCompactPreview = false,
}) => {
  const displayVal = formatMathOperatorsForDisplay(value);
  const parsed = parseFractionDisplay(displayVal);

  if (!parsed) {
    return <FormattedMathText value={value} className={className} />;
  }

  const { whole, numerator, denominator } = parsed;

  if (isCompactPreview) {
    return (
      <div className={`inline-flex items-center justify-end gap-1.5 leading-none select-none my-auto align-middle ${className}`}>
        {whole && (
          <span className="text-[0.8em] font-bold tracking-tight shrink-0 self-center">
            {whole}
          </span>
        )}
        <div className="inline-flex flex-col items-center justify-center shrink-0 leading-none font-bold">
          <span className="px-1 text-center text-[0.95em] leading-tight">
            {numerator}
          </span>
          <div className="w-full h-[1.5px] bg-current my-[1px] rounded-full shrink-0" />
          <span className="px-1 text-center text-[0.95em] leading-tight">
            {denominator}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center justify-end gap-2.5 sm:gap-3.5 leading-none select-none my-auto align-middle ${className}`}>
      {/* Whole Number (placed to the left of stacked fraction, vertically centered) */}
      {whole && (
        <span className="text-[0.8em] font-extrabold tracking-tight shrink-0 self-center">
          {whole}
        </span>
      )}

      {/* Stacked Fraction Block */}
      <div className="inline-flex flex-col items-center justify-center shrink-0 leading-none font-extrabold">
        {/* Numerator */}
        <span className="px-1.5 sm:px-2 text-center text-[1em] leading-none py-0.5">
          {numerator}
        </span>

        {/* Horizontal Fraction Bar */}
        <div className="w-full h-[2px] sm:h-[3px] bg-current my-[2px] sm:my-[3px] rounded-full shrink-0 opacity-90" />

        {/* Denominator */}
        <span className="px-1.5 sm:px-2 text-center text-[1em] leading-none py-0.5">
          {denominator}
        </span>
      </div>
    </div>
  );
};
