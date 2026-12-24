import type {
  CastlingRights,
  ExecutedMove,
  GameState,
  GameStatus,
  Move,
  Piece,
  PieceColor,
  PieceType,
  SquareCoord,
} from './types';
import { PIECE_VALUES } from './types';

const FILES = 'abcdefgh';
const RANKS = '87654321';

export function oppositeColor(color: PieceColor): PieceColor {
  return color === 'w' ? 'b' : 'w';
}

export function squareToLabel(coord: SquareCoord): string {
  return `${FILES[coord.col]}${RANKS[coord.row]}`;
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map((r) => r.map((p) => (p ? { ...p } : null)));
}

export function createInitialBoard(): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );
  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  for (let col = 0; col < 8; col++) {
    board[0][col] = { id: `b-${backRank[col]}-${col}`, color: 'b', type: backRank[col] };
    board[1][col] = { id: `b-p-${col}`, color: 'b', type: 'p' };
    board[6][col] = { id: `w-p-${col}`, color: 'w', type: 'p' };
    board[7][col] = { id: `w-${backRank[col]}-${col}`, color: 'w', type: backRank[col] };
  }

  return board;
}

export function computePositionKey(
  board: (Piece | null)[][],
  turn: PieceColor,
  castling: CastlingRights,
  enPassantTarget: SquareCoord | null
): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let s = '';
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          s += empty;
          empty = 0;
        }
        s += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) s += empty;
    rows.push(s);
  }
  const castleStr =
    `${castling.wK ? 'K' : ''}${castling.wQ ? 'Q' : ''}${castling.bK ? 'k' : ''}${castling.bQ ? 'q' : ''}` || '-';
  const epStr = enPassantTarget ? squareToLabel(enPassantTarget) : '-';
  return `${rows.join('/')} ${turn} ${castleStr} ${epStr}`;
}

export function createInitialGameState(): GameState {
  const board = createInitialBoard();
  const castling: CastlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  const key = computePositionKey(board, 'w', castling, null);
  return {
    board,
    turn: 'w',
    castling,
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    history: [],
    positionCounts: { [key]: 1 },
    capturedByWhite: [],
    capturedByBlack: [],
    status: 'playing',
    winner: null,
  };
}

