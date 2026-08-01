import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';

interface SiPrefixItem {
  symbol: string;
  name: string;
  displayValue: string;
  power: number;
  category?: 'standard' | 'extended';
}

interface SiPrefixModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrefix: (power: number) => void;
  onOpenConverter?: () => void;
  fontStyle?: string;
}

export const MAIN_SI_PREFIXES: SiPrefixItem[] = [
  { symbol: 'a', name: 'atto', displayValue: '10⁻¹⁸', power: -18, category: 'standard' },
  { symbol: 'f', name: 'femto', displayValue: '10⁻¹⁵', power: -15, category: 'standard' },
  { symbol: 'p', name: 'pico', displayValue: '10⁻¹²', power: -12, category: 'standard' },
  { symbol: 'n', name: 'nano', displayValue: '10⁻⁹', power: -9, category: 'standard' },
  { symbol: 'μ', name: 'micro', displayValue: '10⁻⁶', power: -6, category: 'standard' },
  { symbol: 'm', name: 'milli', displayValue: '10⁻³', power: -3, category: 'standard' },
  { symbol: 'k', name: 'kilo', displayValue: '10³', power: 3, category: 'standard' },
  { symbol: 'M', name: 'mega', displayValue: '10⁶', power: 6, category: 'standard' },
  { symbol: 'G', name: 'giga', displayValue: '10⁹', power: 9, category: 'standard' },
  { symbol: 'T', name: 'tera', displayValue: '10¹²', power: 12, category: 'standard' },
  { symbol: 'P', name: 'peta', displayValue: '10¹⁵', power: 15, category: 'standard' },
  { symbol: 'E', name: 'exa', displayValue: '10¹⁸', power: 18, category: 'standard' },
];

export const EXTENDED_SI_PREFIXES: SiPrefixItem[] = [
  { symbol: 'y', name: 'yocto', displayValue: '10⁻²⁴', power: -24, category: 'extended' },
  { symbol: 'z', name: 'zepto', displayValue: '10⁻²¹', power: -21, category: 'extended' },
  { symbol: 'c', name: 'centi', displayValue: '10⁻²', power: -2, category: 'extended' },
  { symbol: 'd', name: 'deci', displayValue: '10⁻¹', power: -1, category: 'extended' },
  { symbol: 'da', name: 'deca', displayValue: '10¹', power: 1, category: 'extended' },
  { symbol: 'h', name: 'hecto', displayValue: '10²', power: 2, category: 'extended' },
  { symbol: 'Z', name: 'zetta', displayValue: '10²¹', power: 21, category: 'extended' },
  { symbol: 'Y', name: 'yotta', displayValue: '10²⁴', power: 24, category: 'extended' },
  { symbol: 'R', name: 'ronna', displayValue: '10²⁷', power: 27, category: 'extended' },
  { symbol: 'Q', name: 'quetta', displayValue: '10³⁰', power: 30, category: 'extended' },
];

export const SiPrefixModal: React.FC<SiPrefixModalProps> = ({
  isOpen,
  onClose,
  onSelectPrefix,
  onOpenConverter,
  fontStyle = 'Standard',
}) => {
  const [showExtended, setShowExtended] = useState(false);

  if (!isOpen) return null;

  const fontClass =
    fontStyle === 'Handwriting'
      ? 'font-handwriting'
      : fontStyle === 'Digital'
      ? 'font-mono'
      : 'font-sans';

  const prefixList = showExtended
    ? [...MAIN_SI_PREFIXES, ...EXTENDED_SI_PREFIXES].sort((a, b) => a.power - b.power)
    : MAIN_SI_PREFIXES;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-end justify-center sm:justify-end p-2 sm:p-4 sm:pb-16 sm:pr-8 animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xs sm:max-w-sm bg-[#18181c] border border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[75vh] sm:max-h-[520px] ${fontClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#24242c] px-4 py-3 flex items-center justify-between border-b border-gray-700/60 shrink-0">
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/20 text-amber-400 text-xs font-bold px-2 py-0.5 rounded border border-amber-500/40">
              SHIFT
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-100 tracking-wide">
              Choose SI Unit Prefix
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Selector List */}
        <div className="overflow-y-auto p-2 sm:p-3 space-y-1 divide-y divide-gray-800/60 no-scrollbar flex-1">
          {prefixList.map((item) => (
            <button
              key={`${item.symbol}-${item.power}`}
              onClick={() => {
                onSelectPrefix(item.power);
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 sm:py-2.5 rounded-xl hover:bg-gray-800/80 active:scale-98 transition-all text-left cursor-pointer group pt-2"
            >
              {/* Left: Symbol Badge */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-8 sm:w-11 sm:h-9 rounded-lg border border-amber-500/60 bg-black/60 group-hover:bg-amber-500/20 group-hover:border-amber-400 flex items-center justify-center text-amber-400 font-extrabold text-base sm:text-lg shadow-inner transition-colors">
                  {item.symbol}
                </div>
                <span className="text-sm sm:text-base font-semibold text-gray-200 group-hover:text-white capitalize transition-colors">
                  {item.name}
                </span>
              </div>

              {/* Right: Power of 10 Value */}
              <span className="font-mono text-sm sm:text-base font-bold text-cyan-400 group-hover:text-cyan-300 tracking-wider">
                {item.displayValue}
              </span>
            </button>
          ))}
        </div>

        {/* Bottom Options / More Button */}
        <div className="bg-[#121216] px-3 py-2.5 border-t border-gray-800 flex items-center justify-between shrink-0">
          <button
            onClick={() => setShowExtended((prev) => !prev)}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer px-2 py-1 rounded-md hover:bg-amber-500/10"
          >
            {showExtended ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>Show Less</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>More...</span>
              </>
            )}
          </button>

          {onOpenConverter && (
            <button
              onClick={() => {
                onClose();
                onOpenConverter();
              }}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors cursor-pointer px-2 py-1 rounded-md hover:bg-gray-800"
            >
              <span>Unit Converter</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
