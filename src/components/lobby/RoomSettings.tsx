import type { RoomSettings } from '../../types/game';

const DIFFICULTIES: { value: RoomSettings['wordDifficulty']; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

interface Props {
  settings: RoomSettings;
  isHost: boolean;
  onUpdate: (settings: Partial<RoomSettings>) => void;
}

export default function RoomSettingsPanel({ settings, isHost, onUpdate }: Props) {
  return (
    <div className="space-y-3">
      {/* Round Time */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-3
        shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]">
        <div>
          <p className="font-bold text-blue-950 text-sm">Round Time</p>
          <p className="text-[10px] text-gray-400">{settings.roundTime}s per round</p>
        </div>
        {isHost && (
          <div className="flex items-center gap-1">
            {[30, 60, 80, 120].map((t) => (
              <button
                key={t}
                onClick={() => onUpdate({ roundTime: t })}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer
                  ${settings.roundTime === t
                    ? 'bg-[#56a366] text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
              >
                {t}s
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rounds Count */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-3
        shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]">
        <div>
          <p className="font-bold text-blue-950 text-sm">Rounds</p>
          <p className="text-[10px] text-gray-400">{settings.roundsCount} rounds</p>
        </div>
        {isHost && (
          <div className="flex items-center gap-1">
            {[2, 3, 4, 5].map((r) => (
              <button
                key={r}
                onClick={() => onUpdate({ roundsCount: r })}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer
                  ${settings.roundsCount === r
                    ? 'bg-[#56a366] text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Difficulty */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-3
        shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]">
        <div>
          <p className="font-bold text-blue-950 text-sm">Difficulty</p>
          <p className="text-[10px] text-gray-400 capitalize">{settings.wordDifficulty}</p>
        </div>
        {isHost && (
          <div className="flex items-center gap-1">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.value}
                onClick={() => onUpdate({ wordDifficulty: d.value })}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer capitalize
                  ${settings.wordDifficulty === d.value
                    ? 'bg-[#56a366] text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Hints */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-3
        shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]">
        <div>
          <p className="font-bold text-blue-950 text-sm">Hints</p>
          <p className="text-[10px] text-gray-400">
            {settings.hintsEnabled ? 'Shown after 30s' : 'Disabled'}
          </p>
        </div>
        {isHost && (
          <button
            onClick={() => onUpdate({ hintsEnabled: !settings.hintsEnabled })}
            className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer
              ${settings.hintsEnabled ? 'bg-[#56a366]' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform
              ${settings.hintsEnabled ? 'left-5' : 'left-0.5'}`} />
          </button>
        )}
      </div>
    </div>
  );
}
