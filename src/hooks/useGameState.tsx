import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { GamePhase, Room, Player, RoomSettings } from '../types/game';
import { gameModes } from '../data/gameModes';
import { gameService } from '../services/gameService';

const MOCK_WORDS = ['cat', 'sunflower', 'bicycle', 'mountain', 'pizza', 'guitar', 'rocket', 'umbrella'];

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function pickWord(): string {
  return MOCK_WORDS[Math.floor(Math.random() * MOCK_WORDS.length)];
}

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

interface PlayerScore {
  playerId: string;
  score: number;
  guessedCorrect: boolean;
}

interface RoundResultData {
  word: string;
  drawerId: string;
  playerScores: PlayerScore[];
}

interface GameState {
  phase: GamePhase;
  room: Room | null;
  player: Player | null;
  nickname: string;
  currentWord: string | null;
  wordLength: number | null;
  revealedPositions: number[];
  currentRound: number;
  roundEndsAt: number | null;
  roundResult: RoundResultData | null;
  connectionStatus: ConnectionStatus;
}

interface GameActions {
  setNickname: (name: string) => void;
  createRoom: (modeId: string, name: string) => void;
  joinRoom: (code: string, name: string) => void;
  startGame: () => void;
  endRound: () => void;
  nextRound: () => void;
  leaveRoom: () => void;
  updateSettings: (settings: Partial<RoomSettings>) => void;
  revealHint: () => void;
}

const GameContext = createContext<(GameState & GameActions) | null>(null);

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const SESSION_ID = (() => {
  const stored = sessionStorage.getItem('turnly_sessionId');
  if (stored) return stored;
  const id = generateUUID();
  sessionStorage.setItem('turnly_sessionId', id);
  return id;
})();

