import React from 'react';
import type { PieceColor, PieceType } from '../game/types';
import { PIECE_LABELS } from '../game/types';
import { ChessPieceSVG } from './ChessPieceSVG';

interface PromotionModalProps {
  color: PieceColor;
  onSelect: (type: PieceType) => void;
  onCancel: () => void;
}

const PROMO_OPTIONS: PieceType[] = ['q', 'r', 'b', 'n'];

export const PromotionModal: React.FC<PromotionModalProps> = ({ color, onSelect, onCancel }) => {
  return (
    <div
      role="dialog"
      aria-label="Promote Pawn"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-xl border border-[#b89352]/45 bg-[#1b1512] p-6 shadow-2xl">
        <h2
          className="text-xl font-bold text-[#f7eedf] text-center"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Promote Soldier
        </h2>
        <p className="mt-1 text-sm text-[#c8b9a1] text-center">
          Choose a champion to enter the battlefield.
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PROMO_OPTIONS.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onSelect(type)}
              className="min-h-[76px] flex flex-col items-center justify-center gap-1.5 rounded-lg border border-[#b89352]/25 bg-[#251d18] p-2.5 hover:border-[#d4af6a] hover:bg-[#31261f] transition-colors cursor-pointer touch-manipulation"
            >
              <ChessPieceSVG type={type} color={color} className="w-12 h-12" />
              <span className="text-xs font-medium text-[#efe5d5] whitespace-nowrap">
                {PIECE_LABELS[type]}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="mt-5 min-h-[44px] w-full py-2 text-sm text-[#c8b9a1] hover:text-white transition-colors cursor-pointer"
        >
          Cancel Move
        </button>
      </div>
    </div>
  );
};
