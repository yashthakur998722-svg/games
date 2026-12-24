import React, { useState } from 'react';
import { findKing, getLegalMovesForSquare } from '../game/chessEngine';
import type { GameState, Move, PieceColor, SquareCoord } from '../game/types';
import { PIECE_LABELS } from '../game/types';
import { ChessPieceSVG } from './ChessPieceSVG';

const FILES = 'abcdefgh';
const RANKS = '87654321';

interface ChessBoardProps {
  gameState: GameState;
  flipped: boolean;
  selectedSquare: SquareCoord | null;
  legalMovesForSelected: Move[];
  hintMove: Move | null;
  disabled: boolean;
  impactSquare: { coord: SquareCoord; key: number; color: PieceColor } | null;
  onSquareClick: (coord: SquareCoord) => void;
  onDirectMove: (move: Move) => void;
}

function sameCoord(a: SquareCoord | null | undefined, b: SquareCoord | null | undefined): boolean {
  return Boolean(a && b && a.row === b.row && a.col === b.col);
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  gameState,
  flipped,
  selectedSquare,
  legalMovesForSelected,
  hintMove,
  disabled,
  impactSquare,
  onSquareClick,
  onDirectMove,
}) => {
  const [dragFrom, setDragFrom] = useState<SquareCoord | null>(null);
  const [hoverSquare, setHoverSquare] = useState<SquareCoord | null>(null);

  const lastMove = gameState.history.length > 0 ? gameState.history[gameState.history.length - 1] : null;
  const checkKingCoord =
    gameState.status === 'check' || gameState.status === 'checkmate'
      ? findKing(gameState.board, gameState.turn)
      : null;

  const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const handleDragStart = (e: React.DragEvent, coord: SquareCoord) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    const piece = gameState.board[coord.row][coord.col];
    if (!piece || piece.color !== gameState.turn) {
      e.preventDefault();
      return;
    }
    setDragFrom(coord);
    onSquareClick(coord);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `${coord.row},${coord.col}`);
  };

  const handleDrop = (e: React.DragEvent, target: SquareCoord) => {
    e.preventDefault();
    setHoverSquare(null);
    if (!dragFrom || disabled) {
      setDragFrom(null);
      return;
    }
    const originMoves = getLegalMovesForSquare(gameState, dragFrom);
    const match = originMoves.find((m) => sameCoord(m.to, target));
    if (match) {
      onDirectMove(match);
    } else if (!sameCoord(dragFrom, target)) {
      onSquareClick(target);
    }
    setDragFrom(null);
  };

  return (
    <div className="relative w-full max-w-[min(680px,calc(100dvh-195px))] mx-auto select-none touch-manipulation">
      {/* Carved Mahogany Frame with subtle brass inlay */}
      <div className="p-1.5 sm:p-3.5 rounded-xl bg-gradient-to-br from-[#2d2119] via-[#1f1611] to-[#17110d] border border-[#b89352]/40 shadow-[0_24px_60px_rgba(0,0,0,0.68)]">
        <div className="relative p-[2px] rounded-md bg-gradient-to-br from-[#d4af6a]/55 via-[#8e6e36]/35 to-[#d4af6a]/50">
          <div
            className="grid grid-cols-8 aspect-square w-full overflow-hidden rounded-[4px]"
            role="grid"
            aria-label="Chessboard"
          >
            {rowOrder.map((row, vr) =>
              colOrder.map((col, vc) => {
                const coord: SquareCoord = { row, col };
                const piece = gameState.board[row][col];
                const isLight = (row + col) % 2 === 0;
                const isSelected = sameCoord(selectedSquare, coord);
                const isLastFrom = lastMove && sameCoord(lastMove.from, coord);
                const isLastTo = lastMove && sameCoord(lastMove.to, coord);
                const isHintFrom = hintMove && sameCoord(hintMove.from, coord);
                const isHintTo = hintMove && sameCoord(hintMove.to, coord);
                const isKingInCheck = sameCoord(checkKingCoord, coord);
                const legalTarget = legalMovesForSelected.find((m) => sameCoord(m.to, coord));
                const isCaptureTarget = Boolean(legalTarget?.captured);
                const isDragHover = hoverSquare && sameCoord(hoverSquare, coord) && Boolean(legalTarget);
                const hasImpact = impactSquare && sameCoord(impactSquare.coord, coord);

                const squareBg = isLight ? 'bg-[#e6dac3]' : 'bg-[#634f40]';

                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    role="gridcell"
                    aria-label={`${FILES[col]}${RANKS[row]}${piece ? `, ${piece.color === 'w' ? 'White' : 'Black'} ${PIECE_LABELS[piece.type]}` : ''}`}
                    onClick={() => !disabled && onSquareClick(coord)}
                    onDragOver={(e) => {
                      if (!disabled) {
                        e.preventDefault();
                        if (!sameCoord(hoverSquare, coord)) setHoverSquare(coord);
                      }
                    }}
                    onDragLeave={() => {
                      if (sameCoord(hoverSquare, coord)) setHoverSquare(null);
                    }}
                    onDrop={(e) => handleDrop(e, coord)}
                    className={`relative flex items-center justify-center aspect-square p-0 border-0 transition-colors duration-150 focus-visible:z-30 ${squareBg} ${
                      disabled ? 'cursor-default' : piece && piece.color === gameState.turn ? 'cursor-pointer' : legalTarget ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {/* Last Move Subtle Warm Brass Wash */}
                    {(isLastFrom || isLastTo) && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: isLight ? 'rgba(212, 175, 106, 0.42)' : 'rgba(212, 175, 106, 0.34)',
                        }}
                      />
                    )}

                    {/* Hint Highlight */}
                    {(isHintFrom || isHintTo) && (
                      <span
                        className="absolute inset-0 pointer-events-none ring-2 ring-inset ring-emerald-400/90"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.22)',
                        }}
                      />
                    )}

                    {/* Selected Square Highlight */}
                    {isSelected && (
                      <span
                        className="absolute inset-0 pointer-events-none ring-2 ring-inset ring-[#f3d28b]"
                        style={{ backgroundColor: 'rgba(212, 175, 106, 0.5)' }}
                      />
                    )}

                    {/* King Check Warning Glow */}
                    {isKingInCheck && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'radial-gradient(circle, rgba(220,38,38,0.82) 0%, rgba(185,28,28,0.45) 55%, rgba(127,29,29,0.12) 100%)',
                        }}
                      />
                    )}

                    {/* Drag Hover Highlight */}
                    {isDragHover && (
                      <span className="absolute inset-0 pointer-events-none ring-2 ring-inset ring-white/90 bg-white/15" />
                    )}

                    {/* Rank / File Edge Coordinates */}
                    {vc === 0 && (
                      <span
                        className={`absolute top-1 left-1.5 text-[10px] sm:text-[11px] font-mono font-medium leading-none pointer-events-none ${
                          isLight ? 'text-[#6a5442]/80' : 'text-[#e6dac3]/80'
                        }`}
                      >
                        {RANKS[row]}
                      </span>
                    )}
                    {vr === 7 && (
                      <span
                        className={`absolute bottom-0.5 right-1.5 text-[10px] sm:text-[11px] font-mono font-medium leading-none pointer-events-none ${
                          isLight ? 'text-[#6a5442]/80' : 'text-[#e6dac3]/80'
                        }`}
                      >
                        {FILES[col]}
                      </span>
                    )}

                    {/* Legal Move Indicators */}
                    {legalTarget && !isCaptureTarget && (
                      <span className="absolute w-[28%] h-[28%] rounded-full bg-[#1a130e]/38 ring-1 ring-white/25 pointer-events-none" />
                    )}
                    {isCaptureTarget && (
                      <span className="absolute inset-1 rounded-sm ring-[3px] ring-[#dc2626]/85 pointer-events-none shadow-[inset_0_0_12px_rgba(220,38,38,0.45)]" />
                    )}

                    {/* Chess Piece */}
                    {piece && (
                      <div
                        draggable={!disabled && piece.color === gameState.turn}
                        onDragStart={(e) => handleDragStart(e, coord)}
                        className={`relative z-10 w-[86%] h-[86%] flex items-center justify-center transition-transform duration-150 ${
                          isSelected ? 'scale-108 -translate-y-0.5' : 'hover:scale-104'
                        }`}
                      >
                        <ChessPieceSVG
                          type={piece.type}
                          color={piece.color}
                          className="w-full h-full pointer-events-none"
                        />
                      </div>
                    )}

                    {/* On-Board Impact Slash & Shockwave Effect */}
                    {hasImpact && impactSquare && (
                      <span
                        key={impactSquare.key}
                        className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
                      >
                        <span className="absolute inset-0 bg-[#fde68a]/65 animate-board-flash" />
                        <span
                          className="absolute w-[82%] h-[82%] rounded-full border-4 border-[#dc2626] animate-board-ring"
                        />
                        <span
                          className="w-[115%] h-2.5 rounded-full shadow-[0_0_14px_rgba(255,244,196,0.95)] animate-board-slash"
                          style={{
                            backgroundColor: impactSquare.color === 'w' ? '#fef3c7' : '#fb7185',
                          }}
                        />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
