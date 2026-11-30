# Turnly

**A real-time party game platform for game night.** Turnly is a skribbl.io-style drawing and guessing game with a few extra modes, built as a React single-page app on top of an ASP.NET Core + SignalR backend.

The backend lives in a separate repository. The frontend falls back to an offline mock mode when it can't reach a game server, so the UI can be run without the API.

## Features

- **Rooms** — create a room or join with a 4-character code
- **Three modes** — Draw & Guess, Quick Draw, and Word Challenge
- **Live rounds** — shared drawing canvas, guess feed, hints, round timer, and scoreboard
- **Reconnects** — a session ID is persisted so a dropped player can rejoin the same room
- **Offline mock mode** — play through the UI without a backend
- **Responsive UI** — Tailwind CSS layout that works from mobile to desktop

## Stack

- React 19 + TypeScript 6
- Vite 8
- Tailwind CSS 4
- ASP.NET Core SignalR client
- ESLint

## Run locally

```bash
npm install
npm run dev
```

The app uses `VITE_API_URL` to find the game server. To point it at a local backend:

```bash
# .env.local
VITE_API_URL=http://localhost:8080
```

Without a reachable server, the UI runs in offline mock mode.

## Project structure

```
src/
├── components/
│   ├── canvas/      drawing surface, toolbar, color picker
│   ├── game/        game board, timer, scoreboard, results
│   ├── hub/         mode picker and match history
│   ├── lobby/       room setup and player list
│   └── ui/          shared primitives
├── hooks/           game state machine and SignalR lifecycle
├── services/        SignalR hub client
├── data/            game mode definitions
└── types/           shared game types
```

## How it works

The client connects to a SignalR hub and keeps the room state in React context. Game phases move through `hub → lobby → drawing → round-result → game-over`; the canvas is a pure component that emits stroke arrays, and the server owns the authoritative room state.

## Backend

The game server is an ASP.NET Core + SignalR service with in-memory room state, room management, and live drawing/guessing over WebSockets.

---

Built by [Ahmad Rufai](https://github.com/ahmadrfx).
