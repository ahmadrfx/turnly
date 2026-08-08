import { useEffect, useState, useRef } from 'react';
import { useGame } from '../../hooks/useGameState';
import { useToast } from '../ui/Toast';
import type { Stroke } from '../../types/game';
import PlayerScoreboard from './PlayerScoreboard';
import DrawingCanvas from '../canvas/DrawingCanvas';
import AnimatedTimer from './AnimatedTimer';
import { gameService } from '../../services/gameService';

const COLORS = ['#000', '#fff', '#e04040', '#56a366', '#2ea0d0', '#d0a020', '#ff8822', '#7c3aed'];
const SIZES = [2, 4, 6, 10];

export default function GameScreen() {
  const { room, player, currentWord, currentRound, roundEndsAt, wordLength, leaveRoom, endRound } = useGame();
  const { toast } = useToast();
  const [seconds, setSeconds] = useState(0);
  const [activeColor, setActiveColor] = useState('#000');
  const [activeSize, setActiveSize] = useState(4);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke | null>(null);
  const [guessInput, setGuessInput] = useState('');
  const [guesses, setGuesses] = useState<Array<{ playerId: string; text: string; isCorrect: boolean; nickname: string }>>([]);
  const [hintDisplay, setHintDisplay] = useState<string | null>(null);

  const isDrawer = player?.isDrawer ?? false;
  const totalRounds = room?.settings.roundsCount ?? 1;
  const hintsEnabled = room?.settings.hintsEnabled ?? false;
  // Reset hint display when round changes
  useEffect(() => {
    setHintDisplay(null);
  }, [currentRound]);

  // Compute hints based on countdown timer — reveals one letter every 30s elapsed.
  // Uses roundEndsAt directly (not the `seconds` state) so the calculation is correct
  // on the very first render, before requestAnimationFrame has fired.
  // Tracks revealed count from the actual hintDisplay state (not a ref) so it
  // never drifts — even if React batches renders or the effect skips a tick.
  useEffect(() => {
    console.log('[Hint] tick:', { hintsEnabled, currentWord, isDrawer, roundEndsAt, hintDisplay });
    if (!hintsEnabled || !currentWord || isDrawer || roundEndsAt === null) return;

    const roundTime = room?.settings.roundTime ?? 80;
    const remaining = Math.max(0, Math.ceil((roundEndsAt - Date.now()) / 1000));
    const elapsed = roundTime - remaining;
    const targetReveals = Math.floor(elapsed / 30);

    if (targetReveals === 0) return;

    // Count how many letters are already revealed in the current display
    const chars = currentWord.split('');
    const currentDisplay = hintDisplay
      ? hintDisplay.replace(/ /g, '').split('')
      : chars.map(() => '_');
    const revealedCount = currentDisplay.filter((ch) => ch !== '_').length;

    // Don't reveal more than the target or more than the word length
    if (revealedCount >= targetReveals || revealedCount >= chars.length) return;

    // Reveal one more random unrevealed letter
    const unrevealed = chars.map((_, i) => i).filter((i) => currentDisplay[i] === '_');
    if (unrevealed.length === 0) return;

    const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    const newDisplay = chars.map((c, i) => (i === pick ? c : currentDisplay[i]));

    setHintDisplay(newDisplay.join(' '));
  }, [seconds, hintsEnabled, currentWord, isDrawer, hintDisplay, currentRound, room?.settings.roundTime, roundEndsAt]);

  const handleStrokeAdd = (stroke: Stroke) => {
    setStrokes((s) => [...s, stroke]);
    setLiveStroke(null);
    if (gameService.isConnected) {
      gameService.sendStroke(stroke);
    }
  };

  const handleStrokeUpdate = (stroke: Stroke) => {
    if (gameService.isConnected) {
      gameService.sendStroke(stroke);
    }
  };

  useEffect(() => {
    const unsub = gameService.on('StrokeReceived', (stroke: any) => {
      setStrokes((s) => [...s, stroke]);
      setLiveStroke(null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = gameService.on('GuessReceived', (guess: any) => {
      // Only show incorrect guesses in the chat — correct ones stay silent
      if (!guess.isCorrect) {
        setGuesses((g) => [...g, guess]);
      }
    });
    return unsub;
  }, []);

  const handleSendGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!player) return;
    if (!guessInput.trim()) {
      toast({ message: 'Type something first!', icon: '✏️', color: '#ff8822' });
      return;
    }

    const text = guessInput.trim();
    setGuessInput('');

    if (gameService.isConnected) {
      gameService.sendGuess(text);
    } else {
      const correct = text.toLowerCase() === (currentWord ?? '').toLowerCase();
      // Only show incorrect guesses in chat — correct ones stay silent
      if (!correct) {
        setGuesses((g) => [...g, {
          playerId: player.sessionId,
          text,
          isCorrect: false,
          nickname: player.nickname,
        }]);
      }
    }
  };

  const handleUndo = () => {
    setStrokes((s) => s.slice(0, -1));
  };

  const handleClear = () => {
    setStrokes([]);
  };

  // Timer: compute seconds from the server's absolute deadline.
  // All clients share the same roundEndsAt, so everyone's countdown stays in sync
  // regardless of network latency, setInterval drift, or tab throttling.
  const endRoundRef = useRef(endRound);
  endRoundRef.current = endRound;

  useEffect(() => {
    if (roundEndsAt === null) {
      setSeconds(0);
      return;
    }

    // Set initial seconds synchronously so the first render is correct
    // (before the first requestAnimationFrame fires).
    const initial = Math.max(0, Math.ceil((roundEndsAt - Date.now()) / 1000));
    setSeconds(initial);

    let raf: number;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((roundEndsAt - Date.now()) / 1000));
      setSeconds((prev) => (prev !== remaining ? remaining : prev));

      if (remaining > 0) {
        raf = requestAnimationFrame(tick);
      } else {
        endRoundRef.current();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [roundEndsAt]);

  if (!room || !player) return null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <header className="bg-[#56a366] px-3 py-2 flex items-center justify-between shrink-0 shadow-md">
        <button
          onClick={leaveRoom}
          className="text-white/80 hover:text-white transition-colors cursor-pointer"
          aria-label="Leave game"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="text-white text-sm font-bold tracking-wider">
          Round {currentRound}/{totalRounds}
        </div>

        <AnimatedTimer seconds={seconds} />
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Canvas area */}
        <div className="flex-1 flex flex-col min-h-0 md:min-w-0">
          {/* Word display */}
          {isDrawer ? (
            <div className="text-center py-3 px-4 shrink-0">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">
                Draw this word
              </p>
              <h2 className="text-2xl font-black text-blue-950 tracking-[0.15em] select-none">
                {currentWord}
              </h2>
            </div>
          ) : (
            <div className="text-center py-3 px-4 shrink-0">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">
                Guess the word
              </p>
              <p className={`font-black tracking-[0.15em] select-none ${
                hintDisplay
                  ? 'text-[#ff9900] text-xl'
                  : 'text-gray-400 text-2xl'
              }`}>
                {hintDisplay
                  ? hintDisplay
                  : wordLength > 0
                    ? Array.from({ length: wordLength }, () => '_').join(' ')
                    : ''}
              </p>
              {hintDisplay && (
                <p className="text-[9px] text-[#ff9900]/60 font-bold uppercase tracking-widest mt-1 animate-pulse">
                  Hint revealed
                </p>
              )}
            </div>
          )}

          {/* Canvas */}
          <div className="flex-1 mx-3 mb-2 rounded-2xl bg-white overflow-hidden border border-gray-200 min-h-[200px]">
            <DrawingCanvas
              strokes={strokes}
              liveStroke={liveStroke}
              onStrokeAdd={handleStrokeAdd}
              onStrokeUpdate={handleStrokeUpdate}
              color={activeColor}
              brushSize={activeSize}
              isActive={isDrawer}
            />
          </div>

          {/* Toolbar (drawer only) */}
          {isDrawer && (
            <div className="px-3 py-2 flex items-center gap-2 shrink-0 overflow-x-auto overflow-y-visible
              [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveColor(c)}
                  className={`w-7 h-7 rounded-full shrink-0 cursor-pointer transition-transform hover:scale-110
                    border-2
                    ${c === '#fff' ? 'border-gray-300' : c === '#000' ? 'border-gray-500' : 'border-transparent'}
                    ${activeColor === c ? 'ring-2 ring-[#56a366] ring-offset-1' : ''}
                  `}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
              <span className="w-px h-6 bg-gray-200 shrink-0" />
              {SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => setActiveSize(s)}
                  className={`shrink-0 rounded-full bg-gray-100 cursor-pointer transition-transform hover:scale-110
                    border border-gray-300
                    ${activeSize === s ? 'ring-2 ring-[#56a366] ring-offset-1' : ''}`}
                  style={{ width: 28, height: 28 }}
                  aria-label={`Brush size ${s}`}
                >
                  <span
                    className="block rounded-full bg-gray-800 mx-auto"
                    style={{ width: Math.max(4, s * 1.5), height: Math.max(4, s * 1.5) }}
                  />
                </button>
              ))}
              <span className="w-px h-6 bg-gray-200 shrink-0" />
              <button
                onClick={handleUndo}
                className="shrink-0 px-3 py-1.5 bg-white rounded-full text-xs font-bold text-gray-500
                shadow-[0_2px_0_#c8cdd2] cursor-pointer active:translate-y-[2px] active:shadow-none
                hover:bg-gray-50 transition-colors">
                Undo
              </button>
              <button
                onClick={handleClear}
                className="shrink-0 px-3 py-1.5 bg-white rounded-full text-xs font-bold text-red-400
                shadow-[0_2px_0_#c8cdd2] cursor-pointer active:translate-y-[2px] active:shadow-none
                hover:bg-red-50 transition-colors">
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Chat / Guesses panel */}
        <div className="flex flex-col border-t md:border-t-0 md:border-l border-gray-200 shrink-0
          md:w-64 lg:w-72 h-[220px] md:h-auto">
          {/* Player scoreboard */}
          <div className="px-2 pt-2 shrink-0">
            <PlayerScoreboard
              players={room.players}
              currentPlayerId={player.sessionId}
            />
          </div>

          <hr className="mx-2 border-gray-100 shrink-0" />

          {/* Guess feed */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 min-h-0">
            {guesses.length === 0 ? (
              <p className="text-[10px] text-gray-300 text-center py-4">
                Guesses will appear here
              </p>
            ) : (
              guesses.map((g, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="font-bold truncate max-w-[80px]">{g.nickname}:</span>
                  <span className="truncate">{g.text}</span>
                </div>
              ))
            )}
          </div>

          {/* Guess input */}
          <div className="p-2 border-t border-gray-100 shrink-0">
            <form
              onSubmit={handleSendGuess}
              className="flex items-center gap-1.5 bg-white rounded-full
                shadow-[0_2px_0_#c8cdd2,0_3px_6px_rgba(0,0,0,0.05)]
                border border-white/80 p-1"
            >
              <input
                type="text"
                placeholder={isDrawer ? 'Chat...' : 'Type your guess...'}
                disabled={isDrawer}
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm font-bold text-blue-950 bg-transparent outline-none
                  disabled:opacity-40 placeholder:text-gray-300 placeholder:font-normal"
              />
              <button
                type="submit"
                disabled={isDrawer}
                className="bg-[#56a366] text-white px-4 py-1.5 rounded-full text-xs font-bold
                  hover:bg-[#4a9158] transition-colors cursor-pointer disabled:opacity-40
                  border-b-[3px] border-[#3d7a4a] active:border-b-0 active:translate-y-[3px]"
              >
                <span className="md:hidden lg:block uppercase">Send</span>
                <span className="hidden md:inline lg:hidden text-lg leading-none">✓</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