const SERVER_URL = import.meta.env.VITE_API_URL ?? 'https://turnly-be.azurewebsites.net';

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>({
    phase: 'hub',
    room: null,
    player: null,
    nickname: '',
    currentWord: null,
    wordLength: null,
    revealedPositions: [],
    currentRound: 1,
    roundEndsAt: null,
    roundResult: null,
    connectionStatus: 'disconnected',
  });

  const isConnected = state.connectionStatus === 'connected';

  useEffect(() => {
    let cancelled = false;

    const connect = async () => {
      setState((s) => ({ ...s, connectionStatus: 'connecting' }));
      try {
        await gameService.connect(SERVER_URL, SESSION_ID);
        if (!cancelled) setState((s) => ({ ...s, connectionStatus: 'connected' }));
      } catch {
        if (!cancelled) setState((s) => ({ ...s, connectionStatus: 'disconnected' }));
      }
    };

    connect();

    return () => {
      cancelled = true;
      gameService.disconnect();
    };
  }, []);

  useEffect(() => {
    const unsubGameStarted = gameService.on('GameStarted', (data: any) => {
      setState((s) => {
        const newPlayers = s.room?.players.map((p) => ({
          ...p,
          isDrawer: p.sessionId === data.drawerId,
        })) ?? [];
        const updatedPlayer = newPlayers.find((p) => p.sessionId === s.player?.sessionId) ?? s.player;
        return {
          ...s,
          phase: 'drawing',
          room: s.room ? { ...s.room, players: newPlayers } : s.room,
          player: updatedPlayer,
          currentWord: data.word ?? null,
          wordLength: data.wordLength ?? null,
          revealedPositions: [],
          currentRound: data.round ?? 1,
          roundEndsAt: data.roundEndsAt ?? null,
          roundResult: null,
        };
      });
    });

    const unsubRoundEnded = gameService.on('RoundEnded', (data: RoundResultData) => {
      setState((s) => ({
        ...s,
        phase: 'round-result',
        roundResult: data,
        roundEndsAt: null,
      }));
    });

    const unsubNewRound = gameService.on('NewRound', (data: any) => {
      setState((s) => {
        const newPlayers = s.room?.players.map((p) => ({
          ...p,
          isDrawer: p.sessionId === data.drawerId,
        })) ?? [];
        const updatedPlayer = newPlayers.find((p) => p.sessionId === s.player?.sessionId) ?? s.player;
        return {
          ...s,
          phase: 'drawing',
          room: s.room ? { ...s.room, players: newPlayers } : s.room,
          player: updatedPlayer,
          currentWord: data.word ?? null,
          wordLength: data.wordLength ?? null,
          revealedPositions: [],
          currentRound: data.round ?? s.currentRound + 1,
          roundEndsAt: data.roundEndsAt ?? null,
          roundResult: null,
        };
      });
    });

    const unsubGameEnded = gameService.on('GameEnded', () => {
      setState((s) => ({
        ...s,
        phase: 'game-over',
        currentWord: null,
        wordLength: null,
        revealedPositions: [],
        roundEndsAt: null,
      }));
    });

    const unsubPlayerJoined = gameService.on('PlayerJoined', (player: Player) => {
      setState((s) => {
        if (!s.room) return s;
        const exists = s.room.players.some((p) => p.sessionId === player.sessionId);
        if (exists) {
          return {
            ...s,
            room: {
              ...s.room,
              players: s.room.players.map((p) =>
                p.sessionId === player.sessionId ? { ...p, isConnected: true } : p
              ),
            },
          };
        }
        return {
          ...s,
          room: {
            ...s.room,
            players: [...s.room.players, player],
          },
        };
      });
    });

    const unsubPlayerLeft = gameService.on('PlayerLeft', (playerId: string) => {
      setState((s) => {
        if (!s.room) return s;
        return {
          ...s,
          room: {
            ...s.room,
            players: s.room.players.filter((p) => p.sessionId !== playerId),
          },
        };
      });
    });

    const unsubSettingsUpdated = gameService.on('SettingsUpdated', (settings: RoomSettings) => {
      setState((s) => {
        if (!s.room) return s;
        return { ...s, room: { ...s.room, settings } };
      });
    });

    const unsubRoomState = gameService.on('RoomState', (room: Room) => {
      setState((s) => ({
        ...s,
        room,
        player: room.players.find((p) => p.sessionId === SESSION_ID) ?? s.player,
      }));
    });

    return () => {
      unsubGameStarted();
      unsubRoundEnded();
      unsubNewRound();
      unsubGameEnded();
      unsubPlayerJoined();
      unsubPlayerLeft();
      unsubSettingsUpdated();
      unsubRoomState();
    };
  }, []);

  const createPlayer = (nickname: string, isDrawer = false): Player => ({
    sessionId: generateUUID(),
    nickname,
    score: 0,
    isConnected: true,
    isDrawer,
  });

  const setNickname = useCallback((name: string) => {
    setState((s) => ({ ...s, nickname: name }));
  }, []);

  const createRoom = useCallback(async (modeId: string, name: string) => {
    if (isConnected) {
      const result = await gameService.createRoom(name, modeId);
      const mode = gameModes.find((m) => m.id === modeId);
      const room: Room = {
        code: result.roomCode,
        players: [{ ...result.player, isDrawer: true, isConnected: true }],
        rounds: [],
        settings: { ...mode!.defaultSettings },
        state: 'lobby',
        hostSessionId: result.player.sessionId,
      };
      setState((s) => ({
        ...s,
        phase: 'lobby',
        room,
        player: { ...result.player, isDrawer: true, isConnected: true },
      }));
      return;
    }

    const mode = gameModes.find((m) => m.id === modeId);
    if (!mode) return;
    const code = generateCode();
    const host = createPlayer(name || 'Host', true);
    const room: Room = {
      code,
      players: [host],
      rounds: [],
      settings: { ...mode.defaultSettings },
      state: 'lobby',
      hostSessionId: host.sessionId,
    };
    setState((s) => ({ ...s, phase: 'lobby', room, player: host }));
  }, [isConnected]);

  const joinRoom = useCallback(async (code: string, name: string) => {
    if (isConnected) {
      const result = await gameService.joinRoom(code, name);
      if (!result) return;
      setState((s) => ({
        ...s,
        phase: 'lobby',
        room: result.room,
        player: result.player,
      }));
      return;
    }

    const joiner = createPlayer(name || 'Player');
    const room: Room = {
      code,
      players: [joiner],
      rounds: [],
      settings: { roundTime: 80, roundsCount: 3, maxPlayers: 8, wordDifficulty: 'medium', hintsEnabled: true, customWords: [] },
      state: 'lobby',
      hostSessionId: '',
    };
    setState((s) => ({ ...s, phase: 'lobby', room, player: joiner }));
  }, [isConnected]);

  const startGame = useCallback(async () => {
    if (isConnected) {
      await gameService.startGame();
      return;
    }

    setState((s) => {
      if (!s.room || !s.player) return s;
      const players = s.room.players.map((p) => ({
        ...p,
        isDrawer: p.sessionId === s.player!.sessionId,
      }));
      return {
        ...s,
        phase: 'drawing',
        room: { ...s.room, state: 'drawing', players },
        currentWord: pickWord(),
        revealedPositions: [],
        currentRound: 1,
        roundEndsAt: Date.now() + s.room.settings.roundTime * 1000,
        roundResult: null,
      };
    });
  }, [isConnected]);

  const endRound = useCallback(() => {
    if (isConnected) return;

    setState((s) => {
      if (!s.room || !s.currentWord) return s;
      const drawer = s.room.players.find((p) => p.isDrawer);
      const drawerId = drawer?.sessionId ?? '';
      const playerScores: PlayerScore[] = s.room.players.map((p) => {
        if (p.sessionId === drawerId) return { playerId: p.sessionId, score: 10, guessedCorrect: false };
        const guessed = Math.random() > 0.5;
        return { playerId: p.sessionId, score: guessed ? 20 : 0, guessedCorrect: guessed };
      });
      return {
        ...s,
        phase: 'round-result',
        roundResult: { word: s.currentWord, drawerId, playerScores },
        roundEndsAt: null,
      };
    });
  }, [isConnected]);

  const nextRound = useCallback(async () => {
    if (isConnected) {
      try {
        await gameService.nextRound();
      } catch (e) {
        console.error('nextRound failed', e);
      }
      return;
    }

    setState((s) => {
      if (!s.room) return s;
      const totalRounds = s.room.settings.roundsCount;
      const next = s.currentRound + 1;

      if (next > totalRounds) {
        return { ...s, phase: 'game-over', currentRound: totalRounds, roundEndsAt: null, currentWord: null, revealedPositions: [], roundResult: null };
      }

      const currentDrawerIdx = s.room.players.findIndex((p) => p.isDrawer);
      const nextDrawerIdx = (currentDrawerIdx + 1) % s.room.players.length;
      const players = s.room.players.map((p, i) => ({
        ...p,
        isDrawer: i === nextDrawerIdx,
        score: p.score + (s.roundResult?.playerScores.find((ps) => ps.playerId === p.sessionId)?.score ?? 0),
      }));

      return {
        ...s,
        phase: 'drawing',
        room: { ...s.room, players },
        currentWord: pickWord(),
        revealedPositions: [],
        currentRound: next,
        roundEndsAt: Date.now() + s.room.settings.roundTime * 1000,
        roundResult: null,
      };
    });
  }, [isConnected]);

  const leaveRoom = useCallback(async () => {
    if (isConnected) {
      try { await gameService.leaveRoom(); } catch { /* ignore */ }
    }
    setState((s) => ({
      ...s,
      phase: 'hub',
      room: null,
      player: null,
      currentWord: null,
      wordLength: null,
      revealedPositions: [],
      currentRound: 1,
      roundEndsAt: null,
      roundResult: null,
    }));
  }, [isConnected]);

  const updateSettings = useCallback(async (settings: Partial<RoomSettings>) => {
    setState((s) => {
      if (!s.room) return s;
      const updated = { ...s.room.settings, ...settings };
      if (isConnected) gameService.updateSettings(updated);
      return { ...s, room: { ...s.room, settings: updated } };
    });
  }, [isConnected]);

  const revealHint = useCallback(() => {
    setState((s) => {
      if (!s.currentWord) return s;
      const unrevealed: number[] = [];
      for (let i = 0; i < s.currentWord.length; i++) {
        if (!s.revealedPositions.includes(i)) unrevealed.push(i);
      }
      // Keep at least 2 letters hidden so the round stays challenging
      if (unrevealed.length <= 2) return s;
      const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
      return { ...s, revealedPositions: [...s.revealedPositions, pick] };
    });
  }, []);

  const value: GameState & GameActions = {
    phase: state.phase,
    room: state.room,
    player: state.player,
    nickname: state.nickname,
    currentWord: state.currentWord,
    wordLength: state.wordLength,
    revealedPositions: state.revealedPositions,
    currentRound: state.currentRound,
    roundEndsAt: state.roundEndsAt,
    roundResult: state.roundResult,
    connectionStatus: state.connectionStatus,
    setNickname,
    createRoom,
    joinRoom,
    startGame,
    endRound,
    nextRound,
    leaveRoom,
    updateSettings,
    revealHint,
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
