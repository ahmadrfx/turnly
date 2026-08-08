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
  wordLength: number;
  hintWord: string | null;
  currentRound: number;
  roundEndsAt: number | null;
  roundResult: RoundResultData | null;
  connectionStatus: ConnectionStatus;
}

interface GameActions {
  setNickname: (name: string) => void;
  createRoom: (modeId: string, name: string) => void;
  joinRoom: (code: string, name: string) => Promise<boolean>;
  startGame: () => void;
  endRound: () => void;
  nextRound: () => void;
  leaveRoom: () => void;
  updateSettings: (settings: Partial<RoomSettings>) => void;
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
    wordLength: 0,
    hintWord: null,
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
        await gameService.connect(SERVER_URL, SESSION_ID, (status) => {
          setState((s) => ({ ...s, connectionStatus: status }));
        });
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
      console.log('SignalR: GameStarted event received:', data);
      const wordLen = data.wordLength ?? (data.word ? data.word.length : 0);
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
          wordLength: wordLen,
          hintWord: null,
          currentRound: data.round ?? 1,
          roundEndsAt: data.roundEndsAt ?? null,
          roundResult: null,
        };
      });
    });

    const unsubRoundEnded = gameService.on('RoundEnded', (data: any) => {
      setState((s) => {
        // Sync player scores from backend (source of truth)
        const syncedPlayers = data.totalScores
          ? s.room?.players.map((p) => {
              const total = data.totalScores.find((ts: any) => ts.playerId === p.sessionId);
              return total ? { ...p, score: total.score } : p;
            }) ?? s.room?.players
          : s.room?.players;

        return {
          ...s,
          phase: 'round-result',
          room: s.room ? { ...s.room, players: syncedPlayers ?? s.room.players } : s.room,
          roundResult: data,
          roundEndsAt: null,
        };
      });
    });

    const unsubNewRound = gameService.on('NewRound', (data: any) => {
      const wordLen = data.wordLength ?? (data.word ? data.word.length : 0);
      setState((s) => {
        // Accumulate scores from round result into player totals
        const newPlayers = s.room?.players.map((p) => {
          const roundScore = s.roundResult?.playerScores?.find((ps: any) => ps.playerId === p.sessionId)?.score ?? 0;
          return {
            ...p,
            isDrawer: p.sessionId === data.drawerId,
            score: p.score + roundScore,
          };
        }) ?? [];
        const updatedPlayer = newPlayers.find((p) => p.sessionId === s.player?.sessionId) ?? s.player;
        return {
          ...s,
          phase: 'drawing',
          room: s.room ? { ...s.room, players: newPlayers } : s.room,
          player: updatedPlayer,
          currentWord: data.word ?? null,
          wordLength: wordLen,
          hintWord: null,
          currentRound: data.round ?? s.currentRound + 1,
          roundEndsAt: data.roundEndsAt ?? null,
          roundResult: null,
        };
      });
    });

    const unsubGameEnded = gameService.on('GameEnded', (data: any) => {
      setState((s) => {
        // Sync final scores from backend (source of truth)
        const finalPlayers = data?.players
          ? s.room?.players.map((p) => {
              const final = data.players.find((fp: any) => fp.sessionId === p.sessionId);
              return final ? { ...p, score: final.score } : p;
            }) ?? s.room?.players
          : s.room?.players;

        return {
          ...s,
          phase: 'game-over',
          room: s.room ? { ...s.room, players: finalPlayers ?? s.room.players } : s.room,
          currentWord: null,
          roundEndsAt: null,
        };
      });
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
      console.log('SignalR: RoomState event received:', room);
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

  const joinRoom = useCallback(async (code: string, name: string): Promise<boolean> => {
    if (isConnected) {
      try {
        const result = await gameService.joinRoom(code, name);
        if (!result) {
          console.warn('[joinRoom] Server returned null — room may not exist or be full.');
          return false;
        }
        setState((s) => ({
          ...s,
          phase: 'lobby',
          room: result.room,
          player: result.player,
        }));
        return true;
      } catch (err) {
        console.error('[joinRoom] Failed:', err);
        return false;
      }
    }

    // Mock mode (offline) — create a local-only room for testing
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
    return true;
  }, [isConnected]);

  const startGame = useCallback(async () => {
    console.log('startGame triggered. isConnected:', isConnected);
    if (isConnected) {
      try {
        console.log('Invoking gameService.startGame()...');
        const result = await gameService.startGame();
        console.log('gameService.startGame() result:', result);
        if (!result.success) {
          console.error('Server refused to start game:', result.error);
          // TODO: show this error to the user via a toast/notification
          return;
        }
      } catch (err) {
        console.error('Error in gameService.startGame():', err);
      }
      return;
    }

    setState((s) => {
      if (!s.room || !s.player) return s;
      const word = pickWord();
      const players = s.room.players.map((p) => ({
        ...p,
        isDrawer: p.sessionId === s.player!.sessionId,
      }));
      return {
        ...s,
        phase: 'drawing',
        room: { ...s.room, state: 'drawing', players },
        currentWord: word,
        wordLength: word.length,
        hintWord: null,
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
        return { ...s, phase: 'game-over', currentRound: totalRounds, roundEndsAt: null, currentWord: null, wordLength: 0, hintWord: null, roundResult: null };
      }

      const newWord = pickWord();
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
        currentWord: newWord,
        wordLength: newWord.length,
        hintWord: null,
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
      wordLength: 0,
      hintWord: null,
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

  const value: GameState & GameActions = {
    phase: state.phase,
    room: state.room,
    player: state.player,
    nickname: state.nickname,
    currentWord: state.currentWord,
    wordLength: state.wordLength,
    hintWord: state.hintWord,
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
