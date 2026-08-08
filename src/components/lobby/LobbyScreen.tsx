import PlayerList from './PlayerList';
import RoomSettingsPanel from './RoomSettings';
import { useGame } from '../../hooks/useGameState';
import { useToast } from '../ui/Toast';
import { gameModes } from '../../data/gameModes';
import { useState } from 'react';

export default function LobbyScreen() {
  const { room, player, leaveRoom, startGame, updateSettings } = useGame();
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  if (!room || !player) return null;

  const isHost = room.players[0]?.sessionId === player.sessionId;

  // Find the minimum players for the current game mode by matching settings
  const mode = gameModes.find((m) => m.available && m.defaultSettings.roundTime === room.settings.roundTime);
  const minPlayers = mode?.minPlayers ?? 2;

  const handleCopy = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleStartGame = () => {
    if (room.players.length < minPlayers) {
      toast({
        message: `Need at least ${minPlayers} players to start`,
        subtitle: `${minPlayers - room.players.length} more ${minPlayers - room.players.length === 1 ? 'player' : 'players'} needed. Share the room code!`,
        icon: '👥',
        color: '#ff8822',
      });
      return;
    }
    startGame();
  };

  return (
    <div className="flex-1 flex flex-col px-4 py-6 pb-8 gap-6 max-w-xl mx-auto w-full
      sm:max-w-md sm:py-8 sm:gap-8"
    >
      {/* Back + Room Code */}
      <div className="flex items-start justify-between">
        <button
          onClick={leaveRoom}
          className="
            text-gray-400 font-bold cursor-pointer
            hover:text-gray-600 transition-colors
            flex items-center justify-center w-9 h-9
          "
          aria-label="Back"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="text-center">
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">
            Room Code
          </p>
          <h2 className="text-4xl sm:text-5xl font-black text-blue-950 tracking-[0.2em] select-all">
            {room.code}
          </h2>
        </div>

        <button
          onClick={handleCopy}
          className="
            w-9 h-9 flex items-center justify-center rounded-full cursor-pointer
            text-gray-400 hover:text-[#56a366] hover:bg-white transition-colors
          "
          aria-label="Copy room code"
        >
          {copied ? (
            <svg className="w-4 h-4 text-[#56a366]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </svg>
          )}
        </button>
      </div>

      {/* Player List */}
      <div>
        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-3 text-center">
          Players ({room.players.length})
        </h3>
        <PlayerList players={room.players} currentPlayerId={player.sessionId} />
      </div>

      {/* Settings */}
      <div>
        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-3 text-center">
          Settings
        </h3>
        <RoomSettingsPanel
          settings={room.settings}
          isHost={isHost}
          onUpdate={updateSettings}
        />
      </div>

      {/* Start Game */}
      {isHost && (
        <button
          onClick={handleStartGame}
          className="
            w-48 h-14 sm:w-52 sm:h-16 mx-auto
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
            Start Game
          </span>
        </button>
      )}

      {!isHost && (
        <p className="text-center text-gray-400 text-xs">
          Waiting for host to start the game…
        </p>
      )}
    </div>
  );
}
