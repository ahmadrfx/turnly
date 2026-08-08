import { useState } from 'react';
import AvailableGames from './components/hub/AvailableGames';
import LobbyScreen from './components/lobby/LobbyScreen';
import GameScreen from './components/game/GameScreen';
import RoundResultScreen from './components/game/RoundResultScreen';
import GameOverScreen from './components/game/GameOverScreen';
import { GameProvider, useGame } from './hooks/useGameState';
import { ToastProvider, useToast } from './components/ui/Toast';
import { gameModes } from './data/gameModes';

function HubPage() {
  const [selectedMode, setSelectedMode] = useState('draw-guess');
  const [roomCode, setRoomCode] = useState('');
  const { createRoom, joinRoom, nickname, setNickname, connectionStatus } = useGame();
  const [nameInput, setNameInput] = useState(nickname || '');
  const { toast } = useToast();

  const handleSelectMode = (id: string) => {
    const mode = gameModes.find((m) => m.id === id);
    if (!mode?.available) {
      toast({
        message: `${mode?.name ?? 'This mode'} is coming soon!`,
        subtitle: "We're still building it — stay tuned.",
        icon: mode?.icon,
        color: mode?.color,
      });
      return;
    }
    setSelectedMode(id);
  };

  const handleNewGame = () => {
    const name = nameInput || 'Player';
    setNickname(name);
    createRoom(selectedMode, name);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode || roomCode.length < 4) {
      toast({
        message: 'Enter a room code to join',
        subtitle: 'Ask the host for the 4-letter code.',
      });
      return;
    }
    if (connectionStatus !== 'connected') {
      toast({
        message: 'Not connected to server',
        subtitle: 'Wait for the connection indicator to turn green, then try again.',
        icon: '🔌',
        color: '#e04040',
      });
      return;
    }
    const name = nameInput || 'Player';
    setNickname(name);
    const ok = await joinRoom(roomCode, name);
    if (!ok) {
      toast({
        message: 'Could not join room',
        subtitle: 'The room may no longer exist, be full, or the code is wrong.',
        icon: '🚫',
        color: '#e04040',
      });
    }
  };

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-8 pb-10 gap-8 max-w-xl mx-auto w-full
      sm:py-10 sm:gap-10
      md:max-w-2xl md:py-12 md:gap-12"
    >
      <img
        src="/turnly-logo.png"
        alt="Turnly"
        className="h-16 sm:h-20 w-auto select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.15)]"
      />

      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${
          connectionStatus === 'connected' ? 'bg-green-400' :
          connectionStatus === 'connecting' ? 'bg-yellow-400 animate-pulse' :
          'bg-gray-300'
        }`} />
        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
          {connectionStatus === 'connected' ? 'Online' :
           connectionStatus === 'connecting' ? 'Connecting...' :
           'Offline (mock)'}
        </span>
      </div>

      <div className="w-full max-w-xs">
        <input
          type="text"
          placeholder="Your nickname"
          maxLength={16}
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          className="w-full px-4 py-3 rounded-full bg-white text-sm font-bold text-blue-950 text-center
            shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]
            outline-none placeholder:text-gray-300 placeholder:font-normal
            border border-white/80"
        />
      </div>

      <div className="w-full sm:max-w-sm sm:mx-auto">
        <AvailableGames
          selectedModeId={selectedMode}
          onSelectMode={handleSelectMode}
        />
      </div>

      <button
        onClick={handleNewGame}
        className="
          w-48 h-14 sm:w-52 sm:h-16
          relative rounded-full select-none cursor-pointer
          focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff7730]
          bg-gradient-to-b from-[#ffbb55] via-[#ff8822] to-[#cc5500]
          border-[3px] border-[#994400]
          shadow-[0_0_0_2px_#994400,0_8px_0_2px_#662200,0_12px_20px_rgba(0,0,0,0.3)]
          transition-all duration-75 ease-out
          active:bg-gradient-to-b active:from-[#e07830] active:via-[#cc5500] active:to-[#994400]
          active:shadow-[0_0_0_2px_#994400,0_2px_0_2px_#662200,0_4px_8px_rgba(0,0,0,0.3)]
          active:translate-y-[6px]
        "
      >
        <span className="
          absolute inset-x-1 top-0.5 h-[40%] rounded-t-full
          bg-gradient-to-b from-white/40 to-transparent
          pointer-events-none
        "/>
        <span className="
          relative
          text-white font-black text-lg sm:text-xl
          tracking-wider uppercase
          drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]
        ">
          New Game
        </span>
      </button>

      <form onSubmit={handleJoin} className="w-full max-w-sm">
        <h3 className="text-center text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">
          Or join a room
        </h3>
        <div className="flex items-center gap-2 bg-white rounded-full
          shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)] border border-white/80 p-1">
          <input
            type="text"
            placeholder="Room Code"
            maxLength={4}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            className="flex-1 px-4 py-2 text-sm font-bold text-blue-950 uppercase tracking-[0.3em]
              placeholder:tracking-normal placeholder:font-normal placeholder:text-gray-300
              bg-transparent outline-none"
          />
          <button
            type="submit"
            className="
              bg-[#56a366] text-white px-5 py-2 rounded-full
              text-xs font-bold uppercase tracking-wider
              hover:bg-[#4a9158] transition-colors cursor-pointer
              border-b-[4px] border-[#3d7a4a]
              active:border-b-0 active:translate-y-[4px]
            "
          >
            Join
          </button>
        </div>
      </form>
    </main>
  );
}

function AppContent() {
  const { phase } = useGame();

  if (phase === 'lobby') {
    return <LobbyScreen />;
  }

  if (phase === 'drawing') {
    return <GameScreen />;
  }

  if (phase === 'round-result') {
    return <RoundResultScreen />;
  }

  if (phase === 'game-over') {
    return <GameOverScreen />;
  }

  return <HubPage />;
}

export default function App() {
  return (
    <GameProvider>
      <ToastProvider>
        <div className="min-h-screen flex flex-col bg-[#cedceb]"
          style={{
            backgroundImage: `
              radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.5) 0%, transparent 60%),
              linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '100% 100%, 20px 20px, 20px 20px',
          }}
        >
          <AppContent />
        </div>
      </ToastProvider>
    </GameProvider>
  );
}