export function findKing(board: (Piece | null)[][], color: PieceColor): SquareCoord | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = board[row][col];
      if (p && p.color === color && p.type === 'k') {
        return { row, col };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (Piece | null)[][],
  target: SquareCoord,
  byColor: PieceColor
): boolean {
  const { row, col } = target;

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = row + pawnDir;
    const pc = col + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = row + dr;
      const kc = col + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Straight sliders (rook / queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal sliders (bishop / queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck(board: (Piece | null)[][], color: PieceColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king, oppositeColor(color));
}

function applyMoveToBoard(board: (Piece | null)[][], move: Move): (Piece | null)[][] {
  const next = cloneBoard(board);
  const moving = next[move.from.row][move.from.col];
  if (!moving) return next;

  next[move.from.row][move.from.col] = null;

  if (move.isEnPassant) {
    next[move.from.row][move.to.col] = null;
  }

  if (move.isCastle === 'kingside') {
    const r = move.from.row;
    next[r][5] = next[r][7];
    next[r][7] = null;
  } else if (move.isCastle === 'queenside') {
    const r = move.from.row;
    next[r][3] = next[r][0];
    next[r][0] = null;
  }

  if (move.promotion) {
    next[move.to.row][move.to.col] = {
      id: `${moving.id}-promo-${move.promotion}`,
      color: moving.color,
      type: move.promotion,
    };
  } else {
    next[move.to.row][move.to.col] = moving;
  }

  return next;
}

function generatePseudoLegalMoves(
  board: (Piece | null)[][],
  color: PieceColor,
  castling: CastlingRights,
  enPassantTarget: SquareCoord | null
): Move[] {
  const moves: Move[] = [];
  const enemy = oppositeColor(color);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece || piece.color !== color) continue;
      const from: SquareCoord = { row, col };

      if (piece.type === 'p') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;

        const oneStep = row + dir;
        if (inBounds(oneStep, col) && !board[oneStep][col]) {
          if (oneStep === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
              moves.push({ from, to: { row: oneStep, col }, piece, promotion: promo });
            }
          } else {
            moves.push({ from, to: { row: oneStep, col }, piece });
            const twoStep = row + dir * 2;
            if (row === startRow && !board[twoStep][col]) {
              moves.push({ from, to: { row: twoStep, col }, piece });
            }
          }
        }

        // Captures + En Passant
        for (const dc of [-1, 1]) {
          const tc = col + dc;
          const tr = row + dir;
          if (!inBounds(tr, tc)) continue;
          const target = board[tr][tc];
          if (target && target.color === enemy) {
            if (tr === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
                moves.push({ from, to: { row: tr, col: tc }, piece, captured: target, promotion: promo });
              }
            } else {
              moves.push({ from, to: { row: tr, col: tc }, piece, captured: target });
            }
          } else if (enPassantTarget && enPassantTarget.row === tr && enPassantTarget.col === tc) {
            const epPawn = board[row][tc];
            if (epPawn && epPawn.color === enemy && epPawn.type === 'p') {
              moves.push({
                from,
                to: { row: tr, col: tc },
                piece,
                captured: epPawn,
                isEnPassant: true,
              });
            }
          }
        }
      } else if (piece.type === 'n') {
        const offsets = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of offsets) {
          const tr = row + dr;
          const tc = col + dc;
          if (!inBounds(tr, tc)) continue;
          const target = board[tr][tc];
          if (!target || target.color === enemy) {
            moves.push({ from, to: { row: tr, col: tc }, piece, captured: target || undefined });
          }
        }
      } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
        const dirs: [number, number][] = [];
        if (piece.type === 'b' || piece.type === 'q') {
          dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (piece.type === 'r' || piece.type === 'q') {
          dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, dc] of dirs) {
          let tr = row + dr;
          let tc = col + dc;
          while (inBounds(tr, tc)) {
            const target = board[tr][tc];
            if (!target) {
              moves.push({ from, to: { row: tr, col: tc }, piece });
            } else {
              if (target.color === enemy) {
                moves.push({ from, to: { row: tr, col: tc }, piece, captured: target });
              }
              break;
            }
            tr += dr;
            tc += dc;
          }
        }
      } else if (piece.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const tr = row + dr;
            const tc = col + dc;
            if (!inBounds(tr, tc)) continue;
            const target = board[tr][tc];
            if (!target || target.color === enemy) {
              moves.push({ from, to: { row: tr, col: tc }, piece, captured: target || undefined });
            }
          }
        }

        // Castling
        const homeRow = color === 'w' ? 7 : 0;
        if (row === homeRow && col === 4 && !isSquareAttacked(board, { row: homeRow, col: 4 }, enemy)) {
          const canK = color === 'w' ? castling.wK : castling.bK;
          const canQ = color === 'w' ? castling.wQ : castling.bQ;

          if (
            canK &&
            board[homeRow][7]?.type === 'r' &&
            board[homeRow][7]?.color === color &&
            !board[homeRow][5] &&
            !board[homeRow][6] &&
            !isSquareAttacked(board, { row: homeRow, col: 5 }, enemy) &&
            !isSquareAttacked(board, { row: homeRow, col: 6 }, enemy)
          ) {
            moves.push({ from, to: { row: homeRow, col: 6 }, piece, isCastle: 'kingside' });
          }

          if (
            canQ &&
            board[homeRow][0]?.type === 'r' &&
            board[homeRow][0]?.color === color &&
            !board[homeRow][1] &&
            !board[homeRow][2] &&
            !board[homeRow][3] &&
            !isSquareAttacked(board, { row: homeRow, col: 3 }, enemy) &&
            !isSquareAttacked(board, { row: homeRow, col: 2 }, enemy)
          ) {
            moves.push({ from, to: { row: homeRow, col: 2 }, piece, isCastle: 'queenside' });
          }
        }
      }
    }
  }

  return moves;
}

export function getLegalMoves(
  state: Pick<GameState, 'board' | 'turn' | 'castling' | 'enPassantTarget'>,
  colorOverride?: PieceColor
): Move[] {
  const color = colorOverride ?? state.turn;
  const pseudo = generatePseudoLegalMoves(state.board, color, state.castling, state.enPassantTarget);
  return pseudo.filter((move) => {
    const nextBoard = applyMoveToBoard(state.board, move);
    return !isInCheck(nextBoard, color);
  });
}

export function getLegalMovesForSquare(state: GameState, coord: SquareCoord): Move[] {
  const piece = state.board[coord.row][coord.col];
  if (!piece || piece.color !== state.turn) return [];
  return getLegalMoves(state).filter(
    (m) => m.from.row === coord.row && m.from.col === coord.col
  );
}

