import React from 'react';
import { X, Check } from 'lucide-react';
import { CalculatorState } from '../types';
import {
  formatCalculationResult,
  parseCartesianOrComplex,
} from '../utils/resultFormatter';
import { FormattedResultDisplay } from './FormattedResultDisplay';

interface ResultFormatModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: CalculatorState;
  onSelectFormat: (formatMode: 'normal' | 'expression' | 'mixedFraction' | 'dms' | 'polar') => void;
}

export const ResultFormatModal: React.FC<ResultFormatModalProps> = ({
  isOpen,
  onClose,
  state,
  onSelectFormat,
}) => {
  if (!isOpen) return null;

  const fontClass =
    state.fontStyle === 'Handwriting'
      ? 'font-handwriting'
      : state.fontStyle === 'Digital'
      ? 'font-mono'
      : 'font-sans';

  const rawRes = state.result || '0';
  const expr = state.expression || '';

  // Calculate previews using display engine
  const previewDecimal = formatCalculationResult(rawRes, 'decimal', state.precision, state.thousandSeparator, expr);
  const previewExpression = formatCalculationResult(rawRes, 'expression', state.precision, state.thousandSeparator, expr);
  const previewMixed = formatCalculationResult(rawRes, 'mixedFraction', state.precision, state.thousandSeparator, expr);
  const previewDMS = formatCalculationResult(rawRes, 'dms', state.precision, state.thousandSeparator, expr);

  const cartesian = parseCartesianOrComplex(expr) || parseCartesianOrComplex(rawRes);
  const hasCartesianOrComplex = cartesian !== null;
  const previewPolar = hasCartesianOrComplex
    ? formatCalculationResult(rawRes, 'polar', state.precision, state.thousandSeparator, expr)
    : 'N/A';

  const currentMode = state.resultDisplayMode || 'normal';

  const options: {
    id: 'normal' | 'expression' | 'mixedFraction' | 'dms' | 'polar';
    label: string;
    preview: string;
    disabled?: boolean;
    subtitle?: string;
  }[] = [
    { id: 'normal', label: 'Decimal', preview: previewDecimal },
    { id: 'expression', label: 'Expression', preview: previewExpression },
    { id: 'mixedFraction', label: 'Mixed number', preview: previewMixed },
    { id: 'dms', label: 'Degrees, mins, secs', preview: previewDMS },
    {
      id: 'polar',
      label: 'Polar coordinates',
      preview: previewPolar,
      disabled: !hasCartesianOrComplex,
      subtitle: !hasCartesianOrComplex ? 'Requires (x,y) or complex' : undefined,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-sm sm:max-w-md bg-[#1e1e24] border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden ${fontClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#26262e] px-5 py-3.5 flex items-center justify-between border-b border-gray-700/60">
          <h3 className="text-xl sm:text-2xl font-bold text-gray-100 tracking-wide">
            Select Result Format
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options List */}
        <div className="p-3 sm:p-4 space-y-1.5 bg-[#141418]">
          {options.map((opt) => {
            const isSelected =
              currentMode === opt.id ||
              (currentMode === 'decimal' && opt.id === 'normal');

            return (
              <button
                key={opt.id}
                disabled={opt.disabled}
                onClick={() => {
                  if (opt.disabled) return;
                  onSelectFormat(opt.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl transition-all text-left group ${
                  opt.disabled
                    ? 'opacity-40 cursor-not-allowed border border-transparent'
                    : isSelected
                    ? 'bg-amber-500/15 border border-amber-500/50 text-amber-300 cursor-pointer'
                    : 'hover:bg-gray-800/60 text-gray-200 border border-transparent cursor-pointer'
                }`}
              >
                <div className="flex flex-col">
                  <div className="flex items-center gap-2.5">
                    {isSelected ? (
                      <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <span className="w-4 h-4 shrink-0" />
                    )}
                    <span className="text-lg sm:text-xl font-semibold">
                      {opt.label}
                    </span>
                  </div>
                  {opt.subtitle && (
                    <span className="text-xs text-gray-400 pl-6 mt-0.5">
                      {opt.subtitle}
                    </span>
                  )}
                </div>

                <span className="text-lg sm:text-xl font-medium opacity-90 tracking-wide text-right ml-4 truncate max-w-[170px]">
                  <FormattedResultDisplay value={opt.preview} isCompactPreview={true} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
