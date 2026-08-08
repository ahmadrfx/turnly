interface Player {
  sessionId: string;
  nickname: string;
  score: number;
  isConnected: boolean;
  isDrawer: boolean;
}

interface Room {
  code: string;
  players: Player[];
  rounds: Round[];
  settings: RoomSettings;
  state: GamePhase;
  hostSessionId: string;
}

interface Round {
  word: string;
  drawerId: string;
  startTime: number;
  guesses: Guess[];
}

interface Stroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

interface Guess {
  playerId: string;
  text: string;
  timestamp: number;
  isCorrect: boolean;
}

type GamePhase = 'hub' | 'lobby' | 'drawing' | 'round-result' | 'game-over';

interface RoomSettings {
  roundTime: number;
  roundsCount: number;
  maxPlayers: number;
  wordDifficulty: 'easy' | 'medium' | 'hard';
  hintsEnabled: boolean;
  customWords: string[];
}

interface GameMode {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  minPlayers: number;
  maxPlayers: number;
  available: boolean;
  defaultSettings: RoomSettings;
}

interface MatchRecord {
  id: string;
  modeId: string;
  modeName: string;
  players: number;
  date: string;
  score: number;
  rank: number;
  roomCode: string;
}

export type { Player, Room, Round, Stroke, Guess, GamePhase, RoomSettings, GameMode, MatchRecord };
