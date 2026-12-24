export type PieceColor = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  id: string;
  color: PieceColor;
  type: PieceType;
}

export interface SquareCoord {
  row: number; // 0 = rank 8 (top), 7 = rank 1 (bottom)
  col: number; // 0 = file a (left), 7 = file h (right)
}

export interface Move {
  from: SquareCoord;
  to: SquareCoord;
  piece: Piece;
  captured?: Piece;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'kingside' | 'queenside';
}

export interface ExecutedMove extends Move {
  san: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  fenKey: string;
  capturedAt?: SquareCoord;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'draw_repetition'
  | 'draw_fifty'
  | 'draw_insufficient';

export interface GameState {
  board: (Piece | null)[][];
  turn: PieceColor;
  castling: CastlingRights;
  enPassantTarget: SquareCoord | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  history: ExecutedMove[];
  positionCounts: Record<string, number>;
  capturedByWhite: Piece[];
  capturedByBlack: Piece[];
  status: GameStatus;
  winner: PieceColor | null;
}

export type GameMode = 'ai' | 'local';
export type Difficulty = 'squire' | 'knight' | 'grandmaster';
export type CombatSpeed = 'cinematic' | 'fast' | 'instant';
export type ScreenState = 'title' | 'playing';

export interface BattleEvent {
  id: string;
  attacker: Piece;
  defender: Piece;
  attackerOwner?: string;
  defenderOwner?: string;
  squareLabel: string;
  isCheckmate: boolean;
  isEnPassant?: boolean;
  san: string;
  isPreview?: boolean;
}

export interface PlayerSettings {
  mode: GameMode;
  difficulty: Difficulty;
  playerColor: PieceColor;
  whitePlayerName: string;
  blackPlayerName: string;
  autoFlipPvP: boolean;
  combatSpeed: CombatSpeed;
  soundEnabled: boolean;
}

export interface LifetimeStats {
  wins: number;
  losses: number;
  draws: number;
  totalKills: number;
  killsByType: Record<PieceType, number>;
}

export const PIECE_LABELS: Record<PieceType, string> = {
  p: 'Soldier',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export const PIECE_CHESS_NAMES: Record<PieceType, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_WEAPONS: Record<PieceType, string> = {
  p: 'Broadblade Slash',
  n: 'Cavalry Lance Charge',
  b: 'Arcane Spear Bolt',
  r: 'Warhammer Ground Slam',
  q: 'Twin Saber Flurry',
  k: 'Royal Greatsword Cleave',
};

export const KILL_VERBS: Record<PieceType, string> = {
  p: 'struck down',
  n: 'trampled',
  b: 'blasted',
  r: 'crushed',
  q: 'executed',
  k: 'vanquished',
};
