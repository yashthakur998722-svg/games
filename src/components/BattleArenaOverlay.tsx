import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/soundEngine';
import type { BattleEvent, CombatSpeed, PieceType } from '../game/types';
import { KILL_VERBS, PIECE_LABELS, PIECE_WEAPONS } from '../game/types';
import { BattleWarriorSVG, type WarriorPose } from './BattleWarriorSVG';

const ARENA_BACKDROP = '/src/assets/images/chess_arena_backdrop_1798131009752.jpg';

interface BattleArenaOverlayProps {
  battle: BattleEvent;
  speed: CombatSpeed;
  onComplete: () => void;
}

type BattlePhase = 'approach' | 'clash' | 'strike' | 'kill' | 'exit';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  shape: 'spark' | 'shard' | 'dust' | 'ember';
  rot: number;
  vrot: number;
}

interface SlashEffect {
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
}

export const BattleArenaOverlay: React.FC<BattleArenaOverlayProps> = ({
  battle,
  speed,
  onComplete,
}) => {
  const [phase, setPhase] = useState<BattlePhase>('approach');
  const [flashOpacity, setFlashOpacity] = useState(0);
  const [shakeClass, setShakeClass] = useState('');
  const [showCrownTumble, setShowCrownTumble] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const slashesRef = useRef<SlashEffect[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const boltsRef = useRef<LightningBolt[]>([]);
  const rafRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const isAttackerWhite = battle.attacker.color === 'w';
  const attackerColorHex = isAttackerWhite ? '#F7CF74' : '#EE5768';
  const defenderColorHex = battle.defender.color === 'w' ? '#F3ECDC' : '#C7384B';

  const triggerSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  // Helper burst emitters
  const spawnSparks = (cx: number, cy: number, count: number, colorA: string, colorB: string, speedMul = 1) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (180 + Math.random() * 440) * speedMul;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 90,
        size: 2.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
        color: i % 2 === 0 ? colorA : colorB,
        gravity: 680,
        shape: 'spark',
        rot: angle,
        vrot: 0,
      });
    }
  };

  const spawnArmorShards = (cx: number, cy: number, count: number, primary: string, trim: string) => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 1.1;
      const spd = 160 + Math.random() * 460;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * spd + 120,
        vy: Math.sin(angle) * spd - 180,
        size: 6 + Math.random() * 11,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.65,
        color: i % 3 === 0 ? trim : primary,
        gravity: 920,
        shape: 'shard',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }
  };

  const spawnCrimsonEmbers = (cx: number, cy: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.9 + Math.random() * Math.PI * 1.3;
      const spd = 110 + Math.random() * 380;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + (Math.random() - 0.5) * 36,
        vx: Math.cos(angle) * spd + 60,
        vy: Math.sin(angle) * spd - 140,
        size: 3.5 + Math.random() * 7.5,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.75,
        color: i % 2 === 0 ? '#DC2626' : '#FF8A5B',
        gravity: 340,
        shape: 'ember',
        rot: 0,
        vrot: 0,
      });
    }
  };

  const spawnDust = (cx: number, cy: number, count: number) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 80,
        y: cy + Math.random() * 14,
        vx: -80 - Math.random() * 200,
        vy: -30 - Math.random() * 90,
        size: 10 + Math.random() * 18,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        color: 'rgba(196, 174, 142, 0.42)',
        gravity: -20,
        shape: 'dust',
        rot: 0,
        vrot: 0,
      });
    }
  };

  const spawnLightning = (x1: number, y1: number, x2: number, y2: number, color: string) => {
    const segments = 12;
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 28,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 44,
      });
    }
    pts.push({ x: x2, y: y2 });
    boltsRef.current.push({ points: pts, color, life: 0, maxLife: 0.34 });
  };

  const spawnWeaponStrikeFX = (attackerType: PieceType, w: number, h: number) => {
    const tx = w * 0.62;
    const ty = h * 0.58;
    const ax = w * 0.34;
    const ay = h * 0.54;

    if (attackerType === 'p') {
      slashesRef.current.push({
        x: tx - 30,
        y: ty - 10,
        radius: Math.min(w, h) * 0.3,
        startAngle: -1.1,
        endAngle: 0.75,
        color: attackerColorHex,
        width: 24,
        life: 0,
        maxLife: 0.34,
      });
      spawnSparks(tx, ty, 34, '#FFF8D6', attackerColorHex, 1.15);
    } else if (attackerType === 'n') {
      // Cavalry lance piercing ring + dust storm
      ringsRef.current.push({
        x: tx,
        y: ty,
        radius: 18,
        maxRadius: 170,
        color: '#FFF4C8',
        life: 0,
        maxLife: 0.42,
      });
      spawnDust(w * 0.42, h * 0.77, 26);
      spawnSparks(tx, ty, 48, '#FFFFFF', attackerColorHex, 1.4);
    } else if (attackerType === 'r') {
      // Seismic warhammer ground slam
      ringsRef.current.push({
        x: tx,
        y: h * 0.79,
        radius: 24,
        maxRadius: 270,
        color: '#F59E0B',
        life: 0,
        maxLife: 0.52,
      });
      ringsRef.current.push({
        x: tx,
        y: h * 0.79,
        radius: 14,
        maxRadius: 190,
        color: '#FFF3C4',
        life: 0,
        maxLife: 0.38,
      });
      spawnDust(tx, h * 0.78, 30);
      spawnArmorShards(tx, h * 0.76, 18, '#7A6C5C', '#B89352');
    } else if (attackerType === 'b') {
      // Twin crackling lightning spear bolts
      spawnLightning(ax + 40, ay - 20, tx, ty, '#FFF7CC');
      spawnLightning(ax + 40, ay - 10, tx, ty + 18, attackerColorHex);
      spawnLightning(tx, ty - 140, tx, ty + 30, '#F59E0B');
      ringsRef.current.push({
        x: tx,
        y: ty,
        radius: 16,
        maxRadius: 160,
        color: attackerColorHex,
        life: 0,
        maxLife: 0.44,
      });
      spawnSparks(tx, ty, 52, '#FFFFFF', '#FDE68A', 1.35);
    } else if (attackerType === 'q') {
      // Double crescent saber flurry
      slashesRef.current.push({
        x: tx - 28,
        y: ty,
        radius: Math.min(w, h) * 0.35,
        startAngle: -1.4,
        endAngle: 0.85,
        color: '#FFFFFF',
        width: 28,
        life: 0,
        maxLife: 0.38,
      });
      slashesRef.current.push({
        x: tx - 14,
        y: ty + 10,
        radius: Math.min(w, h) * 0.32,
        startAngle: 0.9,
        endAngle: -1.2,
        color: attackerColorHex,
        width: 20,
        life: 0,
        maxLife: 0.42,
      });
      spawnSparks(tx, ty, 60, '#FFFFFF', attackerColorHex, 1.5);
    } else {
      // Sovereign King greatsword royal cleave
      slashesRef.current.push({
        x: tx - 34,
        y: ty - 16,
        radius: Math.min(w, h) * 0.4,
        startAngle: -1.5,
        endAngle: 0.95,
        color: attackerColorHex,
        width: 34,
        life: 0,
        maxLife: 0.48,
      });
      ringsRef.current.push({
        x: tx,
        y: ty,
        radius: 20,
        maxRadius: 210,
        color: '#FDE68A',
        life: 0,
        maxLife: 0.5,
      });
      spawnSparks(tx, ty, 68, '#FFFFFF', '#F59E0B', 1.55);
    }

    spawnCrimsonEmbers(tx, ty, battle.isCheckmate ? 44 : 26);
    spawnArmorShards(
      tx,
      ty,
      battle.isCheckmate ? 32 : 20,
      battle.defender.color === 'w' ? '#ECE3CE' : '#322A31',
      defenderColorHex
    );
  };

  // Run Canvas VFX loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      // Update & draw Shockwave Rings
      ringsRef.current = ringsRef.current.filter((r) => {
        r.life += dt;
        const t = r.life / r.maxLife;
        if (t >= 1) return false;
        const curRadius = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 3));
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.5, 10 * (1 - t));
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, curRadius, curRadius * (r.y > h * 0.7 ? 0.34 : 0.85), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Update & draw Razor Slash Arcs
      slashesRef.current = slashesRef.current.filter((s) => {
        s.life += dt;
        const t = s.life / s.maxLife;
        if (t >= 1) return false;
        ctx.save();
        ctx.globalAlpha = Math.sin((1 - t) * Math.PI * 0.5);
        ctx.strokeStyle = s.color;
        ctx.lineCap = 'round';
        ctx.lineWidth = s.width * (1 - t * 0.72);
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        const ccw = s.endAngle < s.startAngle;
        const curEnd = s.startAngle + (s.endAngle - s.startAngle) * Math.min(1, t * 2.2);
        ctx.arc(s.x, s.y, s.radius, s.startAngle, curEnd, ccw);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Update & draw Lightning Bolts
      boltsRef.current = boltsRef.current.filter((b) => {
        b.life += dt;
        const t = b.life / b.maxLife;
        if (t >= 1) return false;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4.5 * (1 - t * 0.5);
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        b.points.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Update & draw Particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.life += dt;
        const t = p.life / p.maxLife;
        if (t >= 1) return false;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        ctx.save();
        ctx.globalAlpha = 1 - t;
        if (p.shape === 'spark') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
          ctx.stroke();
        } else if (p.shape === 'shard') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-p.size * 0.6, -p.size * 0.4);
          ctx.lineTo(p.size * 0.7, -p.size * 0.15);
          ctx.lineTo(p.size * 0.25, p.size * 0.6);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'dust') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.7 + t * 0.9), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return true;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Choreographed Battle Timeline
  useEffect(() => {
    const scale = battle.isCheckmate ? 1.25 : speed === 'fast' ? 0.56 : 1;
    const tClash = Math.round(360 * scale);
    const tStrike = Math.round(780 * scale);
    const tKill = Math.round(1040 * scale);
    const tExit = Math.round((battle.isCheckmate ? 2550 : 1850) * scale);
    const tDone = Math.round((battle.isCheckmate ? 2860 : 2100) * scale);

    soundEngine.playBattleStart(battle.attacker.type);

    const getDims = () => {
      const rect = canvasRef.current?.getBoundingClientRect();
      return { w: rect?.width || 760, h: rect?.height || 420 };
    };

    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setPhase('clash');
        soundEngine.playParryClash();
        setShakeClass('animate-arena-shake-light');
        const { w, h } = getDims();
        spawnSparks(w * 0.52, h * 0.56, 26, '#FFFFFF', '#FDE68A', 0.9);
        if (battle.attacker.type === 'n') spawnDust(w * 0.34, h * 0.77, 16);
      }, tClash)
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('strike');
        soundEngine.playFatalStrike(battle.attacker.type, battle.isCheckmate);
        setFlashOpacity(battle.isCheckmate ? 0.85 : 0.65);
        setShakeClass('animate-arena-shake-heavy');
        const { w, h } = getDims();
        spawnWeaponStrikeFX(battle.attacker.type, w, h);
        window.setTimeout(() => setFlashOpacity(0), 170);
      }, tStrike)
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('kill');
        if (battle.defender.type === 'k' || battle.defender.type === 'q' || battle.isCheckmate) {
          setShowCrownTumble(true);
        }
      }, tKill)
    );

    timers.push(
      window.setTimeout(() => {
        setPhase('exit');
      }, tExit)
    );

    timers.push(
      window.setTimeout(() => {
        triggerSkip();
      }, tDone)
    );

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerSkip();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('keydown', handleKey);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.id]);

  // Compute Fighter Poses & Stage Positions
  let attackerPose: WarriorPose = 'charge';
  let defenderPose: WarriorPose = 'idle';
  let attackerLeft = '18%';
  let defenderLeft = '62%';

  if (phase === 'approach') {
    attackerPose = 'charge';
    defenderPose = 'idle';
    attackerLeft = '18%';
    defenderLeft = '60%';
  } else if (phase === 'clash') {
    attackerPose = 'clash';
    defenderPose = 'parry';
    attackerLeft = '34%';
    defenderLeft = '56%';
  } else if (phase === 'strike') {
    attackerPose = 'strike';
    defenderPose = 'stagger';
    attackerLeft = '41%';
    defenderLeft = '60%';
  } else {
    attackerPose = 'victory';
    defenderPose = 'fallen';
    attackerLeft = '38%';
    defenderLeft = '63%';
  }

  const attackerLabel = battle.attackerOwner
    ? `${battle.attackerOwner}'s ${PIECE_LABELS[battle.attacker.type]}`
    : `${battle.attacker.color === 'w' ? 'White' : 'Black'} ${PIECE_LABELS[battle.attacker.type]}`;
  const defenderLabel = battle.defenderOwner
    ? `${battle.defenderOwner}'s ${PIECE_LABELS[battle.defender.type]}`
    : `${battle.defender.color === 'w' ? 'White' : 'Black'} ${PIECE_LABELS[battle.defender.type]}`;
  const killVerb = KILL_VERBS[battle.attacker.type];

  return (
    <div
      role="dialog"
      aria-label="Piece Capture Battle"
      onClick={triggerSkip}
      className={`fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-black/78 backdrop-blur-sm transition-opacity duration-250 cursor-pointer touch-manipulation ${
        phase === 'exit' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`relative w-full max-w-4xl aspect-[4/3] sm:aspect-[16/9] max-h-[84dvh] overflow-hidden rounded-xl border border-[#b89352]/45 bg-[#110d0b] shadow-2xl ${shakeClass}`}
      >
        {/* Generated Stone Arena Backdrop */}
        <img
          src={ARENA_BACKDROP}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-transform duration-700 ease-out"
          style={{
            transform: phase === 'strike' ? 'scale(1.09)' : phase === 'clash' ? 'scale(1.05)' : 'scale(1.01)',
          }}
        />
        {/* Cinematic atmosphere & legibility scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0907]/92 via-black/22 to-[#0d0907]/78 pointer-events-none" />
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at 38% 58%, ${attackerColorHex}2e 0%, transparent 52%), radial-gradient(circle at 66% 58%, rgba(165, 28, 44, 0.24) 0%, transparent 52%)`,
          }}
        />

        {/* Top Clash Header */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between gap-2 px-3.5 sm:px-7 py-3 sm:py-4 z-20 pointer-events-none">
          <div className="text-[11px] sm:text-sm text-[#e7dcc9] font-medium tracking-wide truncate">
            <span className="font-semibold text-white">{attackerLabel}</span>
            <span className="hidden sm:inline mx-2 text-[#b89352]">·</span>
            <span className="hidden sm:inline text-[#c8b9a1]">{PIECE_WEAPONS[battle.attacker.type]}</span>
          </div>
          <div className="text-[11px] sm:text-xs text-[#c8b9a1] font-mono tabular-nums whitespace-nowrap shrink-0">
            {battle.squareLabel.toUpperCase()} · Tap to skip
          </div>
        </div>

        {/* Fighters Stage */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          {/* Attacker */}
          <div
            className="absolute bottom-[18%] sm:bottom-[10%] w-[36%] sm:w-[30%] max-w-[235px] aspect-square transition-all duration-300 ease-out"
            style={{
              left: attackerLeft,
              transform: 'translateX(-50%)',
              filter: `drop-shadow(0 0 18px ${attackerColorHex}44)`,
            }}
          >
            <BattleWarriorSVG
              type={battle.attacker.type}
              color={battle.attacker.color}
              facing="right"
              pose={attackerPose}
              className="w-full h-full"
            />
          </div>

          {/* Defender */}
          <div
            className="absolute bottom-[18%] sm:bottom-[10%] w-[36%] sm:w-[30%] max-w-[235px] aspect-square transition-all duration-300 ease-out"
            style={{
              left: defenderLeft,
              transform: 'translateX(-50%)',
              filter: phase === 'strike' ? 'brightness(2.2) contrast(1.15)' : undefined,
            }}
          >
            <BattleWarriorSVG
              type={battle.defender.type}
              color={battle.defender.color}
              facing="left"
              pose={defenderPose}
              loseCrown={showCrownTumble}
              className="w-full h-full"
            />

            {/* Tumbling Crown / Diadem on King/Queen Kill */}
            {showCrownTumble && (
              <svg
                viewBox="0 0 64 48"
                className="absolute top-[12%] left-[38%] w-9 h-7 sm:w-12 sm:h-9 animate-crown-tumble drop-shadow-[0_4px_12px_rgba(247,207,116,0.75)]"
              >
                <path
                  d="M8 38 L6 12 L22 24 L32 6 L42 24 L58 12 L56 38 Z"
                  fill={battle.defender.color === 'w' ? '#F3D28B' : '#E55061'}
                  stroke="#2B1F11"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <rect x="8" y="34" width="48" height="6" rx="2" fill="#B88B36" />
              </svg>
            )}
          </div>
        </div>

        {/* 60fps Canvas VFX Layer (Slashes, Sparks, Lightning, Shockwaves, Shards, Crimson Embers) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-20 pointer-events-none"
        />

        {/* Hitstop Impact Flash */}
        <div
          className="absolute inset-0 z-30 pointer-events-none transition-opacity duration-150"
          style={{
            opacity: flashOpacity,
            background: battle.isCheckmate
              ? 'radial-gradient(circle at 58% 55%, #FFFFFF 0%, #F7CF74 42%, rgba(220,38,38,0.65) 100%)'
              : 'radial-gradient(circle at 58% 55%, #FFFFFF 0%, rgba(247,207,116,0.5) 48%, transparent 100%)',
          }}
        />

        {/* Bottom Kill Announcement Banner */}
        <div className="absolute bottom-0 inset-x-0 z-30 px-4 sm:px-6 py-3.5 sm:py-6 flex items-end justify-between gap-3 pointer-events-none">
          {(phase === 'strike' || phase === 'kill' || phase === 'exit') ? (
            <div className="animate-banner-emerge min-w-0">
              <div
                className="text-lg sm:text-4xl font-bold tracking-tight text-white leading-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {battle.isCheckmate ? 'Checkmate — King Fallen' : `${PIECE_LABELS[battle.attacker.type]} Slays ${PIECE_LABELS[battle.defender.type]}`}
              </div>
              <div className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-[#e7dcc9] drop-shadow truncate">
                {attackerLabel} {killVerb} {defenderLabel} on {battle.squareLabel.toUpperCase()}
              </div>
            </div>
          ) : (
            <div className="text-base sm:text-2xl font-semibold text-[#f3e6cf]/90 tracking-wide truncate" style={{ fontFamily: 'var(--font-display)' }}>
              {attackerLabel} challenges {defenderLabel}
            </div>
          )}

          <span className="hidden sm:inline font-mono text-xs text-[#d4af6a] tabular-nums shrink-0">
            {battle.san}
          </span>
        </div>
      </div>
    </div>
  );
};
