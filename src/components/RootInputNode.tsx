import React from 'react';
import { ExprNodeRoot } from '../utils/fractionUtils';

interface RootInputNodeProps {
  node: ExprNodeRoot;
  cursorPosition: number;
  handleSetCursor: (pos: number) => void;
  renderNodeList: (nodes: any[]) => React.ReactNode[];
  cursorEl: React.ReactNode;
}

export const RootInputNode: React.FC<RootInputNodeProps> = ({
  node,
  cursorPosition,
  handleSetCursor,
  renderNodeList,
  cursorEl,
}) => {
  const isDegEmpty =
    node.degNodes.length === 0 ||
    (node.degNodes.length === 1 && node.degNodes[0].type === 'text' && !node.degNodes[0].text);

  const isRadEmpty =
    node.radNodes.length === 0 ||
    (node.radNodes.length === 1 && node.radNodes[0].type === 'text' && !node.radNodes[0].text);

  const isDegActive = cursorPosition >= node.degStart && cursorPosition <= node.degEnd;
  const isRadActive = cursorPosition >= node.radStart && cursorPosition <= node.radEnd;

  return (
    <div className="inline-flex items-end align-bottom mx-1 sm:mx-1.5 my-0.5 select-none font-bold text-current shrink-0 gap-0.5">
      {/* Upper-Left Degree/Index Box */}
      <div className="flex flex-col justify-start self-start -mr-1 z-10">
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleSetCursor(node.degStart);
          }}
          className={`min-w-[1.25em] sm:min-w-[1.4em] min-h-[1.25em] sm:min-h-[1.4em] px-1 py-0.2 text-center text-xs sm:text-xs flex items-center justify-center cursor-pointer rounded transition-all leading-none ${
            isDegActive
              ? 'ring-2 ring-amber-400 bg-amber-400/25 text-amber-300 font-extrabold shadow-sm'
              : 'hover:bg-current/15'
          } ${
            isDegEmpty
              ? 'border border-dashed border-current/60 bg-current/5'
              : 'border border-current/40'
          }`}
          title="Root Degree/Index (Click to edit)"
        >
          {isDegEmpty ? (
            isDegActive ? cursorEl : <span className="opacity-60 text-[10px] sm:text-xs">□</span>
          ) : (
            renderNodeList(node.degNodes)
          )}
        </div>
      </div>

      {/* Radical symbol with top bar extending over the Radicand box */}
      <div className="inline-flex items-stretch justify-start">
        {/* Radical V-Hook SVG / symbol */}
        <div className="flex items-center justify-center pr-[1px] select-none shrink-0 font-sans leading-none text-current">
          <svg className="w-3.5 h-7 sm:w-4 sm:h-8 fill-none stroke-current stroke-[2.5]" viewBox="0 0 16 32">
            <path d="M 2 18 L 6 28 L 14 3 L 16 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* Radicand container under the top radical bar */}
        <div className="inline-flex flex-col items-stretch justify-center border-t-2 border-current pt-1 pl-1 pr-1.5 pb-0.5">
          <div
            onClick={(e) => {
              e.stopPropagation();
              handleSetCursor(node.radStart);
            }}
            className={`w-full min-w-[1.5em] sm:min-w-[1.8em] min-h-[1.4em] sm:min-h-[1.6em] px-1.5 py-0.5 text-center flex items-center justify-center cursor-pointer rounded transition-all leading-none ${
              isRadActive
                ? 'ring-2 ring-amber-400 bg-amber-400/25 text-amber-300 font-extrabold shadow-sm'
                : 'hover:bg-current/15'
            } ${
              isRadEmpty
                ? 'border border-dashed border-current/60 bg-current/5'
                : ''
            }`}
            title="Radicand (Click to edit)"
          >
            {isRadEmpty ? (
              isRadActive ? cursorEl : <span className="opacity-60 text-xs sm:text-sm">□</span>
            ) : (
              renderNodeList(node.radNodes)
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
