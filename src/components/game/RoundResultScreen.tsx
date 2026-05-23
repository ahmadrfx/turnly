import { useGame } from '../../hooks/useGameState';

const colors = ['#56a366', '#ff8822', '#7c3aed', '#e04060', '#2ea0d0', '#d0a020'];

export default function RoundResultScreen() {
  const { room, player, roundResult, currentRound, nextRound } = useGame();

  if (!room || !player || !roundResult) return null;

  const totalRounds = room.settings.roundsCount;
  const isLastRound = currentRound >= totalRounds;
  const drawer = room.players.find((p) => p.sessionId === roundResult.drawerId);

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
          Round {currentRound} of {totalRounds}
        </p>
        <h2 className="text-2xl font-black text-blue-950">
          The word was
        </h2>
        <h1 className="text-4xl sm:text-5xl font-black text-[#56a366] tracking-[0.1em] uppercase mt-1">
          {roundResult.word}
        </h1>
      </div>

      <div className="text-center">
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">
          {drawer?.nickname}'s drawing
        </p>
      </div>

      <div className="w-full space-y-2 max-w-xs">
        {room.players.map((p, i) => {
          const ps = roundResult.playerScores.find((s) => s.playerId === p.sessionId);
          const bg = colors[i % colors.length];

          return (
            <div
              key={p.sessionId}
              className={`flex items-center gap-3 bg-white rounded-2xl p-3
                shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]`}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                style={{ backgroundColor: bg }}
              >
                {p.nickname.charAt(0)}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-bold text-blue-950 text-sm truncate">
                  {p.nickname}
                  {p.sessionId === player.sessionId && (
                    <span className="text-gray-400 font-normal ml-1">(you)</span>
                  )}
                </p>
                {p.isDrawer && (
                  <p className="text-[10px] text-gray-400">Drawer</p>
                )}
                {!p.isDrawer && ps && (
                  <p className={`text-[10px] font-bold ${ps.guessedCorrect ? 'text-[#56a366]' : 'text-gray-400'}`}>
                    {ps.guessedCorrect ? 'Guessed correctly' : 'Missed it'}
                  </p>
                )}
              </div>

              <span className="text-sm font-black text-[#56a366] tabular-nums">
                +{ps?.score ?? 0}
              </span>
            </div>
          );
        })}
      </div>

      <button
        onClick={nextRound}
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
        <span className="absolute inset-x-1 top-0.5 h-[40%] rounded-t-full bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />
        <span className="relative text-white font-black text-lg sm:text-xl tracking-wider uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">
          {isLastRound ? 'See Results' : 'Next Round'}
        </span>
      </button>
    </div>
  );
}
