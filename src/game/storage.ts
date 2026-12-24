import type { LifetimeStats, PieceType, PlayerSettings } from './types';

const SETTINGS_KEY = 'royal_clash_chess_settings_v1';
const STATS_KEY = 'royal_clash_chess_stats_v1';

export const DEFAULT_SETTINGS: PlayerSettings = {
  mode: 'ai',
  difficulty: 'squire',
  playerColor: 'w',
  whitePlayerName: 'Player 1',
  blackPlayerName: 'Player 2',
  autoFlipPvP: false,
  combatSpeed: 'cinematic',
  soundEnabled: true,
};

export const DEFAULT_STATS: LifetimeStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  totalKills: 0,
  killsByType: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
};

export function loadSettings(): PlayerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PlayerSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: PlayerSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function loadStats(): LifetimeStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<LifetimeStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      killsByType: {
        ...DEFAULT_STATS.killsByType,
        ...(parsed.killsByType || {}),
      },
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: LifetimeStats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function recordKillStat(prev: LifetimeStats, killedType: PieceType): LifetimeStats {
  const next: LifetimeStats = {
    ...prev,
    totalKills: prev.totalKills + 1,
    killsByType: {
      ...prev.killsByType,
      [killedType]: (prev.killsByType[killedType] || 0) + 1,
    },
  };
  saveStats(next);
  return next;
}
