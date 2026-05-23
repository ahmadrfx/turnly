# Turnly

Party game night platform — skribbl.io-like drawing & guessing, plus extra modes. This is the **frontend**.
Backend lives separately (ASP.NET Core + SignalR, in-memory state).

## Stack

- **React 19** + **TypeScript 6** + **Vite 8**
- ESLint (flat config, TS + React hooks + refresh)
- Plain CSS (CSS custom properties, dark mode)
- Real-time: SignalR via `@microsoft/signalr` (client-side)

## Key Decisions

- **No auth**. `sessionId` (UUID) in `localStorage` for reconnection — dropped mid-game, reconnect with full score.
- **Mock service first**. Build against a mock `gameService` before wiring real SignalR.
- **Canvas is a pure component**. Emits stroke arrays `{ color, width, points }`. Zero game logic inside.
- **State machine for game phases**: lobby → drawing → round result → game over.
- **No routing needed initially**. Single-page SPA with conditional rendering based on game phase state.

## Folder Structure

```
src/
├── main.tsx                  # Entry point
├── App.tsx                   # Root — phase-based rendering
├── components/
│   ├── canvas/               # DrawingCanvas (pure), toolbar, color picker
│   ├── chat/                 # GuessFeed, ChatInput
│   ├── lobby/                # RoomSetup, PlayerList, RoomSettings
│   ├── game/                 # GameBoard, WordDisplay, Timer, Scoreboard
│   └── ui/                   # Button, Modal, Input, Avatar (shared)
├── hooks/                    # useGameState, useSignalR, useCanvas, useSession
├── services/
│   ├── mockGameService.ts    # Mock until SignalR is in place
│   └── gameService.ts        # Real SignalR connection & hub methods
├── types/                    # Shared TS types (Player, Room, Round, Stroke, etc.)
└── styles/                   # Global styles, CSS variables, theme
```

## Shared Types (mirrored from backend)

```ts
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

type GamePhase = 'lobby' | 'drawing' | 'round-result' | 'game-over';
```

## Build Order

1. Type definitions (`src/types/`)
2. Mock game service (`mockGameService.ts`)
3. UI shell — phase-based rendering in `App.tsx`
4. Lobby screen (room create/join, player list)
5. Canvas component (standalone, emits strokes)
6. Chat/guessing UI
7. Drawing phase screen + timer + word display
8. Round result + game-over screens
9. Replace mock service with real SignalR connection
10. Session persistence (localStorage `sessionId`)
11. Polish (animations, sound, mobile support)

## Conventions

- Functional components only, hooks for logic
- `useState` + `useReducer` for local state; React Context for cross-component game state (room, players, phase)
- No class components, no Redux
- TypeScript strict mode — all props typed, no `any`
- CSS modules or plain CSS (no CSS-in-JS unless needed)
- Component files: `PascalCase.tsx`, hooks: `useCamelCase.ts`, services/types: `camelCase.ts`