export function isInsufficientMaterial(board: (Piece | null)[][]): boolean {
  const pieces: { type: PieceType; color: PieceColor; row: number; col: number }[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = board[row][col];
      if (p && p.type !== 'k') {
        pieces.push({ type: p.type, color: p.color, row, col });
      }
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  if (
    pieces.length === 2 &&
    pieces[0].type === 'b' &&
    pieces[1].type === 'b' &&
    pieces[0].color !== pieces[1].color
  ) {
    const sq0 = (pieces[0].row + pieces[0].col) % 2;
    const sq1 = (pieces[1].row + pieces[1].col) % 2;
    return sq0 === sq1;
  }
  return false;
}

function buildSAN(
  move: Move,
  allLegalMoves: Move[],
  isCheck: boolean,
  isCheckmate: boolean
): string {
  if (move.isCastle === 'kingside') {
    return isCheckmate ? 'O-O#' : isCheck ? 'O-O+' : 'O-O';
  }
  if (move.isCastle === 'queenside') {
    return isCheckmate ? 'O-O-O#' : isCheck ? 'O-O-O+' : 'O-O-O';
  }

  let san = '';
  const isCapture = Boolean(move.captured);
  if (move.piece.type === 'p') {
    if (isCapture) {
      san += `${FILES[move.from.col]}x`;
    }
  } else {
    san += move.piece.type.toUpperCase();
    // Disambiguation
    const rivals = allLegalMoves.filter(
      (m) =>
        m.piece.type === move.piece.type &&
        m.piece.color === move.piece.color &&
        m.to.row === move.to.row &&
        m.to.col === move.to.col &&
        (m.from.row !== move.from.row || m.from.col !== move.from.col)
    );
    if (rivals.length > 0) {
      const sameFile = rivals.some((m) => m.from.col === move.from.col);
      const sameRank = rivals.some((m) => m.from.row === move.from.row);
      if (!sameFile) {
        san += FILES[move.from.col];
      } else if (!sameRank) {
        san += RANKS[move.from.row];
      } else {
        san += squareToLabel(move.from);
      }
    }
    if (isCapture) san += 'x';
  }

  san += squareToLabel(move.to);
  if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
  if (isCheckmate) san += '#';
  else if (isCheck) san += '+';
  return san;
}

export function executeMove(state: GameState, move: Move): GameState {
  const allLegal = getLegalMoves(state);
  const nextBoard = applyMoveToBoard(state.board, move);
  const nextTurn = oppositeColor(state.turn);

  // Update castling rights
  const castling: CastlingRights = { ...state.castling };
  if (move.piece.type === 'k') {
    if (move.piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (move.piece.type === 'r') {
    if (move.from.row === 7 && move.from.col === 0) castling.wQ = false;
    if (move.from.row === 7 && move.from.col === 7) castling.wK = false;
    if (move.from.row === 0 && move.from.col === 0) castling.bQ = false;
    if (move.from.row === 0 && move.from.col === 7) castling.bK = false;
  }
  if (move.captured?.type === 'r') {
    if (move.to.row === 7 && move.to.col === 0) castling.wQ = false;
    if (move.to.row === 7 && move.to.col === 7) castling.wK = false;
    if (move.to.row === 0 && move.to.col === 0) castling.bQ = false;
    if (move.to.row === 0 && move.to.col === 7) castling.bK = false;
  }

  // En passant target
  let enPassantTarget: SquareCoord | null = null;
  if (move.piece.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    enPassantTarget = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const halfMoveClock =
    move.piece.type === 'p' || move.captured ? 0 : state.halfMoveClock + 1;
  const fullMoveNumber =
    state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;

  const nextLegal = getLegalMoves({
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassantTarget,
  });

  const enemyInCheck = isInCheck(nextBoard, nextTurn);
  const isCheckmate = enemyInCheck && nextLegal.length === 0;
  const isStalemate = !enemyInCheck && nextLegal.length === 0;

  const fenKey = computePositionKey(nextBoard, nextTurn, castling, enPassantTarget);
  const positionCounts = { ...state.positionCounts };
  positionCounts[fenKey] = (positionCounts[fenKey] || 0) + 1;

  let status: GameStatus = 'playing';
  let winner: PieceColor | null = null;

  if (isCheckmate) {
    status = 'checkmate';
    winner = state.turn;
  } else if (isStalemate) {
    status = 'stalemate';
  } else if (positionCounts[fenKey] >= 3) {
    status = 'draw_repetition';
  } else if (halfMoveClock >= 100) {
    status = 'draw_fifty';
  } else if (isInsufficientMaterial(nextBoard)) {
    status = 'draw_insufficient';
  } else if (enemyInCheck) {
    status = 'check';
  }

  const san = buildSAN(move, allLegal, enemyInCheck, isCheckmate);
  const executed: ExecutedMove = {
    ...move,
    san,
    isCheck: enemyInCheck,
    isCheckmate,
    isStalemate,
    fenKey,
    capturedAt: move.isEnPassant ? { row: move.from.row, col: move.to.col } : move.to,
  };

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (move.captured) {
    if (state.turn === 'w') capturedByWhite.push(move.captured);
    else capturedByBlack.push(move.captured);
  }

  return {
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassantTarget,
    halfMoveClock,
    fullMoveNumber,
    history: [...state.history, executed],
    positionCounts,
    capturedByWhite,
    capturedByBlack,
    status,
    winner,
  };
}

export function getMaterialScore(state: GameState): { white: number; black: number; diff: number } {
  let white = 0;
  let black = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = state.board[row][col];
      if (!p) continue;
      if (p.color === 'w') white += PIECE_VALUES[p.type];
      else black += PIECE_VALUES[p.type];
    }
  }
  return { white, black, diff: white - black };
}

export function isGameOver(state: GameState): boolean {
  return (
    state.status === 'checkmate' ||
    state.status === 'stalemate' ||
    state.status === 'draw_repetition' ||
    state.status === 'draw_fifty' ||
    state.status === 'draw_insufficient'
  );
}
