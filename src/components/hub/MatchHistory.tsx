import { useState } from 'react';
import type { MatchRecord } from '../../types/game';

interface Props {
  matches: MatchRecord[];
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function MatchHistory({ matches }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  if (matches.length === 0) return null;

  return (
    <section className="w-full">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-[#7db588] text-white font-bold px-4 py-1.5 text-xs uppercase tracking-widest text-center shadow-inner cursor-pointer flex items-center justify-between"
      >
        <span>Match History</span>
        <span className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>

      {isOpen && (
        <div className="p-3 space-y-2">
          {matches.map((match) => (
            <div
              key={match.id}
              className="bg-white rounded-2xl p-3 shadow-[0_2px_6px_rgba(0,0,0,0.05)] border border-gray-100 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-gray-100">
                  {match.modeId === 'draw-guess' ? '🎨' : match.modeId === 'quick-draw' ? '⚡' : '🧩'}
                </div>
                <div>
                  <p className="font-bold text-blue-950 text-sm">{match.modeName}</p>
                  <p className="text-[10px] text-gray-400">
                    {match.players} players · {formatDate(match.date)}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-bold text-blue-950">{match.score}</p>
                <p className={`text-[10px] font-bold ${match.rank === 1 ? 'text-yellow-500' : 'text-gray-400'}`}>
                  #{match.rank}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
