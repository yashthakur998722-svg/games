import React from 'react';
import type { PieceColor, PieceType } from '../game/types';

interface ChessPieceSVGProps {
  type: PieceType;
  color: PieceColor;
  className?: string;
}

export const ChessPieceSVG: React.FC<ChessPieceSVGProps> = ({ type, color, className = '' }) => {
  const isWhite = color === 'w';
  const fillMain = isWhite ? '#F3ECDD' : '#241F23';
  const fillShadow = isWhite ? '#CBB994' : '#120F13';
  const strokeMain = isWhite ? '#4E3B23' : '#C89E5C';
  const accent = isWhite ? '#C99A45' : '#C83B4B';
  const highlight = isWhite ? '#FFFDF8' : '#584B54';
  const gradId = `piece-grad-${type}-${color}`;
  const accentGradId = `piece-acc-${type}-${color}`;

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      style={{ filter: isWhite ? 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))' : 'drop-shadow(0 3px 4px rgba(0,0,0,0.65))' }}
    >
      <defs>
        <linearGradient id={gradId} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={highlight} />
          <stop offset="48%" stopColor={fillMain} />
          <stop offset="100%" stopColor={fillShadow} />
        </linearGradient>
        <linearGradient id={accentGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isWhite ? '#F3D28B' : '#EB5E6E'} />
          <stop offset="100%" stopColor={accent} />
        </linearGradient>
      </defs>

      {type === 'p' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Soldier base */}
          <path d="M26 86 C26 76, 36 72, 38 66 L62 66 C64 72, 74 76, 74 86 Z" fill={`url(#${gradId})`} />
          <rect x="22" y="84" width="56" height="8" rx="4" fill={`url(#${gradId})`} />
          {/* Armored torso / collar */}
          <path d="M36 66 L41 44 L59 44 L64 66 Z" fill={`url(#${gradId})`} />
          <path d="M33 48 C33 43, 67 43, 67 48 C67 52, 33 52, 33 48 Z" fill={`url(#${accentGradId})`} />
          {/* Helmeted head with subtle plume */}
          <path d="M50 14 C56 15, 60 19, 61 23 L52 24 Z" fill={`url(#${accentGradId})`} />
          <circle cx="50" cy="31" r="12.5" fill={`url(#${gradId})`} />
          <path d="M41 31 L59 31" stroke={strokeMain} strokeWidth="2.4" opacity="0.8" />
          {/* Emblem dot */}
          <circle cx="50" cy="58" r="3" fill={`url(#${accentGradId})`} stroke="none" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Heavy fortress base */}
          <rect x="20" y="83" width="60" height="9" rx="4" fill={`url(#${gradId})`} />
          <path d="M26 83 L32 71 L68 71 L74 83 Z" fill={`url(#${gradId})`} />
          {/* Thick tower body */}
          <path d="M32 71 L36 37 L64 37 L68 71 Z" fill={`url(#${gradId})`} />
          {/* Battlements crown */}
          <path d="M26 37 L26 19 L36 19 L36 27 L44 27 L44 17 L56 17 L56 27 L64 27 L64 19 L74 19 L74 37 Z" fill={`url(#${gradId})`} />
          {/* Brass trim band */}
          <rect x="30" y="34" width="40" height="6" rx="2" fill={`url(#${accentGradId})`} />
          {/* Embrasure slit */}
          <rect x="46.5" y="47" width="7" height="14" rx="2" fill={strokeMain} stroke="none" />
          <path d="M34 71 L66 71" stroke={accent} strokeWidth="2.5" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Plinth */}
          <rect x="20" y="83" width="60" height="9" rx="4" fill={`url(#${gradId})`} />
          <path d="M27 83 C28 73, 35 69, 39 62 L66 62 C69 69, 73 74, 74 83 Z" fill={`url(#${gradId})`} />
          {/* Armored warhorse neck & head */}
          <path
            d="M32 68 C29 52, 34 36, 40 27 C39 20, 41 14, 46 13 C48 16, 49 18, 52 19 C57 18, 63 22, 68 29 C73 35, 77 41, 75 47 C72 52, 64 51, 58 47 C55 45, 53 45, 51 47 C55 54, 65 59, 69 72 L32 72 Z"
            fill={`url(#${gradId})`}
          />
          {/* Crest mane */}
          <path
            d="M38 25 C29 31, 25 46, 28 60 L34 60 C32 47, 36 35, 42 29 Z"
            fill={`url(#${accentGradId})`}
          />
          {/* Bridle strap */}
          <path d="M52 38 L69 44" stroke={accent} strokeWidth="3" />
          {/* Fierce eye */}
          <circle cx="54" cy="31" r="2.6" fill={isWhite ? '#4E3B23' : '#EB5E6E'} stroke="none" />
          <circle cx="67" cy="43" r="1.8" fill={strokeMain} stroke="none" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Base */}
          <rect x="22" y="83" width="56" height="9" rx="4" fill={`url(#${gradId})`} />
          <path d="M29 83 C31 74, 38 70, 40 60 L60 60 C62 70, 69 74, 71 83 Z" fill={`url(#${gradId})`} />
          {/* Cloak collar */}
          <path d="M31 59 C31 53, 69 53, 69 59 C69 64, 31 64, 31 59 Z" fill={`url(#${accentGradId})`} />
          {/* Tall pointed mitre */}
          <path d="M50 18 C36 28, 32 44, 38 56 L62 56 C68 44, 64 28, 50 18 Z" fill={`url(#${gradId})`} />
          {/* Mitre slash */}
          <path d="M44 33 L58 43" stroke={accent} strokeWidth="3.2" />
          {/* Finial orb */}
          <circle cx="50" cy="14" r="5" fill={`url(#${accentGradId})`} />
          {/* Robe cross */}
          <path d="M50 68 L50 78 M45 73 L55 73" stroke={accent} strokeWidth="2.8" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Royal base */}
          <rect x="19" y="83" width="62" height="9" rx="4" fill={`url(#${gradId})`} />
          <path d="M26 83 C29 73, 35 68, 37 59 L63 59 C65 68, 71 73, 74 83 Z" fill={`url(#${gradId})`} />
          {/* Imperial gown torso */}
          <path d="M34 59 L22 30 L38 44 L44 21 L50 41 L56 21 L62 44 L78 30 L66 59 Z" fill={`url(#${gradId})`} />
          {/* Diadem belt */}
          <rect x="31" y="55" width="38" height="7" rx="3" fill={`url(#${accentGradId})`} />
          {/* Crown pearls */}
          <circle cx="20" cy="27" r="4.2" fill={`url(#${accentGradId})`} />
          <circle cx="43" cy="18" r="4.4" fill={`url(#${accentGradId})`} />
          <circle cx="57" cy="18" r="4.4" fill={`url(#${accentGradId})`} />
          <circle cx="80" cy="27" r="4.2" fill={`url(#${accentGradId})`} />
          <circle cx="50" cy="70" r="3.6" fill={`url(#${accentGradId})`} stroke="none" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={strokeMain} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Sovereign cross finial */}
          <path d="M50 7 L50 22 M43 13 L57 13" stroke={accent} strokeWidth="4.4" />
          {/* Base */}
          <rect x="18" y="83" width="64" height="9" rx="4" fill={`url(#${gradId})`} />
          <path d="M25 83 C28 73, 34 69, 36 60 L64 60 C66 69, 72 73, 75 83 Z" fill={`url(#${gradId})`} />
          {/* Broad royal crown body */}
          <path
            d="M34 60 L24 38 C21 29, 30 22, 42 26 C46 28, 48 31, 50 31 C52 31, 54 28, 58 26 C70 22, 79 29, 76 38 L66 60 Z"
            fill={`url(#${gradId})`}
          />
          {/* Center ridge */}
          <path d="M50 22 L50 56" stroke={strokeMain} strokeWidth="2.6" opacity="0.7" />
          {/* Royal band */}
          <rect x="30" y="55" width="40" height="7" rx="3" fill={`url(#${accentGradId})`} />
          {/* Jewel on front */}
          <path d="M50 37 L55 44 L50 50 L45 44 Z" fill={`url(#${accentGradId})`} stroke="none" />
        </g>
      )}
    </svg>
  );
};
