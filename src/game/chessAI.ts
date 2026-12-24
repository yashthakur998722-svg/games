import { executeMove, getLegalMoves, isInCheck } from './chessEngine';
import type { Difficulty, GameState, Move, PieceColor, PieceType } from './types';

const AI_PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 10, 10, 8, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

function getPstBonus(type: PieceType, row: number, col: number, color: PieceColor): number {
  const r = color === 'w' ? row : 7 - row;
  switch (type) {
    case 'p': return PAWN_PST[r][col];
    case 'n': return KNIGHT_PST[r][col];
    case 'b': return BISHOP_PST[r][col];
    case 'r': return ROOK_PST[r][col];
    case 'q': return QUEEN_PST[r][col];
    case 'k': return KING_PST[r][col];
  }
}

function evaluateBoard(state: GameState, maximizingColor: PieceColor): number {
  if (state.status === 'checkmate') {
    return state.winner === maximizingColor ? 99999 : -99999;
  }
  if (
    state.status === 'stalemate' ||
    state.status === 'draw_repetition' ||
    state.status === 'draw_fifty' ||
    state.status === 'draw_insufficient'
  ) {
    return 0;
  }

  let score = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col];
      if (!piece) continue;
      const val = AI_PIECE_VALUES[piece.type] + getPstBonus(piece.type, row, col, piece.color);
      score += piece.color === maximizingColor ? val : -val;
    }
  }

  // Gentle bonus for keeping opponent in check
  if (isInCheck(state.board, state.turn)) {
    score += state.turn === maximizingColor ? -25 : 25;
  }

  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA =
      (a.captured ? AI_PIECE_VALUES[a.captured.type] * 10 - AI_PIECE_VALUES[a.piece.type] : 0) +
      (a.promotion ? 850 : 0) +
      (a.isCastle ? 120 : 0);
    const scoreB =
      (b.captured ? AI_PIECE_VALUES[b.captured.type] * 10 - AI_PIECE_VALUES[b.piece.type] : 0) +
      (b.promotion ? 850 : 0) +
      (b.isCastle ? 120 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean,
  aiColor: PieceColor
): number {
  if (
    depth === 0 ||
    state.status === 'checkmate' ||
    state.status === 'stalemate' ||
    state.status === 'draw_repetition' ||
    state.status === 'draw_fifty' ||
    state.status === 'draw_insufficient'
  ) {
    return evaluateBoard(state, aiColor);
  }

  const moves = orderMoves(getLegalMoves(state));
  if (moves.length === 0) {
    return evaluateBoard(state, aiColor);
  }

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const next = executeMove(state, move);
      const ev = minimax(next, depth - 1, alpha, beta, false, aiColor);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const next = executeMove(state, move);
      const ev = minimax(next, depth - 1, alpha, beta, true, aiColor);
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function chooseAIMove(state: GameState, difficulty: Difficulty): Move | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const aiColor = state.turn;
  const ordered = orderMoves(legal);

  if (difficulty === 'squire') {
    // Picks a playful mix of reasonable captures and slightly noisy depth-1 moves
    const scored = ordered.map((move) => {
      const next = executeMove(state, move);
      const noise = (Math.random() - 0.5) * 210;
      // Reward dramatic captures slightly so players enjoy frequent battles on Squire!
      const battleBias = move.captured ? 55 : 0;
      return {
        move,
        score: evaluateBoard(next, aiColor) + noise + battleBias,
      };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].move;
  }

  const depth = difficulty === 'knight' ? 2 : 3;
  let bestScore = -Infinity;
  let bestMoves: Move[] = [];

  for (const move of ordered) {
    const next = executeMove(state, move);
    const raw = minimax(next, depth - 1, -Infinity, Infinity, false, aiColor);
    const jitter = difficulty === 'knight' ? (Math.random() - 0.5) * 24 : (Math.random() - 0.5) * 4;
    const score = raw + jitter;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (Math.abs(score - bestScore) < 2) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? ordered[0];
}
