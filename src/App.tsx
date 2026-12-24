import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Lightbulb,
  Play,
  RotateCcw,
  Swords,
  Undo2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BattleArenaOverlay } from './components/BattleArenaOverlay';
import { ChessBoard } from './components/ChessBoard';
import { ChessPieceSVG } from './components/ChessPieceSVG';
import { DuelLabModal } from './components/DuelLabModal';
import { GameOverModal } from './components/GameOverModal';
import { PromotionModal } from './components/PromotionModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { chooseAIMove } from './game/chessAI';
import {
  createInitialGameState,
  executeMove,
  findKing,
  getLegalMovesForSquare,
  getMaterialScore,
  isGameOver,
  oppositeColor,
  squareToLabel,
} from './game/chessEngine';
import { soundEngine } from './game/soundEngine';
import {
  loadSettings,
  loadStats,
  recordKillStat,
  saveSettings,
  saveStats,
} from './game/storage';
import type {
  BattleEvent,
  CombatSpeed,
  Difficulty,
  GameMode,
  GameState,
  LifetimeStats,
  Move,
  Piece,
  PieceColor,
  PieceType,
  PlayerSettings,
  ScreenState,
  SquareCoord,
} from './game/types';
import { KILL_VERBS, PIECE_LABELS } from './game/types';

const TABLE_SURFACE_BG = '/src/assets/images/chess_table_surface_1798131008613.jpg';
const CREST_EMBLEM = '/src/assets/images/chess_crest_emblem_1798131011231.jpg';

function sameCoord(a: SquareCoord, b: SquareCoord): boolean {
  return a.row === b.row && a.col === b.col;
}

