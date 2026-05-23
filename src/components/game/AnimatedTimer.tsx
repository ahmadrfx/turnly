import AnimatedDigit from './AnimatedDigit';

interface Props {
  seconds: number;
}

function formatDigits(s: number): string[] {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  const str = `${m}:${sec.toString().padStart(2, '0')}`;
  return str.split('');
}

export default function AnimatedTimer({ seconds }: Props) {
  const chars = formatDigits(seconds);

  return (
    <span className="inline-flex items-center">
      {chars.map((c, i) => (
        <AnimatedDigit key={`${i}-${c === ':' ? 'colon' : 'digit'}`} char={c} />
      ))}
    </span>
  );
}
