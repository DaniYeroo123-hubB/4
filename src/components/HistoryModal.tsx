import React, { useState, useMemo } from 'react';
import { ArrowLeft, Trash2, Copy, Check, Search, Calendar, Hash, CornerDownLeft } from 'lucide-react';
import { HistoryItem } from '../types';
import { formatMathOperatorsForDisplay } from '../utils/resultFormatter';
import { playCopySound } from '../utils/haptics';

interface HistoryModalProps {
  isOpen: boolean;
  history: HistoryItem[];
  onClose: () => void;
  onSelectHistoryItem: (item: HistoryItem) => void;
  onClearHistory: () => void;
  fontStyle?: string;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  history,
  onClose,
  onSelectHistoryItem,
  onClearHistory,
  fontStyle = 'Handwriting',
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const fontClass =
    fontStyle === 'Handwriting'
      ? 'font-handwriting'
      : fontStyle === 'Digital'
      ? 'font-mono'
      : 'font-sans';

  const handleCopyResult = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    playCopySound();
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Filter history items by search query
  const filteredHistory = useMemo(() => {
    if (!searchQuery.trim()) return history;
    const q = searchQuery.toLowerCase();
    return history.filter(
      (item) =>
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q) ||
        (item.dateGroup && item.dateGroup.toLowerCase().includes(q))
    );
  }, [history, searchQuery]);

  // Group items by dateGroup
  const grouped = useMemo(() => {
    return filteredHistory.reduce((acc: Record<string, HistoryItem[]>, item: HistoryItem) => {
      const grp = item.dateGroup || 'Recent';
      if (!acc[grp]) acc[grp] = [];
      acc[grp].push(item);
      return acc;
    }, {});
  }, [filteredHistory]);

  return (
    <div className={`fixed inset-0 z-50 bg-[#121214] text-white flex flex-col animate-fade-in ${fontClass}`}>
      {/* Top Navbar Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 py-3 bg-[#18181c] border-b border-gray-800/80 shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-800 transition-colors cursor-pointer text-gray-300 hover:text-white border border-gray-800/60"
            title="Back to Calculator"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-gray-100 leading-tight">Calculation History</h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-xs font-semibold border border-amber-500/20 font-sans">
                {history.length}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-sans">Grid view of saved formulas and evaluated results</p>
          </div>
        </div>

        {/* Search Bar & Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search history..."
              className="w-full pl-9 pr-3 py-1.5 bg-[#121215] border border-gray-800 rounded-xl text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500/60 font-sans transition-all"
            />
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl border border-red-500/20 transition-all cursor-pointer shrink-0 font-sans"
              title="Clear History"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid Scroll Container */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-80 text-gray-500 space-y-3 text-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-600 mb-1">
              <Hash className="w-8 h-8 opacity-60" />
            </div>
            <p className="text-lg font-semibold text-gray-300">No calculation history</p>
            <p className="text-xs text-gray-500 max-w-xs font-sans leading-relaxed">
              Calculations you perform will automatically appear here in structured cards for quick re-use and reference.
            </p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500 space-y-2 text-center">
            <Search className="w-8 h-8 opacity-40 mb-1" />
            <p className="text-sm font-semibold text-gray-300">No results found for "{searchQuery}"</p>
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-amber-400 hover:underline font-sans"
            >
              Clear search
            </button>
          </div>
        ) : (
          Object.entries(grouped).map(([groupName, items]: [string, HistoryItem[]]) => (
            <div key={groupName} className="space-y-3">
              {/* Group Header */}
              <div className="flex items-center justify-between border-b border-gray-800/80 pb-2 px-1">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400/90 font-sans">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{groupName}</span>
                </div>
                <span className="text-[11px] text-gray-500 font-mono bg-gray-900 px-2 py-0.5 rounded-md border border-gray-800">
                  {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {/* Grid-based History Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      onSelectHistoryItem(item);
                      onClose();
                    }}
                    className="relative bg-[#18181f] border border-gray-800 hover:border-amber-500/60 rounded-2xl overflow-hidden shadow-lg hover:shadow-amber-500/10 transition-all cursor-pointer group flex flex-col"
                  >
                    {/* Top Section: Expression Field */}
                    <div className="bg-[#131317] p-3.5 border-b border-gray-800/90 flex flex-col justify-between gap-2 min-h-[4.5rem]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold tracking-wider text-gray-500 uppercase font-sans">
                          Expression
                        </span>
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => handleCopyResult(e, item.expression, `expr-${item.id}`)}
                            className="p-1 rounded-md text-gray-400 hover:text-amber-300 hover:bg-gray-800 transition-all cursor-pointer"
                            title="Copy Expression"
                          >
                            {copiedId === `expr-${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="text-sm sm:text-base text-gray-200 font-medium group-hover:text-white transition-colors overflow-x-auto no-scrollbar whitespace-nowrap tracking-wide py-0.5">
                        {formatMathOperatorsForDisplay(item.expression)}
                      </div>
                    </div>

                    {/* Bottom Section: Result Field */}
                    <div className="bg-[#1c1c24] group-hover:bg-[#20202a] p-3.5 flex items-center justify-between gap-3 transition-colors">
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold font-mono">
                          =
                        </span>
                      </div>

                      <div className="text-lg sm:text-xl font-extrabold text-amber-400 text-right tracking-wide overflow-x-auto no-scrollbar whitespace-nowrap flex-1">
                        {formatMathOperatorsForDisplay(item.result)}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => handleCopyResult(e, item.result, `res-${item.id}`)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-amber-400 hover:bg-amber-400/10 border border-transparent hover:border-amber-400/20 transition-all cursor-pointer"
                          title="Copy Result"
                        >
                          {copiedId === `res-${item.id}` ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <div
                          className="p-1.5 rounded-lg text-gray-500 group-hover:text-amber-400 transition-colors"
                          title="Load into Calculator"
                        >
                          <CornerDownLeft className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};


