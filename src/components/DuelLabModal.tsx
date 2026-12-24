import React, { useState } from 'react';
import { Swords, X } from 'lucide-react';
import type { BattleEvent, PieceType } from '../game/types';
import { PIECE_LABELS, PIECE_WEAPONS } from '../game/types';
import { ChessPieceSVG } from './ChessPieceSVG';

interface DuelLabModalProps {
  onLaunchDuel: (battle: BattleEvent) => void;
  onClose: () => void;
}

const ALL_TYPES: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];

export const DuelLabModal: React.FC<DuelLabModalProps> = ({ onLaunchDuel, onClose }) => {
  const [attacker, setAttacker] = useState<PieceType>('q');
  const [defender, setDefender] = useState<PieceType>('k');

  const handleFight = () => {
    onClose();
    onLaunchDuel({
      id: `preview-${Date.now()}`,
      attacker: { id: 'preview-atk', color: 'w', type: attacker },
      defender: { id: 'preview-def', color: 'b', type: defender },
      squareLabel: 'e8',
      isCheckmate: defender === 'k',
      san: defender === 'k' ? `${attacker.toUpperCase()}xe8#` : `${attacker.toUpperCase()}xe8`,
      isPreview: true,
    });
  };

  return (
    <div
      role="dialog"
      aria-label="Arena Duel Preview"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto scroll-quiet rounded-xl border border-[#b89352]/45 bg-[#1b1512] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-xl font-bold text-[#f7eedf]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Arena Duel Preview
            </h2>
            <p className="mt-1 text-sm text-[#c8b9a1]">
              Pick any two pieces to watch their clash and kill animation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Arena Duel Preview"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#c8b9a1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <div className="text-xs font-medium text-[#d4af6a] mb-2">
              Attacker (White) · {PIECE_WEAPONS[attacker]}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ALL_TYPES.map((type) => (
                <button
                  key={`atk-${type}`}
                  type="button"
                  onClick={() => setAttacker(type)}
                  className={`min-h-[68px] flex flex-col items-center justify-center gap-1 rounded-lg border p-2 transition-colors cursor-pointer touch-manipulation ${
                    attacker === type
                      ? 'border-[#d4af6a] bg-[#d4af6a]/20 text-white'
                      : 'border-white/10 bg-[#251d18] text-[#c8b9a1] hover:border-white/30'
                  }`}
                >
                  <ChessPieceSVG type={type} color="w" className="w-9 h-9" />
                  <span className="text-[11px] font-medium whitespace-nowrap">{PIECE_LABELS[type]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#e0707d] mb-2">
              Defender (Black) · {defender === 'k' ? 'Triggers Checkmate Finale' : 'Slain in Combat'}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ALL_TYPES.map((type) => (
                <button
                  key={`def-${type}`}
                  type="button"
                  onClick={() => setDefender(type)}
                  className={`min-h-[68px] flex flex-col items-center justify-center gap-1 rounded-lg border p-2 transition-colors cursor-pointer touch-manipulation ${
                    defender === type
                      ? 'border-[#d1495b] bg-[#d1495b]/20 text-white'
                      : 'border-white/10 bg-[#251d18] text-[#c8b9a1] hover:border-white/30'
                  }`}
                >
                  <ChessPieceSVG type={type} color="b" className="w-9 h-9" />
                  <span className="text-[11px] font-medium whitespace-nowrap">{PIECE_LABELS[type]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-sm text-[#c8b9a1] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFight}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c89a45] text-[#17110d] font-semibold text-sm hover:bg-[#dfb460] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            Watch Duel
          </button>
        </div>
      </div>
    </div>
  );
};
