import type { Player } from '../../types/game';

const colors = ['#56a366', '#ff8822', '#7c3aed', '#e04060', '#2ea0d0', '#d0a020'];

function getInitial(nickname: string) {
  return nickname.charAt(0).toUpperCase();
}

interface Props {
  players: Player[];
  currentPlayerId: string;
}

export default function PlayerList({ players, currentPlayerId }: Props) {
  return (
    <div className="space-y-2">
      {players.map((player, i) => {
        const isMe = player.sessionId === currentPlayerId;
        const isHost = i === 0;
        const bg = colors[i % colors.length];

        return (
          <div
            key={player.sessionId}
            className="flex items-center gap-3 bg-white rounded-2xl p-3
              shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]"
          >
            <div
              className="relative w-10 h-10 rounded-full flex items-center justify-center
                text-white font-bold text-sm shrink-0
                shadow-[0_2px_0_rgba(0,0,0,0.15)]"
              style={{ backgroundColor: bg }}
            >
              {getInitial(player.nickname)}
              {player.isConnected && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full
                  bg-green-400 border-2 border-white" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-bold text-blue-950 text-sm truncate">
                {player.nickname}
                {isMe && <span className="text-gray-400 font-normal ml-1">(you)</span>}
              </p>
            </div>

            {isHost && (
              <span className="text-xs bg-yellow-100 text-yellow-800 font-bold px-2 py-0.5 rounded-full uppercase">
                Host
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
