import React from 'react';
import { ExprNodeFraction, ExprNodeMixedFraction } from '../utils/fractionUtils';

interface FractionInputNodeProps {
  node: ExprNodeFraction | ExprNodeMixedFraction;
  cursorPosition: number;
  handleSetCursor: (pos: number) => void;
  renderNodeList: (nodes: any[]) => React.ReactNode[];
  cursorEl: React.ReactNode;
}

export const FractionInputNode: React.FC<FractionInputNodeProps> = ({
  node,
  cursorPosition,
  handleSetCursor,
  renderNodeList,
  cursorEl,
}) => {
  const isMixed = node.type === 'mixedFraction';

  const isWholeEmpty = isMixed
    ? node.wholeNodes.length === 0 ||
      (node.wholeNodes.length === 1 && node.wholeNodes[0].type === 'text' && !node.wholeNodes[0].text)
    : true;

  const isNumEmpty =
    node.numNodes.length === 0 ||
    (node.numNodes.length === 1 && node.numNodes[0].type === 'text' && !node.numNodes[0].text);
  const isDenEmpty =
    node.denNodes.length === 0 ||
    (node.denNodes.length === 1 && node.denNodes[0].type === 'text' && !node.denNodes[0].text);

  const isWholeActive = isMixed && cursorPosition >= node.wholeStart && cursorPosition <= node.wholeEnd;
  const isNumActive = cursorPosition >= node.numStart && cursorPosition <= node.numEnd;
  const isDenActive = cursorPosition >= node.denStart && cursorPosition <= node.denEnd;

  return (
    <div className="inline-flex items-center align-middle mx-1 sm:mx-1.5 my-0.5 select-none font-bold text-current shrink-0 gap-1 sm:gap-1.5">
      {/* Whole Number Box (if mixed fraction) */}
      {isMixed && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleSetCursor(node.wholeStart);
          }}
          className={`min-w-[1.5em] sm:min-w-[1.75em] min-h-[1.75em] sm:min-h-[2.2em] px-1.5 sm:px-2 py-0.5 text-center flex items-center justify-center cursor-pointer rounded transition-all leading-none ${
            isWholeActive
              ? 'ring-2 ring-amber-400 bg-amber-400/25 text-amber-300 font-extrabold shadow-sm'
              : 'hover:bg-current/15'
          } ${
            isWholeEmpty
              ? 'border border-dashed border-amber-400/80 bg-amber-400/10'
              : ''
          }`}
          title="Whole Number Part (Click to edit)"
        >
          {isWholeEmpty ? (
            isWholeActive ? cursorEl : <span className="opacity-60 text-xs sm:text-sm font-semibold">□</span>
          ) : (
            renderNodeList(node.wholeNodes)
          )}
        </div>
      )}

      {/* Vertical Numerator / Denominator Stack */}
      <div className="inline-flex flex-col items-stretch justify-center align-middle">
        {/* Top Box: Numerator */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleSetCursor(node.numStart);
          }}
          className={`w-full min-w-[1.5em] sm:min-w-[1.75em] min-h-[1.4em] sm:min-h-[1.5em] px-1.5 py-0.5 text-center flex items-center justify-center cursor-pointer rounded transition-all leading-none ${
            isNumActive
              ? 'ring-2 ring-amber-400 bg-amber-400/25 text-amber-300 font-extrabold shadow-sm'
              : 'hover:bg-current/15'
          } ${
            isNumEmpty
              ? 'border border-dashed border-current/60 bg-current/5'
              : ''
          }`}
          title="Numerator (Click to edit)"
        >
          {isNumEmpty ? (
            isNumActive ? cursorEl : <span className="opacity-60 text-xs sm:text-sm">□</span>
          ) : (
            renderNodeList(node.numNodes)
          )}
        </div>

        {/* Horizontal Fraction Bar */}
        <div className="w-full h-[2px] sm:h-[2.5px] bg-current my-0.5 sm:my-1 rounded-full shrink-0 opacity-85" />

        {/* Bottom Box: Denominator */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleSetCursor(node.denStart);
          }}
          className={`w-full min-w-[1.5em] sm:min-w-[1.75em] min-h-[1.4em] sm:min-h-[1.5em] px-1.5 py-0.5 text-center flex items-center justify-center cursor-pointer rounded transition-all leading-none ${
            isDenActive
              ? 'ring-2 ring-amber-400 bg-amber-400/25 text-amber-300 font-extrabold shadow-sm'
              : 'hover:bg-current/15'
          } ${
            isDenEmpty
              ? 'border border-dashed border-current/60 bg-current/5'
              : ''
          }`}
          title="Denominator (Click to edit)"
        >
          {isDenEmpty ? (
            isDenActive ? cursorEl : <span className="opacity-60 text-xs sm:text-sm">□</span>
          ) : (
            renderNodeList(node.denNodes)
          )}
        </div>
      </div>
    </div>
  );
};
