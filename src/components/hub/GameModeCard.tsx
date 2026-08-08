import type { GameMode } from '../../types/game';

interface Props {
  mode: GameMode;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export default function GameModeCard({ mode, isSelected, onSelect }: Props) {
  return (
    <button
      onClick={() => onSelect(mode.id)}
      className={`
        relative overflow-hidden
        flex flex-col items-center justify-center gap-3 p-5 rounded-2xl text-center
        transition-all duration-100 flex-shrink-0 w-36 sm:w-auto
        snap-center
        ${!mode.available
          ? 'opacity-70 cursor-default bg-gradient-to-b from-white to-[#eaedf0] border-[1.5px] border-white/80 shadow-[0_3px_0_#c8cdd2,0_5px_10px_rgba(0,0,0,0.04)]'
          : isSelected
            ? 'bg-gradient-to-b from-[#e8f5e9] to-[#c8e6c9] shadow-[inset_0_2px_4px_rgba(0,0,0,0.08),0_1px_0_rgba(255,255,255,0.8)] ring-2 ring-[#56a366] scale-[1.02] cursor-pointer'
            : 'bg-gradient-to-b from-white to-[#eaedf0] border-[1.5px] border-white/80 shadow-[0_3px_0_#c8cdd2,0_5px_10px_rgba(0,0,0,0.08)] hover:shadow-[0_4px_0_#b8bdc2,0_6px_14px_rgba(0,0,0,0.1)] cursor-pointer'
        }
      `}
    >
      {/* Top glassy highlight — emboss feel */}
      <span className="absolute inset-x-1 top-0.5 h-[35%] rounded-t-xl bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />

      {/* Coming soon badge */}
      {!mode.available && (
        <span className="absolute top-2 right-2 text-[8px] font-black uppercase tracking-widest
          bg-gray-200/80 text-gray-400 px-2 py-0.5 rounded-full">
          Soon
        </span>
      )}

      <div
        className="relative w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
        style={{ backgroundColor: `${mode.color}20` }}
      >
        {mode.icon}
      </div>

      <div>
        <h3 className="font-bold text-blue-950 text-sm">{mode.name}</h3>
        <p className="text-[10px] text-gray-400 mt-0.5">
          {mode.minPlayers}–{mode.maxPlayers} players
        </p>
      </div>
    </button>
  );
}
