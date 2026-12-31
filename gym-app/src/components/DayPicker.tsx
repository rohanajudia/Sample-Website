import { DAY_NAMES, shortDay } from '../data/workouts';
import { toast } from '../store';

export function DayPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const flip = (d: number) => {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b);
    if (next.length < 2) toast('Keep at least two training days');
    else if (next.length > 6) toast('Keep one day free for rest');
    else onChange(next);
  };
  return (
    <div className="days" role="group" aria-label="Training days">
      {DAY_NAMES.map((name, d) => <button key={d} data-train={d} aria-label={name} aria-pressed={days.includes(d)} onClick={() => flip(d)}>{shortDay(d)}</button>)}
    </div>
  );
}
