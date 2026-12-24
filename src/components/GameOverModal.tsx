import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { GameMode, GameState, PieceColor } from '../game/types';

interface GameOverModalProps {
  gameState: GameState;
  mode: GameMode;
  playerColor: PieceColor;
  whitePlayerName: string;
  blackPlayerName: string;
  onPlayAgain: () => void;
  onReviewBoard: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  gameState,
  mode,
  playerColor,
  whitePlayerName,
  blackPlayerName,
  onPlayAgain,
  onReviewBoard,
}) => {
  const isCheckmate = gameState.status === 'checkmate';
  const winnerLabel = gameState.winner === 'w' ? 'White' : 'Black';
  const winnerName =
    gameState.winner === 'w'
      ? whitePlayerName.trim() || 'Player 1'
      : blackPlayerName.trim() || 'Player 2';

  let headline = 'Draw';
  let subtitle = 'The battle ends in a stalemate.';

  if (isCheckmate && gameState.winner) {
    if (mode === 'ai') {
      const playerWon = gameState.winner === playerColor;
      headline = playerWon ? 'Victory' : 'Defeat';
      subtitle = playerWon
        ? `Your army checkmated the enemy ${gameState.winner === 'w' ? 'Black' : 'White'} King.`
        : `The ${winnerLabel} army checkmated your King.`;
    } else {
      headline = `${winnerName} Wins`;
      subtitle = `${winnerLabel} delivered checkmate on move ${gameState.fullMoveNumber}.`;
    }
  } else if (gameState.status === 'draw_repetition') {
    subtitle = 'Draw by threefold repetition.';
  } else if (gameState.status === 'draw_fifty') {
    subtitle = 'Draw by fifty-move rule.';
  } else if (gameState.status === 'draw_insufficient') {
    subtitle = 'Draw by insufficient material.';
  }

  return (
    <div
      role="dialog"
      aria-label="Game Over"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/72 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-[#b89352]/50 bg-[#1b1512] p-7 text-center shadow-2xl">
        <div
          className="text-3xl sm:text-4xl font-bold text-[#f7eedf] tracking-wide"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {headline}
        </div>
        <p className="mt-2 text-sm text-[#c8b9a1]">{subtitle}</p>

        <div className="mt-6 grid grid-cols-3 gap-4 border-y border-white/10 py-4 text-center">
          <div>
            <div className="font-mono text-xl font-semibold text-white tabular-nums">
              {gameState.history.length}
            </div>
            <div className="text-xs text-[#b7a68e]">Moves</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold text-[#f3d28b] tabular-nums">
              {gameState.capturedByWhite.length}
            </div>
            <div className="text-xs text-[#b7a68e]">White Kills</div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold text-[#eb6d7b] tabular-nums">
              {gameState.capturedByBlack.length}
            </div>
            <div className="text-xs text-[#b7a68e]">Black Kills</div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReviewBoard}
            className="px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-[#e7dcc9] hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
          >
            Review Board
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c89a45] text-[#17110d] text-sm font-semibold hover:bg-[#dfb460] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
