import { gameModes } from '../../data/gameModes';
import GameModeCard from './GameModeCard';

interface Props {
  onSelectMode: (id: string) => void;
  selectedModeId: string;
}

export default function AvailableGames({ onSelectMode, selectedModeId }: Props) {
  return (
    <div className="
      flex overflow-x-auto overflow-y-visible gap-3 pt-1 pb-3 px-1
      snap-x snap-mandatory
      [-ms-overflow-style:none] [scrollbar-width:none]
      [&::-webkit-scrollbar]:hidden
      sm:grid sm:grid-cols-3 sm:overflow-visible sm:snap-none sm:pb-0 sm:pt-0 sm:px-0
    ">
      {gameModes.map((mode) => (
        <GameModeCard
          key={mode.id}
          mode={mode}
          isSelected={selectedModeId === mode.id}
          onSelect={onSelectMode}
        />
      ))}
    </div>
  );
}
