import { useRef, useEffect, useState } from 'react';

const DIGIT_HEIGHT = 30;
const STIFFNESS = 200;
const DAMPING = 14;

interface SpringState {
  position: number;
  velocity: number;
}

function springStep(state: SpringState, target: number, dt: number): SpringState {
  const force = -STIFFNESS * (state.position - target);
  const drag = -DAMPING * state.velocity;
  const a = force + drag;
  return {
    position: state.position + state.velocity * dt + 0.5 * a * dt * dt,
    velocity: state.velocity + a * dt,
  };
}

function atRest(state: SpringState, target: number): boolean {
  return Math.abs(state.position - target) < 0.0005 && Math.abs(state.velocity) < 0.005;
}

interface Props {
  char: string;
}

export default function AnimatedDigit({ char }: Props) {
  const [digitTop, setDigitTop] = useState(char);
  const [offset, setOffset] = useState(0);

  const digitTopRef = useRef(char);
  const digitBottomRef = useRef(char);
  const springRef = useRef<SpringState>({ position: 0, velocity: 0 });
  const offsetRef = useRef(0);
  const runningRef = useRef(false);
  const rafRef = useRef(0);

  const isColon = char === ':';

  function run(target: number) {
    if (runningRef.current) return;

    runningRef.current = true;
    springRef.current = { position: offsetRef.current, velocity: 0 };

    const tick = () => {
      if (!runningRef.current) return;

      const next = springStep(springRef.current, target, 1 / 60);

      if (atRest(next, target)) {
        springRef.current = { position: target, velocity: 0 };
        offsetRef.current = target;
        runningRef.current = false;
        setOffset(target);

        if (target === 1 && digitTopRef.current !== digitBottomRef.current) {
          digitTopRef.current = digitBottomRef.current;
          setDigitTop(digitBottomRef.current);
          offsetRef.current = 0;
          springRef.current = { position: 0, velocity: 0 };
          setOffset(0);
        }
        return;
      }

      springRef.current = next;
      offsetRef.current = next.position;
      setOffset(next.position);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    if (isColon) return;

    if (char !== digitBottomRef.current) {
      if (runningRef.current) {
        cancelAnimationFrame(rafRef.current);
        runningRef.current = false;

        digitTopRef.current = digitBottomRef.current;
        setDigitTop(digitBottomRef.current);
        offsetRef.current = 0;
        springRef.current = { position: 0, velocity: 0 };
        setOffset(0);
      }

      digitBottomRef.current = char;
      run(1);
    }

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [char, isColon]);

  if (isColon) {
    return (
      <span className="inline-block w-[8px] text-center text-white font-black text-base tabular-nums leading-[30px] select-none">
        {char}
      </span>
    );
  }

  return (
    <span
      className="inline-block overflow-hidden align-middle select-none"
      style={{ width: 18, height: DIGIT_HEIGHT }}
    >
      <span
        className="block"
        style={{
          transform: `translateY(${-offset * DIGIT_HEIGHT}px)`,
        }}
      >
        <span
          className="block text-white font-black text-base tabular-nums leading-[30px] text-center"
          style={{ height: DIGIT_HEIGHT }}
        >
          {digitTop}
        </span>
        <span
          className="block text-white font-black text-base tabular-nums leading-[30px] text-center"
          style={{ height: DIGIT_HEIGHT }}
        >
          {digitBottomRef.current}
        </span>
      </span>
    </span>
  );
}