export default function App() {
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());
  const [stats, setStats] = useState<LifetimeStats>(() => loadStats());
  const [screen, setScreen] = useState<ScreenState>('title');

  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [stateStack, setStateStack] = useState<GameState[]>([]);
  const [flipped, setFlipped] = useState(false);

  const [selectedSquare, setSelectedSquare] = useState<SquareCoord | null>(null);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: SquareCoord;
    to: SquareCoord;
    color: PieceColor;
  } | null>(null);

  const [activeBattle, setActiveBattle] = useState<BattleEvent | null>(null);
  const [lastBattle, setLastBattle] = useState<BattleEvent | null>(null);
  const [impactSquare, setImpactSquare] = useState<{
    coord: SquareCoord;
    key: number;
    color: PieceColor;
  } | null>(null);

  const [aiThinking, setAiThinking] = useState(false);
  const [showDuelLab, setShowDuelLab] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);

  const historyEndRef = useRef<HTMLDivElement | null>(null);
  const pendingGameOverRef = useRef(false);
  const statsRecordedRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  // Sync audio & settings persistence
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    saveSettings(settings);
  }, [settings]);

  // Auto-scroll move history
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [gameState.history.length]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare) return [];
    return getLegalMovesForSquare(gameState, selectedSquare);
  }, [gameState, selectedSquare]);

  const material = useMemo(() => getMaterialScore(gameState), [gameState]);

  const isAITurn =
    screen === 'playing' &&
    settings.mode === 'ai' &&
    gameState.turn !== settings.playerColor &&
    !isGameOver(gameState);

  const boardLocked =
    Boolean(activeBattle) ||
    Boolean(pendingPromotion) ||
    isAITurn ||
    aiThinking ||
    isGameOver(gameState);

  const getPlayerName = useCallback(
    (color: PieceColor): string => {
      if (settings.mode === 'ai') {
        if (color === settings.playerColor) return 'You';
        const diffLabel =
          settings.difficulty === 'squire'
            ? 'Squire'
            : settings.difficulty === 'knight'
            ? 'Knight'
            : 'Grandmaster';
        return `AI (${diffLabel})`;
      }
      return color === 'w'
        ? settings.whitePlayerName.trim() || 'Player 1'
        : settings.blackPlayerName.trim() || 'Player 2';
    },
    [settings.mode, settings.playerColor, settings.difficulty, settings.whitePlayerName, settings.blackPlayerName]
  );

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiThinking(false);
  }, []);

  const recordOutcomeStats = useCallback(
    (finalState: GameState) => {
      if (statsRecordedRef.current) return;
      statsRecordedRef.current = true;
      setStats((prev) => {
        const next = { ...prev };
        if (finalState.status === 'checkmate' && finalState.winner) {
          if (settings.mode === 'ai') {
            if (finalState.winner === settings.playerColor) next.wins += 1;
            else next.losses += 1;
          } else {
            next.wins += 1;
          }
        } else {
          next.draws += 1;
        }
        saveStats(next);
        return next;
      });
    },
    [settings.mode, settings.playerColor]
  );

  const commitMove = useCallback(
    (move: Move) => {
      const prevState = gameState;
      const nextState = executeMove(prevState, move);
      const executed = nextState.history[nextState.history.length - 1];

      setStateStack((stack) => [...stack, prevState]);
      setGameState(nextState);
      setSelectedSquare(null);
      setHintMove(null);

      // Update kills stat if captured
      if (move.captured) {
        setStats((prev) => recordKillStat(prev, move.captured!.type));
      }

      // Trigger on-board slash impact
      if (move.captured) {
        setImpactSquare({
          coord: move.to,
          key: Date.now(),
          color: move.piece.color,
        });
        window.setTimeout(() => {
          setImpactSquare((cur) => (cur && sameCoord(cur.coord, move.to) ? null : cur));
        }, 560);
      }

      // Determine whether a cinematic battle cutaway should play
      const isCapture = Boolean(move.captured);
      const isCheckmate = nextState.status === 'checkmate';

      if (isCapture || isCheckmate) {
        let defender: Piece;
        let sqLabel = squareToLabel(move.to);

        if (move.captured) {
          defender = move.captured;
        } else {
          // Non-capture checkmate: stage the checking unit slaying the enemy King!
          const kingPos = findKing(nextState.board, nextState.turn);
          defender = (kingPos && nextState.board[kingPos.row][kingPos.col]) || {
            id: `king-${nextState.turn}`,
            color: nextState.turn,
            type: 'k',
          };
          if (kingPos) sqLabel = squareToLabel(kingPos);
        }

        const event: BattleEvent = {
          id: `battle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          attacker: move.promotion
            ? { ...move.piece, type: move.promotion }
            : move.piece,
          defender,
          attackerOwner: settings.mode === 'local' ? getPlayerName(move.piece.color) : undefined,
          defenderOwner: settings.mode === 'local' ? getPlayerName(defender.color) : undefined,
          squareLabel: sqLabel,
          isCheckmate,
          isEnPassant: move.isEnPassant,
          san: executed.san,
        };

        setLastBattle(event);

        if (settings.combatSpeed !== 'instant' || isCheckmate) {
          pendingGameOverRef.current = isGameOver(nextState);
          setActiveBattle(event);
          if (isGameOver(nextState)) {
            recordOutcomeStats(nextState);
          }
          return;
        }

        // Instant capture mode: crisp sound impact only
        soundEngine.playFatalStrike(event.attacker.type, isCheckmate);
      } else if (nextState.status === 'check') {
        soundEngine.playCheck();
      } else {
        soundEngine.playMove();
      }

      if (isGameOver(nextState)) {
        recordOutcomeStats(nextState);
        if (nextState.status === 'checkmate') {
          soundEngine.playVictoryFanfare();
        }
        window.setTimeout(() => setShowGameOver(true), 450);
      } else if (settings.mode === 'local' && settings.autoFlipPvP) {
        setFlipped(nextState.turn === 'b');
      }
    },
    [gameState, settings.combatSpeed, settings.mode, settings.autoFlipPvP, getPlayerName, recordOutcomeStats]
  );

  // Handle Battle Overlay Completion
  const handleBattleComplete = useCallback(() => {
    const finishedBattle = activeBattle;
    setActiveBattle(null);

    if (finishedBattle?.isPreview) return;

    if (pendingGameOverRef.current) {
      pendingGameOverRef.current = false;
      if (finishedBattle?.isCheckmate) {
        soundEngine.playVictoryFanfare();
      }
      setShowGameOver(true);
    } else {
      if (gameState.status === 'check') {
        soundEngine.playCheck();
      }
      if (settings.mode === 'local' && settings.autoFlipPvP && !isGameOver(gameState)) {
        setFlipped(gameState.turn === 'b');
      }
    }
  }, [activeBattle, gameState, settings.mode, settings.autoFlipPvP]);

  // AI Move Scheduling
  useEffect(() => {
    if (!isAITurn || activeBattle || pendingPromotion || showDuelLab || showGameOver) {
      return;
    }

    setAiThinking(true);
    const delay = gameState.history.length === 0 ? 450 : 620;
    aiTimerRef.current = window.setTimeout(() => {
      const aiMove = chooseAIMove(gameState, settings.difficulty);
      setAiThinking(false);
      if (aiMove) {
        commitMove(aiMove);
      }
    }, delay);

    return () => {
      clearAiTimer();
    };
  }, [
    isAITurn,
    activeBattle,
    pendingPromotion,
    showDuelLab,
    showGameOver,
    gameState,
    settings.difficulty,
    commitMove,
    clearAiTimer,
  ]);

  const startNewGame = useCallback(
    (override?: Partial<PlayerSettings>) => {
      clearAiTimer();
      const nextSettings = override ? { ...settings, ...override } : settings;
      if (override) setSettings(nextSettings);

      const initial = createInitialGameState();
      setGameState(initial);
      setStateStack([]);
      setSelectedSquare(null);
      setHintMove(null);
      setPendingPromotion(null);
      setActiveBattle(null);
      setLastBattle(null);
      setShowGameOver(false);
      setImpactSquare(null);
      pendingGameOverRef.current = false;
      statsRecordedRef.current = false;
      setFlipped(nextSettings.mode === 'ai' && nextSettings.playerColor === 'b');
      setScreen('playing');
    },
    [clearAiTimer, settings]
  );

  const handleSquareClick = useCallback(
    (coord: SquareCoord) => {
      if (boardLocked) return;

      const clickedPiece = gameState.board[coord.row][coord.col];

      // Clicking a destination for already selected piece
      if (selectedSquare) {
        const matchingMoves = legalMovesForSelected.filter((m) => sameCoord(m.to, coord));
        if (matchingMoves.length > 0) {
          const isPromo = matchingMoves.some((m) => Boolean(m.promotion));
          if (isPromo) {
            setPendingPromotion({
              from: selectedSquare,
              to: coord,
              color: gameState.turn,
            });
            return;
          }
          commitMove(matchingMoves[0]);
          return;
        }
      }

      // Clicking own piece selects (or toggles) it
      if (clickedPiece && clickedPiece.color === gameState.turn) {
        if (selectedSquare && sameCoord(selectedSquare, coord)) {
          setSelectedSquare(null);
        } else {
          setSelectedSquare(coord);
        }
        return;
      }

      setSelectedSquare(null);
    },
    [boardLocked, gameState, selectedSquare, legalMovesForSelected, commitMove]
  );

  const handleDirectMove = useCallback(
    (move: Move) => {
      if (boardLocked) return;
      if (move.promotion) {
        setPendingPromotion({
          from: move.from,
          to: move.to,
          color: move.piece.color,
        });
        return;
      }
      commitMove(move);
    },
    [boardLocked, commitMove]
  );

  const handlePromotionSelect = useCallback(
    (type: PieceType) => {
      if (!pendingPromotion) return;
      const legal = getLegalMovesForSquare(gameState, pendingPromotion.from);
      const chosen = legal.find(
        (m) => sameCoord(m.to, pendingPromotion.to) && m.promotion === type
      );
      setPendingPromotion(null);
      if (chosen) commitMove(chosen);
    },
    [pendingPromotion, gameState, commitMove]
  );

  const handleUndo = useCallback(() => {
    if (stateStack.length === 0 || activeBattle) return;
    clearAiTimer();
    setShowGameOver(false);
    setHintMove(null);
    setSelectedSquare(null);
    pendingGameOverRef.current = false;
    statsRecordedRef.current = false;

    const stepsBack = settings.mode === 'ai' && stateStack.length >= 2 && gameState.turn === settings.playerColor ? 2 : 1;
    const targetIndex = Math.max(0, stateStack.length - stepsBack);
    const restored = stateStack[targetIndex];
    setGameState(restored);
    setStateStack((stack) => stack.slice(0, targetIndex));
    if (settings.mode === 'local' && settings.autoFlipPvP) {
      setFlipped(restored.turn === 'b');
    }
  }, [stateStack, activeBattle, clearAiTimer, settings.mode, settings.playerColor, settings.autoFlipPvP, gameState.turn]);

  const handleHint = useCallback(() => {
    if (boardLocked) return;
    const suggestion = chooseAIMove(gameState, 'knight');
    if (suggestion) {
      setHintMove(suggestion);
      setSelectedSquare(suggestion.from);
    }
  }, [boardLocked, gameState]);

  const handleReplayLastBattle = useCallback(() => {
    if (!lastBattle || activeBattle) return;
    setActiveBattle({
      ...lastBattle,
      id: `replay-${Date.now()}`,
      isPreview: true,
    });
  }, [lastBattle, activeBattle]);

  const toggleSound = () => {
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  // Group history into move pairs (1. e4 e5)
  const movePairs = useMemo(() => {
    const pairs: { num: number; white?: string; black?: string; wCapture?: boolean; bCapture?: boolean }[] = [];
    for (let i = 0; i < gameState.history.length; i += 2) {
      const w = gameState.history[i];
      const b = gameState.history[i + 1];
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: w?.san,
        black: b?.san,
        wCapture: Boolean(w?.captured),
        bCapture: Boolean(b?.captured),
      });
    }
    return pairs;
  }, [gameState.history]);

  // Determine top/bottom player strips depending on flip state
  const topColor: PieceColor = flipped ? 'w' : 'b';
  const bottomColor: PieceColor = oppositeColor(topColor);

  const renderCapturedRow = (color: PieceColor) => {
    // Pieces captured BY `color`
    const captured = color === 'w' ? gameState.capturedByWhite : gameState.capturedByBlack;
    const advantage = color === 'w' ? material.diff : -material.diff;
    const roleLabel = getPlayerName(color);
    const isActiveTurn = gameState.turn === color && !isGameOver(gameState);

    return (
      <div className="flex items-center justify-between gap-4 py-2 px-1">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-3 h-3 rounded-sm border shrink-0 ${
              color === 'w'
                ? 'bg-[#f3ecdd] border-[#b89352]'
                : 'bg-[#241f23] border-[#c83b4b]'
            }`}
          />
          <span className={`text-sm font-semibold truncate ${isActiveTurn ? 'text-[#f7eedf]' : 'text-[#b7a68e]'}`}>
            {roleLabel}
          </span>
          {advantage > 0 && (
            <span className="font-mono text-xs text-[#d4af6a] tabular-nums">
              +{advantage}
            </span>
          )}
          {isActiveTurn && (
            <span className="text-xs text-[#d4af6a] whitespace-nowrap">
              {aiThinking ? '· Thinking…' : gameState.status === 'check' ? '· In check' : '· To move'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 min-h-[26px] shrink-0 overflow-x-auto max-w-[50%]">
          {captured.length === 0 ? (
            <span className="text-xs text-[#8f7e69]">No kills yet</span>
          ) : (
            captured.map((p, idx) => (
              <ChessPieceSVG
                key={`${p.id}-${idx}`}
                type={p.type}
                color={p.color}
                className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 -ml-1 first:ml-0 opacity-90"
              />
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#120e0c] text-[#f2eae0]">
      {/* Generated Dark Walnut Table Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src={TABLE_SURFACE_BG}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0a08]/80 via-[#120e0c]/60 to-[#0b0806]/90" />
      </div>

      {/* Responsive Top Navigation Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 sm:gap-8 px-3.5 sm:px-8 h-14 sm:h-16 border-b border-[#b89352]/20 bg-[#120e0c]/80 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => {
            clearAiTimer();
            setScreen('title');
          }}
          className="text-base sm:text-xl font-bold tracking-wide text-[#f7eedf] hover:text-[#e6c57a] transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Royal Clash
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#c8b9a1]">
          <button
            type="button"
            onClick={() => setShowDuelLab(true)}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Arena Duel
          </button>
          {screen === 'playing' && (
            <>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Flip Board
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={stateStack.length === 0 || Boolean(activeBattle)}
                className="hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Undo Move
              </button>
            </>
          )}
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {settings.soundEnabled ? 'Sound On' : 'Muted'}
          </button>
          <PWAInstallButton variant="compact" />
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowDuelLab(true)}
            aria-label="Open Arena Duel Preview"
            className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#e7dcc9] hover:bg-white/10 transition-colors cursor-pointer touch-manipulation"
          >
            <Swords className="w-4 h-4 text-[#d4af6a]" />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#e7dcc9] hover:bg-white/10 transition-colors cursor-pointer touch-manipulation"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#9c8b76]" />}
          </button>
          <button
            type="button"
            onClick={() => startNewGame()}
            className="min-h-[38px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-lg bg-[#c89a45] text-[#17110d] text-xs font-semibold hover:bg-[#dfb460] transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
          >
            {screen === 'playing' ? 'New Game' : 'Start Game'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-2.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {screen === 'title' ? (
          /* ================= TITLE / SETUP SCREEN ================= */
          <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center px-1.5 sm:px-0">
            {/* Left Crest Visual */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-36 h-36 sm:w-56 sm:h-56 lg:w-80 lg:h-80 rounded-2xl overflow-hidden border border-[#b89352]/40 shadow-[0_28px_70px_rgba(0,0,0,0.7)] bg-[#0f0d0d]">
                <img
                  src={CREST_EMBLEM}
                  alt="Royal Clash Chess crest with golden crown and crossed swords"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120e0c]/70 via-transparent to-transparent pointer-events-none" />
              </div>
              <p className="mt-3 sm:mt-4 text-xs text-[#b7a68e] font-mono tabular-nums text-center">
                {stats.wins} Wins · {stats.totalKills} Total Kills · {stats.draws} Draws
              </p>
            </div>

            {/* Right Controls */}
            <div className="lg:col-span-7 flex flex-col">
              <h1
                className="text-3xl sm:text-5xl font-bold tracking-tight text-[#f7eedf] leading-[1.08] text-center lg:text-left"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                Royal Clash Chess
              </h1>
              <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#c8b9a1] max-w-xl leading-relaxed text-center lg:text-left mx-auto lg:mx-0">
                Classic chess where every capture erupts into a weapon duel and kill scene—featuring swords, lances, siege hammers, arcane bolts, and a checkmate king-slaying finale.
              </p>

              {/* Setup Options */}
              <div className="mt-6 sm:mt-8 space-y-4 sm:space-y-5 border-t border-white/10 pt-5 sm:pt-6">
                {/* Mode & Side / Player Names */}
                <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <div className="text-xs font-medium text-[#d4af6a] mb-2">Game Mode</div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                      {(['ai', 'local'] as GameMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, mode: m }))}
                          className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            settings.mode === m
                              ? 'bg-[#c89a45] text-[#17110d]'
                              : 'text-[#c8b9a1] hover:text-white'
                          }`}
                        >
                          {m === 'ai' ? 'Play vs AI' : 'Player vs Player'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {settings.mode === 'ai' ? (
                    <div>
                      <div className="text-xs font-medium text-[#d4af6a] mb-2">Your Army</div>
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                        {(['w', 'b'] as PieceColor[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, playerColor: c }))}
                            className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              settings.playerColor === c
                                ? 'bg-[#e6dac3] text-[#1a130e]'
                                : 'text-[#c8b9a1] hover:text-white'
                            }`}
                          >
                            {c === 'w' ? 'White (First)' : 'Black (Second)'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-xs font-medium text-[#d4af6a] mb-2">Board Turn Flip</div>
                      <button
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, autoFlipPvP: !s.autoFlipPvP }))}
                        className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                          settings.autoFlipPvP
                            ? 'bg-[#c89a45]/20 border-[#d4af6a] text-[#f7eedf]'
                            : 'bg-[#1c1512] border-white/10 text-[#c8b9a1] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Auto-Flip Each Turn
                        </span>
                        <span>{settings.autoFlipPvP ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Player Names for PvP */}
                {settings.mode === 'local' && (
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="p1-name" className="block text-xs font-medium text-[#d4af6a] mb-2">
                        Player 1 (White)
                      </label>
                      <input
                        id="p1-name"
                        type="text"
                        maxLength={24}
                        value={settings.whitePlayerName}
                        onChange={(e) => setSettings((s) => ({ ...s, whitePlayerName: e.target.value }))}
                        placeholder="Player 1"
                        className="w-full px-3 py-2 rounded-lg bg-[#1c1512] border border-white/15 text-sm text-[#f7eedf] placeholder:text-[#8f7e69] focus:border-[#d4af6a] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="p2-name" className="block text-xs font-medium text-[#d4af6a] mb-2">
                        Player 2 (Black)
                      </label>
                      <input
                        id="p2-name"
                        type="text"
                        maxLength={24}
                        value={settings.blackPlayerName}
                        onChange={(e) => setSettings((s) => ({ ...s, blackPlayerName: e.target.value }))}
                        placeholder="Player 2"
                        className="w-full px-3 py-2 rounded-lg bg-[#1c1512] border border-white/15 text-sm text-[#f7eedf] placeholder:text-[#8f7e69] focus:border-[#d4af6a] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Difficulty & Combat Speed */}
                <div className="grid sm:grid-cols-2 gap-5">
                  {settings.mode === 'ai' && (
                    <div>
                      <div className="text-xs font-medium text-[#d4af6a] mb-2">Difficulty</div>
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                        {(['squire', 'knight', 'grandmaster'] as Difficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, difficulty: d }))}
                            className={`flex-1 py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              settings.difficulty === d
                                ? 'bg-white/15 text-white'
                                : 'text-[#c8b9a1] hover:text-white'
                            }`}
                          >
                            {d === 'squire' ? 'Squire' : d === 'knight' ? 'Knight' : 'Master'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className={settings.mode === 'local' ? 'sm:col-span-2' : ''}>
                    <div className="text-xs font-medium text-[#d4af6a] mb-2">Battle Effects</div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                      {(['cinematic', 'fast', 'instant'] as CombatSpeed[]).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSettings((s) => ({ ...s, combatSpeed: spd }))}
                          className={`flex-1 min-h-[40px] sm:min-h-0 py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
                            settings.combatSpeed === spd
                              ? 'bg-white/15 text-white'
                              : 'text-[#c8b9a1] hover:text-white'
                          }`}
                        >
                          <span className="sm:hidden">{spd === 'cinematic' ? 'Full' : spd === 'fast' ? 'Fast' : 'Slash'}</span>
                          <span className="hidden sm:inline">{spd === 'cinematic' ? 'Full Duel' : spd === 'fast' ? 'Fast' : 'Quick Slash'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-[#c89a45] text-[#17110d] font-semibold text-sm hover:bg-[#dfb460] transition-colors whitespace-nowrap cursor-pointer shadow-lg touch-manipulation"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Game
                </button>
                <button
                  type="button"
                  onClick={() => setShowDuelLab(true)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#b89352]/40 text-[#f3e6cf] font-medium text-sm hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <Swords className="w-4 h-4 text-[#d4af6a]" />
                  Preview Arena Duels
                </button>
                <PWAInstallButton variant="title" />
              </div>
            </div>
          </div>
        ) : (
          /* ================= ACTIVE GAME VIEW ================= */
          <div className="w-full max-w-[1220px] grid lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-9 items-start">
            {/* Board Column (Single Focal Anchor) */}
            <div className="lg:col-span-8 flex flex-col">
              <div className="max-w-[min(680px,calc(100dvh-195px))] w-full mx-auto">
                {renderCapturedRow(topColor)}
              </div>

              <ChessBoard
                gameState={gameState}
                flipped={flipped}
                selectedSquare={selectedSquare}
                legalMovesForSelected={legalMovesForSelected}
                hintMove={hintMove}
                disabled={boardLocked}
                impactSquare={impactSquare}
                onSquareClick={handleSquareClick}
                onDirectMove={handleDirectMove}
              />

              <div className="max-w-[min(680px,calc(100dvh-195px))] w-full mx-auto">
                {renderCapturedRow(bottomColor)}
              </div>
            </div>

            {/* Clean Hairline-Divided Command Rail */}
            <aside className="lg:col-span-4 w-full flex flex-col border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-7 space-y-5 sm:space-y-6 px-1 sm:px-0">
              {/* Status Headline */}
              <div className="order-2 lg:order-1">
                <div
                  className="text-lg sm:text-xl font-bold text-[#f7eedf]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {gameState.status === 'checkmate'
                    ? `Checkmate · ${settings.mode === 'local' ? getPlayerName(gameState.winner ?? 'w') : gameState.winner === 'w' ? 'White' : 'Black'} Wins`
                    : isGameOver(gameState)
                    ? 'Game Drawn'
                    : gameState.status === 'check'
                    ? `${settings.mode === 'local' ? getPlayerName(gameState.turn) : gameState.turn === 'w' ? 'White' : 'Black'} in Check`
                    : `${settings.mode === 'local' ? getPlayerName(gameState.turn) : gameState.turn === 'w' ? 'White' : 'Black'} to Move`}
                </div>
                <div className="mt-1 text-xs text-[#b7a68e] font-mono tabular-nums">
                  {settings.mode === 'local' ? 'Player vs Player' : 'Play vs AI'} · Move {gameState.fullMoveNumber} · {gameState.capturedByWhite.length + gameState.capturedByBlack.length} Slain
                </div>
              </div>

              {/* Last Battle Summary with Replay Button */}
              <div className="order-3 lg:order-2 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-[#d4af6a]">Latest Kill</span>
                  {lastBattle && (
                    <button
                      type="button"
                      onClick={handleReplayLastBattle}
                      className="text-xs font-medium text-[#e7dcc9] hover:text-[#f3d28b] underline underline-offset-4 transition-colors cursor-pointer touch-manipulation"
                    >
                      Replay Fight
                    </button>
                  )}
                </div>
                {lastBattle ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center shrink-0">
                      <ChessPieceSVG type={lastBattle.attacker.type} color={lastBattle.attacker.color} className="w-8 h-8" />
                      <Swords className="w-3.5 h-3.5 text-[#d4af6a] mx-0.5" />
                      <ChessPieceSVG type={lastBattle.defender.type} color={lastBattle.defender.color} className="w-8 h-8 opacity-65" />
                    </div>
                    <div className="text-sm text-[#e7dcc9] leading-snug">
                      {PIECE_LABELS[lastBattle.attacker.type]} {KILL_VERBS[lastBattle.attacker.type]}{' '}
                      {PIECE_LABELS[lastBattle.defender.type]} on{' '}
                      <span className="font-mono text-xs text-[#f3d28b] uppercase">{lastBattle.squareLabel}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#9c8b76]">
                    Capture any piece to trigger a cinematic duel and kill animation.
                  </p>
                )}
              </div>

              {/* Mode Switcher (AI / Player vs Player) */}
              <div className="order-4 lg:order-3 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c8b9a1]">
                    <Users className="w-3.5 h-3.5 text-[#d4af6a]" />
                    Mode
                  </span>
                  {settings.mode === 'local' && (
                    <button
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, autoFlipPvP: !s.autoFlipPvP }))}
                      className="text-xs font-medium text-[#d4af6a] hover:text-white transition-colors cursor-pointer touch-manipulation"
                    >
                      Auto-Flip: {settings.autoFlipPvP ? 'On' : 'Off'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                  {(['ai', 'local'] as GameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        clearAiTimer();
                        setSettings((s) => ({ ...s, mode: m }));
                        if (m === 'local' && settings.autoFlipPvP) {
                          setFlipped(gameState.turn === 'b');
                        }
                      }}
                      className={`flex-1 min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
                        settings.mode === m
                          ? 'bg-[#c89a45] text-[#17110d]'
                          : 'text-[#c8b9a1] hover:text-white'
                      }`}
                    >
                      {m === 'ai' ? 'Vs AI' : 'Player vs Player'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Battle Animation Speed Selector */}
              <div className="order-5 lg:order-4 border-t border-white/10 pt-4">
                <div className="text-xs font-medium text-[#c8b9a1] mb-2">Combat Animation</div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1512] border border-white/10">
                  {(['cinematic', 'fast', 'instant'] as CombatSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, combatSpeed: spd }))}
                      className={`flex-1 min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer touch-manipulation ${
                        settings.combatSpeed === spd
                          ? 'bg-[#c89a45] text-[#17110d]'
                          : 'text-[#c8b9a1] hover:text-white'
                      }`}
                    >
                      <span className="sm:hidden">{spd === 'cinematic' ? 'Full' : spd === 'fast' ? 'Fast' : 'Slash'}</span>
                      <span className="hidden sm:inline">{spd === 'cinematic' ? 'Full Duel' : spd === 'fast' ? 'Fast' : 'Quick Slash'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Actions — first under the board on mobile for easy thumb reach */}
              <div className="order-1 lg:order-5 grid grid-cols-4 lg:grid-cols-2 gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={stateStack.length === 0 || Boolean(activeBattle)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg bg-[#1e1713] border border-white/10 text-xs font-medium text-[#e7dcc9] hover:bg-[#2a201b] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <Undo2 className="w-3.5 h-3.5 shrink-0" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={boardLocked}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg bg-[#1e1713] border border-white/10 text-xs font-medium text-[#e7dcc9] hover:bg-[#2a201b] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#d4af6a] shrink-0" />
                  Hint
                </button>
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg bg-[#1e1713] border border-white/10 text-xs font-medium text-[#e7dcc9] hover:bg-[#2a201b] transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  Flip
                </button>
                <button
                  type="button"
                  onClick={() => setShowDuelLab(true)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-2 sm:px-3 rounded-lg bg-[#1e1713] border border-[#b89352]/35 text-xs font-medium text-[#f3d28b] hover:bg-[#2a201b] transition-colors whitespace-nowrap cursor-pointer touch-manipulation"
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  Arena
                </button>
              </div>

              {/* Move History Table */}
              <div className="order-6 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#c8b9a1]">Move History</span>
                  {isGameOver(gameState) && (
                    <button
                      type="button"
                      onClick={() => startNewGame()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#d4af6a] hover:text-white transition-colors cursor-pointer touch-manipulation"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Play Again
                    </button>
                  )}
                </div>
                <div className="max-h-44 sm:max-h-52 overflow-y-auto scroll-quiet pr-1">
                  {movePairs.length === 0 ? (
                    <p className="text-xs text-[#8f7e69] py-2">No moves played yet.</p>
                  ) : (
                    <table className="w-full text-xs font-mono tabular-nums">
                      <tbody>
                        {movePairs.map((pair) => (
                          <tr key={pair.num} className="border-b border-white/5 last:border-0">
                            <td className="py-1.5 pr-3 text-[#8f7e69] w-8">{pair.num}.</td>
                            <td className={`py-1.5 ${pair.wCapture ? 'text-[#f3d28b] font-semibold' : 'text-[#efe5d5]'}`}>
                              {pair.white || ''}
                            </td>
                            <td className={`py-1.5 ${pair.bCapture ? 'text-[#eb6d7b] font-semibold' : 'text-[#c8b9a1]'}`}>
                              {pair.black || ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <div ref={historyEndRef} />
                </div>
              </div>

              {/* Lifetime Record */}
              <div className="order-7 border-t border-white/10 pt-3 flex items-center justify-between text-xs text-[#9c8b76]">
                <span className="font-mono tabular-nums">
                  {stats.wins}W · {stats.losses}L · {stats.draws}D · {stats.totalKills} Kills
                </span>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Modals & Combat Arena Overlay */}
      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          onSelect={handlePromotionSelect}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {showDuelLab && (
        <DuelLabModal
          onLaunchDuel={(battle) => setActiveBattle(battle)}
          onClose={() => setShowDuelLab(false)}
        />
      )}

      {activeBattle && (
        <BattleArenaOverlay
          key={activeBattle.id}
          battle={activeBattle}
          speed={settings.combatSpeed}
          onComplete={handleBattleComplete}
        />
      )}

      {showGameOver && (
        <GameOverModal
          gameState={gameState}
          mode={settings.mode}
          playerColor={settings.playerColor}
          whitePlayerName={settings.whitePlayerName}
          blackPlayerName={settings.blackPlayerName}
          onPlayAgain={() => startNewGame()}
          onReviewBoard={() => setShowGameOver(false)}
        />
      )}
    </div>
  );
}
