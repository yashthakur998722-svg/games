import React from 'react';
import type { PieceColor, PieceType } from '../game/types';

export type WarriorPose =
  | 'idle'
  | 'charge'
  | 'clash'
  | 'strike'
  | 'victory'
  | 'parry'
  | 'stagger'
  | 'fallen';

interface BattleWarriorSVGProps {
  type: PieceType;
  color: PieceColor;
  facing: 'left' | 'right';
  pose: WarriorPose;
  loseCrown?: boolean;
  className?: string;
}

export const BattleWarriorSVG: React.FC<BattleWarriorSVGProps> = ({
  type,
  color,
  facing,
  pose,
  loseCrown = false,
  className = '',
}) => {
  const isWhite = color === 'w';
  const armorLight = isWhite ? '#F3ECDC' : '#40363C';
  const armorMid = isWhite ? '#CFC0A0' : '#261F25';
  const armorDark = isWhite ? '#8D7A56' : '#141014';
  const trim = isWhite ? '#D4A84E' : '#C7384B';
  const trimBright = isWhite ? '#F9DC97' : '#F06A7A';
  const cloth = isWhite ? '#2F4863' : '#6A1C28';
  const steel = isWhite ? '#E6ECF2' : '#9AA4B2';
  const outline = isWhite ? '#382B1B' : '#0B090C';
  const glow = isWhite ? '#F7D070' : '#E54B5E';

  const flip = facing === 'left' ? -1 : 1;

  // Pose-driven articulation values
  let bodyTransform = 'translate(0, 0) rotate(0)';
  let weaponArmTransform = 'rotate(0 110 112)';
  let shieldArmTransform = 'rotate(0 92 118)';
  let capeTransform = 'rotate(0 82 104)';
  let legFront = 'rotate(0 105 162)';
  let legBack = 'rotate(0 92 162)';
  let opacity = 1;

  if (pose === 'charge') {
    bodyTransform = 'translate(16, -6) rotate(8)';
    weaponArmTransform = 'rotate(-55 110 112)';
    shieldArmTransform = 'rotate(-14 92 118)';
    capeTransform = 'rotate(24 82 104)';
    legFront = 'rotate(-22 105 162)';
    legBack = 'rotate(22 92 162)';
  } else if (pose === 'clash') {
    bodyTransform = 'translate(28, -2) rotate(12)';
    weaponArmTransform = 'rotate(26 110 112)';
    shieldArmTransform = 'rotate(-20 92 118)';
    capeTransform = 'rotate(20 82 104)';
    legFront = 'rotate(-28 105 162)';
    legBack = 'rotate(24 92 162)';
  } else if (pose === 'strike') {
    bodyTransform = 'translate(42, 4) rotate(16)';
    weaponArmTransform = 'rotate(58 110 112)';
    shieldArmTransform = 'rotate(-26 92 118)';
    capeTransform = 'rotate(36 82 104)';
    legFront = 'rotate(-34 105 162)';
    legBack = 'rotate(28 92 162)';
  } else if (pose === 'victory') {
    bodyTransform = 'translate(10, -4) rotate(-3)';
    weaponArmTransform = 'rotate(-68 110 112)';
    shieldArmTransform = 'rotate(-8 92 118)';
    capeTransform = 'rotate(12 82 104)';
  } else if (pose === 'parry') {
    bodyTransform = 'translate(-8, 2) rotate(-7)';
    weaponArmTransform = 'rotate(-38 110 112)';
    shieldArmTransform = 'rotate(-34 92 118)';
    capeTransform = 'rotate(-10 82 104)';
    legFront = 'rotate(-16 105 162)';
    legBack = 'rotate(16 92 162)';
  } else if (pose === 'stagger') {
    bodyTransform = 'translate(-26, 8) rotate(-24)';
    weaponArmTransform = 'rotate(52 110 112)';
    shieldArmTransform = 'rotate(42 92 118)';
    capeTransform = 'rotate(-28 82 104)';
    legFront = 'rotate(-10 105 162)';
    legBack = 'rotate(24 92 162)';
  } else if (pose === 'fallen') {
    bodyTransform = 'translate(-44, 62) rotate(-78)';
    weaponArmTransform = 'rotate(78 110 112)';
    shieldArmTransform = 'rotate(66 92 118)';
    capeTransform = 'rotate(-40 82 104)';
    opacity = 0.52;
  }

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      aria-hidden="true"
      style={{
        overflow: 'visible',
        opacity,
        transition: 'opacity 320ms ease-out',
      }}
    >
      <defs>
        <linearGradient id={`armor-${type}-${color}-${facing}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={armorLight} />
          <stop offset="55%" stopColor={armorMid} />
          <stop offset="100%" stopColor={armorDark} />
        </linearGradient>
        <linearGradient id={`blade-${type}-${color}-${facing}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor={steel} />
          <stop offset="100%" stopColor="#64707D" />
        </linearGradient>
      </defs>

      {/* Ground Contact Shadow */}
      <ellipse
        cx="112"
        cy="214"
        rx={type === 'n' ? 68 : pose === 'fallen' ? 62 : 42}
        ry="10"
        fill="rgba(0,0,0,0.52)"
      />

      <g transform={`translate(120, 0) scale(${flip}, 1) translate(-120, 0)`}>
        <g
          transform={bodyTransform}
          style={{
            transformOrigin: '108px 180px',
            transition: pose === 'strike' ? 'transform 110ms cubic-bezier(0.15, 0.95, 0.25, 1)' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* ================= KNIGHT (CAVALRY WARHORSE + LANCE) ================= */}
          {type === 'n' ? (
            <g stroke={outline} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              {/* Flowing tail */}
              <path
                d="M52 138 C28 134, 18 158, 28 182 C36 168, 44 156, 56 150 Z"
                fill={trim}
              />
              {/* Back legs */}
              <path d="M68 164 L54 196 L46 212" strokeWidth="10" stroke={armorDark} />
              <path d="M126 164 L138 194 L148 212" strokeWidth="10" stroke={armorDark} />
              {/* Warhorse body */}
              <path
                d="M52 132 C72 120, 118 120, 140 132 C152 138, 152 162, 134 166 L64 166 C48 164, 44 146, 52 132 Z"
                fill={`url(#armor-${type}-${color}-${facing})`}
              />
              {/* Royal saddle barding */}
              <path d="M66 130 L122 130 L118 168 L62 168 Z" fill={cloth} />
              <path d="M62 162 L118 162 L118 170 L62 170 Z" fill={trim} />
              {/* Front legs */}
              <path
                d={pose === 'charge' || pose === 'clash' ? 'M128 160 L156 178 L166 198' : 'M130 162 L134 194 L140 212'}
                strokeWidth="11"
                stroke={armorMid}
              />
              <path
                d={pose === 'charge' || pose === 'clash' ? 'M64 160 L38 186 L28 206' : 'M68 162 L62 194 L56 212'}
                strokeWidth="11"
                stroke={armorMid}
              />
              {/* Horse neck & armored chamfron head */}
              <path
                d="M128 134 C138 106, 146 84, 158 76 C168 74, 178 86, 188 104 C192 112, 184 122, 172 118 C164 114, 158 106, 154 118 C150 130, 146 142, 138 148 Z"
                fill={`url(#armor-${type}-${color}-${facing})`}
              />
              <path d="M138 92 C142 82, 150 76, 156 76 L152 94 Z" fill={trim} />
              <circle cx="163" cy="95" r="3" fill={trimBright} stroke="none" />

              {/* Rider cape */}
              <g transform={capeTransform} style={{ transition: 'transform 220ms ease-out' }}>
                <path d="M88 84 C62 86, 40 108, 30 136 L74 128 Z" fill={cloth} />
              </g>
              {/* Rider torso */}
              <path d="M86 84 L118 84 L114 132 L82 132 Z" fill={`url(#armor-${type}-${color}-${facing})`} />
              <path d="M86 98 L118 98" stroke={trim} strokeWidth="5" />
              {/* Greathelm */}
              <rect x="92" y="54" width="26" height="30" rx="8" fill={`url(#armor-${type}-${color}-${facing})`} />
              <path d="M100 66 L116 66" stroke={glow} strokeWidth="3.5" />
              {/* Plume */}
              <path d="M102 54 C92 38, 72 40, 62 52 C74 52, 86 52, 94 58 Z" fill={trim} />

              {/* Couched Jousting Lance */}
              <g
                transform={weaponArmTransform}
                style={{
                  transformOrigin: '112px 104px',
                  transition: pose === 'strike' ? 'transform 100ms ease-out' : 'transform 220ms ease-out',
                }}
              >
                <path d="M76 112 L226 98 L194 90 L76 104 Z" fill={`url(#blade-${type}-${color}-${facing})`} />
                <polygon points="94,94 114,94 116,120 96,122" fill={trim} />
              </g>
              {/* Rider heater shield */}
              <g transform={shieldArmTransform} style={{ transition: 'transform 220ms ease-out' }}>
                <path d="M84 94 L112 94 L112 122 L98 136 L84 122 Z" fill={cloth} stroke={trim} strokeWidth="3" />
                <path d="M98 100 L98 128 M90 112 L106 112" stroke={trimBright} strokeWidth="2.5" />
              </g>
            </g>
          ) : (
            <g stroke={outline} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              {/* Flowing cape / mantle behind humanoid units */}
              <g transform={capeTransform} style={{ transition: 'transform 220ms ease-out' }}>
                <path
                  d={
                    type === 'q' || type === 'k'
                      ? 'M90 92 C60 110, 40 156, 36 202 L86 196 L98 118 Z'
                      : type === 'b'
                      ? 'M88 94 C66 118, 56 164, 54 202 L94 202 Z'
                      : 'M90 96 C70 118, 60 144, 58 172 L94 156 Z'
                  }
                  fill={cloth}
                />
                {(type === 'q' || type === 'k') && (
                  <path d="M40 198 L86 192" stroke={trim} strokeWidth="5" />
                )}
              </g>

              {/* Back Leg */}
              <g transform={legBack} style={{ transition: 'transform 220ms ease-out' }}>
                <path d="M92 158 L84 198 L76 212" strokeWidth="13" stroke={armorDark} />
                <path d="M72 212 L94 212" strokeWidth="8" stroke={armorDark} />
              </g>
              {/* Front Leg */}
              <g transform={legFront} style={{ transition: 'transform 220ms ease-out' }}>
                <path d="M108 158 L120 196 L128 212" strokeWidth="14" stroke={armorMid} />
                <path d="M122 212 L144 212" strokeWidth="8" stroke={armorLight} />
              </g>

              {/* Torso / Armor Breastplate */}
              {type === 'r' ? (
                /* Heavy Fortress Juggernaut Torso */
                <path
                  d="M74 90 L132 90 L138 158 L70 158 Z"
                  fill={`url(#armor-${type}-${color}-${facing})`}
                />
              ) : type === 'q' ? (
                /* Sleek Imperial Duelist Armor */
                <path
                  d="M84 92 L120 92 L114 146 L126 184 L74 184 L88 146 Z"
                  fill={cloth}
                />
              ) : (
                <path
                  d="M82 92 L122 92 L118 160 L82 160 Z"
                  fill={`url(#armor-${type}-${color}-${facing})`}
                />
              )}

              {/* Armor chest emblem / sash */}
              <path d="M84 106 L122 106" stroke={trim} strokeWidth="4.5" />
              <path d="M103 108 L110 120 L103 132 L96 120 Z" fill={trimBright} stroke="none" />
              {/* Heavy Rook pauldrons */}
              {type === 'r' && (
                <>
                  <path d="M62 84 L94 84 L94 114 L68 114 Z" fill={armorMid} stroke={trim} strokeWidth="3" />
                  <path d="M112 84 L144 84 L138 114 L112 114 Z" fill={armorMid} stroke={trim} strokeWidth="3" />
                </>
              )}

              {/* Head / Helm / Crown */}
              {!loseCrown && (
                <g>
                  {type === 'p' && (
                    <>
                      {/* Soldier Kettle Helm */}
                      <circle cx="104" cy="72" r="16" fill={`url(#armor-${type}-${color}-${facing})`} />
                      <path d="M86 68 L124 68 L120 56 L90 56 Z" fill={armorDark} />
                      <path d="M100 72 L118 72" stroke={glow} strokeWidth="3" />
                      <path d="M102 54 C96 40, 82 40, 74 48" stroke={trim} strokeWidth="5" fill="none" />
                    </>
                  )}
                  {type === 'r' && (
                    <>
                      {/* Battlement Great Helm */}
                      <path
                        d="M86 84 L86 52 L95 52 L95 59 L101 59 L101 50 L111 50 L111 59 L117 59 L117 52 L126 52 L126 84 Z"
                        fill={`url(#armor-${type}-${color}-${facing})`}
                      />
                      <rect x="96" y="66" width="24" height="6" rx="2" fill={glow} stroke="none" />
                    </>
                  )}
                  {type === 'b' && (
                    <>
                      {/* Arcane Bishop Mitre Hood */}
                      <path d="M84 86 L88 54 L104 34 L122 54 L126 86 Z" fill={cloth} stroke={trim} strokeWidth="2.5" />
                      <circle cx="104" cy="30" r="5" fill={trimBright} stroke="none" />
                      <path d="M100 66 L118 66" stroke={glow} strokeWidth="3.5" />
                    </>
                  )}
                  {type === 'q' && (
                    <>
                      {/* Warrior Queen Head & Spired Diadem */}
                      <circle cx="104" cy="72" r="15" fill={isWhite ? '#EAD4BA' : '#6A5B63'} />
                      <path
                        d="M86 62 L90 42 L99 54 L105 36 L111 54 L120 42 L124 62 Z"
                        fill={trim}
                      />
                      <circle cx="105" cy="34" r="3.5" fill={trimBright} stroke="none" />
                      <path d="M90 68 C74 72, 62 90, 56 108" stroke={isWhite ? '#563F26' : '#18131A'} strokeWidth="8" fill="none" />
                    </>
                  )}
                  {type === 'k' && (
                    <>
                      {/* Sovereign King Armored Crown */}
                      <circle cx="104" cy="72" r="16" fill={`url(#armor-${type}-${color}-${facing})`} />
                      <path d="M98 72 L119 72" stroke={glow} strokeWidth="3.5" />
                      <path
                        d="M84 58 L84 36 L95 46 L104 30 L113 46 L124 36 L124 58 Z"
                        fill={trim}
                      />
                      <path d="M104 18 L104 30 M98 24 L110 24" stroke={trimBright} strokeWidth="3.8" />
                    </>
                  )}
                </g>
              )}

              {/* Defeated headless/crown-knocked silhouette */}
              {loseCrown && (
                <circle cx="104" cy="72" r="15" fill={armorDark} opacity="0.85" />
              )}

              {/* Off-hand Shield / Secondary Blade */}
              <g
                transform={shieldArmTransform}
                style={{
                  transformOrigin: '92px 118px',
                  transition: 'transform 180ms ease-out',
                }}
              >
                {type === 'p' && (
                  <g>
                    <path d="M68 106 L102 106 L102 138 L85 154 L68 138 Z" fill={cloth} stroke={trim} strokeWidth="3.5" />
                    <path d="M85 114 L85 144 M75 126 L95 126" stroke={trimBright} strokeWidth="2.5" />
                  </g>
                )}
                {type === 'q' && (
                  /* Off-hand curved saber */
                  <path
                    d="M90 120 L152 84 C146 98, 128 114, 96 128 Z"
                    fill={`url(#blade-${type}-${color}-${facing})`}
                  />
                )}
              </g>

              {/* Primary Weapon Arm */}
              <g
                transform={weaponArmTransform}
                style={{
                  transformOrigin: '110px 112px',
                  transition: pose === 'strike' ? 'transform 95ms cubic-bezier(0.15, 0.95, 0.25, 1)' : 'transform 220ms cubic-bezier(0.2, 0.9, 0.3, 1)',
                }}
              >
                {/* Armored arm */}
                <path d="M108 108 L138 118" stroke={armorMid} strokeWidth="11" />
                <circle cx="140" cy="118" r="7" fill={trim} />

                {type === 'p' && (
                  /* Broadsword */
                  <g>
                    <rect x="132" y="106" width="6" height="24" rx="2" fill={trim} />
                    <polygon
                      points="138,112 204,96 218,100 202,110 138,122"
                      fill={`url(#blade-${type}-${color}-${facing})`}
                    />
                  </g>
                )}

                {type === 'r' && (
                  /* Colossal Siege Warhammer */
                  <g>
                    <line x1="120" y1="126" x2="210" y2="70" stroke="#5A3E2B" strokeWidth="9" />
                    <rect
                      x="184"
                      y="38"
                      width="36"
                      height="52"
                      rx="6"
                      transform="rotate(32 202 64)"
                      fill={armorMid}
                      stroke={trimBright}
                      strokeWidth="3"
                    />
                  </g>
                )}

                {type === 'b' && (
                  /* Radiant Arcane Spear Staff */
                  <g>
                    <line x1="100" y1="142" x2="214" y2="72" stroke={trim} strokeWidth="7" />
                    <polygon points="212,72 200,56 234,58 214,82" fill={glow} stroke="#FFF6D6" strokeWidth="2" />
                    <circle cx="212" cy="70" r="10" fill={glow} opacity={pose === 'charge' || pose === 'clash' || pose === 'strike' ? 0.85 : 0.35} stroke="none" />
                  </g>
                )}

                {type === 'q' && (
                  /* Primary Imperial Curved Saber */
                  <g>
                    <rect x="134" y="106" width="5" height="22" rx="2" fill={trimBright} />
                    <path
                      d="M138 110 C168 104, 200 80, 224 58 C216 86, 188 114, 140 122 Z"
                      fill={`url(#blade-${type}-${color}-${facing})`}
                    />
                  </g>
                )}

                {type === 'k' && (
                  /* Colossal Royal Greatsword */
                  <g>
                    <rect x="130" y="100" width="8" height="36" rx="3" fill={trimBright} />
                    <polygon
                      points="138,108 218,74 236,78 218,96 138,128"
                      fill={`url(#blade-${type}-${color}-${facing})`}
                    />
                    <line x1="144" y1="116" x2="212" y2="86" stroke={glow} strokeWidth="2.5" />
                  </g>
                )}
              </g>
            </g>
          )}
        </g>
      </g>
    </svg>
  );
};
