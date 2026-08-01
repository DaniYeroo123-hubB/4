import React from 'react';
import { X } from 'lucide-react';

interface EquationsMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOperator: (symbol: string) => void;
  fontStyle?: string;
}

export const EquationsMenuModal: React.FC<EquationsMenuModalProps> = ({
  isOpen,
  onClose,
  onSelectOperator,
  fontStyle = 'Handwriting',
}) => {
  if (!isOpen) return null;

  const fontClass =
    fontStyle === 'Handwriting'
      ? 'font-handwriting'
      : fontStyle === 'Digital'
      ? 'font-mono'
      : 'font-sans';

  const items = [
    { symbol: '=', label: 'Equals' },
    { symbol: '<', label: 'Less than' },
    { symbol: '≤', label: 'Less or Equals' },
    { symbol: '>', label: 'Greater than' },
    { symbol: '≥', label: 'Greater or Equals' },
    { symbol: '≠', label: 'Not Equals' },
    { symbol: '≈', label: 'Approximately Equals' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xs sm:max-w-sm bg-[#18181c] border border-gray-700/80 rounded-2xl shadow-2xl overflow-hidden ${fontClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#2a2a32] px-5 py-3.5 flex items-center justify-between border-b border-gray-700/50">
          <h3 className="text-xl sm:text-2xl font-bold text-gray-100 tracking-wide">
            Equations Menu
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of Operators */}
        <div className="p-4 space-y-3 bg-[#121215]">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                onSelectOperator(item.symbol);
                onClose();
              }}
              className="w-full flex items-center gap-4 px-3 py-2.5 rounded-xl hover:bg-gray-800/80 active:scale-98 transition-all text-left cursor-pointer group"
            >
              {/* Outer white outlined button symbol box */}
              <div className="w-16 h-8 sm:w-20 sm:h-9 rounded-lg border-2 border-gray-300 group-hover:border-amber-400 group-hover:text-amber-300 flex items-center justify-center text-lg sm:text-xl font-bold text-white transition-colors bg-black/50 shadow-inner">
                {item.symbol}
              </div>
              <span className="text-lg sm:text-xl font-semibold text-gray-200 group-hover:text-amber-200 transition-colors">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
