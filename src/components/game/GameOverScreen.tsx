import { useGame } from '../../hooks/useGameState';
import { useToast } from '../ui/Toast';

const colors = ['#56a366', '#ff8822', '#7c3aed', '#e04060', '#2ea0d0', '#d0a020'];

function getMedal(rank: number) {
  if (rank === 0) return '🥇';
  if (rank === 1) return '🥈';
  if (rank === 2) return '🥉';
  return '';
}

export default function GameOverScreen() {
  const { room, player, startGame, leaveRoom } = useGame();
  const { toast } = useToast();

  if (!room || !player) return null;

  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  const totalRounds = room.settings.roundsCount;
  const isHost = room.hostSessionId === player.sessionId;

  const handlePlayAgain = () => {
    if (!isHost) {
      toast({
        message: 'Only the host can start the game',
        subtitle: 'Ask the room host to start a new game',
        icon: '👑',
        color: '#ff8822',
      });
      return;
    }
    startGame();
  };

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-8 pb-10 gap-6 max-w-xl mx-auto w-full
      sm:max-w-md sm:py-10 sm:gap-8">
      <img
        src="/turnly-logo.png"
        alt="Turnly"
        className="h-12 sm:h-14 w-auto select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.15)]"
      />

      <div className="text-center">
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">
          Game Over
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-blue-950">
          {sorted[0]?.nickname} wins!
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          After {totalRounds} rounds
        </p>
      </div>

      <div className="w-full space-y-2 max-w-xs">
        {sorted.map((p, i) => {
          const isMe = p.sessionId === player.sessionId;
          const originalIndex = room.players.findIndex((rp) => rp.sessionId === p.sessionId);
          const bg = colors[originalIndex % colors.length];
          const medal = getMedal(i);

          return (
            <div
              key={p.sessionId}
              className={`flex items-center gap-3 rounded-2xl p-3
                shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]
                ${isMe ? 'bg-[#56a366]/10' : 'bg-white'}
                ${i === 0 ? 'ring-2 ring-yellow-400 ring-offset-1' : ''}`}
            >
              <div className="text-2xl shrink-0 w-8 text-center">
                {medal || <span className="text-sm font-bold text-gray-400">#{i + 1}</span>}
              </div>

              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                style={{ backgroundColor: bg }}
              >
                {p.nickname.charAt(0)}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-bold text-blue-950 text-sm truncate">
                  {p.nickname}
                  {isMe && <span className="text-gray-400 font-normal ml-1">(you)</span>}
                </p>
              </div>

              <span className="text-lg font-black text-[#56a366] tabular-nums">
                {p.score}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={handlePlayAgain}
          className="
            w-full h-14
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
          <span className="absolute inset-x-1 top-0.5 h-[40%] rounded-t-full bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />
          <span className="relative text-white font-black text-lg tracking-wider uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">
            Play Again
          </span>
        </button>

        <button
          onClick={leaveRoom}
          className="w-full py-2 text-gray-400 font-bold text-sm text-center cursor-pointer hover:text-gray-600 transition-colors"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
