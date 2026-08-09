import type { Player } from '../../types/game';

const colors = ['#56a366', '#ff8822', '#7c3aed', '#e04060', '#2ea0d0', '#d0a020'];

interface Props {
  players: Player[];
  currentPlayerId: string;
}

export default function PlayerScoreboard({ players, currentPlayerId }: Props) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-1.5">
      {sorted.map((player) => {
        const isMe = player.sessionId === currentPlayerId;
        const originalIndex = players.findIndex((p) => p.sessionId === player.sessionId);
        const bg = colors[originalIndex % colors.length];

        return (
          <div
            key={player.sessionId}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-colors
              ${isMe ? 'bg-[#56a366]/10' : ''}`}
          >
            <div
              className="relative w-7 h-7 rounded-full flex items-center justify-center
                text-white font-bold text-[10px] shrink-0"
              style={{ backgroundColor: bg }}
            >
              {player.nickname.charAt(0).toUpperCase()}
              {player.isConnected && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full
                  bg-green-400 border border-white" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className={`text-xs font-bold truncate ${isMe ? 'text-blue-950' : 'text-gray-600'}`}>
                {player.nickname}
                {isMe && <span className="text-gray-400 font-normal ml-0.5">(you)</span>}
              </p>
            </div>

            {player.isDrawer && (
              <span className="text-[10px]" title="Drawing">🎨</span>
            )}

            <span className={`text-xs font-black tabular-nums shrink-0 w-8 text-right
              ${player.score > 0 ? 'text-[#56a366]' : 'text-gray-400'}`}>
              {player.score}
            </span>
          </div>
        );
      })}
    </div>
  );
}
