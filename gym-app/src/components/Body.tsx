import type { Muscle } from '../types';

type Map = Partial<Record<Muscle, string>>;
const HALF = 'M0 32H6L7 42C14 47 26 48 32 54C39 60 40 70 41 80C42 92 46 102 48 114L52 132C53 139 47 141 45 136L40 116C36 104 33 94 31 84C30 96 27 108 26 120C29 130 31 140 30 154C30 172 27 184 25 194C27 206 25 222 21 236L23 246H10L11 236C8 222 8 208 9 196C7 180 4 162 2 146L0 142Z';
const FRONT: Map = {
  Chest:'M1 56C10 51 22 53 27 60C28 70 20 78 10 77C5 77 2 75 1 73Z',
  'Front delts':'M24 51C30 52 33 57 32 63C32 66 30 69 29 71C29 63 28 57 24 51Z',
  'Side delts':'M33 56C39 61 40 69 40 77C36 75 33 70 34 64Z',
  Biceps:'M32 74C36 77 39 81 40 88C41 94 41 99 39 101C35 95 31 85 32 74Z',
  Abs:'M1 81H8Q10 81 10 83V89H1ZM1 91H10V100H1ZM1 102H10V112Q8 122 1 126Z',
  Core:'M12 82C18 82 24 79 28 76C28 90 25 104 24 116C19 118 14 114 12 112Z',
  Quads:'M5 142C8 131 16 126 25 128C29 140 29 160 25 180C21 188 15 188 12 182C8 168 5 154 5 142Z',
};
const BACK: Map = {
  Back:'M0 41L6 44C12 49 18 50 23 52C15 58 8 70 0 84ZM25 62C27 70 30 76 30 84C28 96 20 106 8 113C4 104 3 96 2 88C8 72 16 65 25 62Z',
  'Rear delts':'M26 53C34 54 40 62 40 75C34 71 28 64 26 53Z',
  Triceps:'M32 73C38 77 42 87 44 100C41 104 38 102 36 98C32 89 31 81 32 73Z',
  Glutes:'M1 122C8 114 20 114 26 122C30 132 28 142 20 146C12 149 4 146 1 142Z',
  Hamstrings:'M4 150C12 153 22 152 28 147C30 160 28 176 24 188C20 186 14 186 11 188C7 174 4 162 4 150Z',
  Calves:'M10 197C14 192 22 192 25 197C27 208 24 220 19 227C14 226 9 212 10 197Z',
};

export const sideOf = (muscles: Muscle[]) => (muscles.length && BACK[muscles[0]] ? BACK : FRONT);

/** One figure: half a body, mirrored, with the worked muscles lit. */
export function Figure({ map, muscles, className = '' }: { map: Map; muscles: Muscle[]; className?: string }) {
  const half = (
    <>
      <path className="b" d={HALF} />
      {Object.entries(map).map(([name, d]) => <path key={name} className={muscles.includes(name as Muscle) ? 'm' : 'n'} d={d} />)}
    </>
  );
  const worked = muscles.filter((m) => map[m]).join(', ') || 'none';
  return (
    <svg className={`man ${className}`} viewBox="0 0 112 252" role="img" aria-label={`${map === FRONT ? 'Front' : 'Back'} muscles worked: ${worked}`}>
      <g transform="translate(56)">
        <ellipse className="b" cy="18" rx="10.5" ry="13.5" />
        {half}
        <g transform="scale(-1,1)">{half}</g>
      </g>
    </svg>
  );
}
/** The side that shows the main muscle. */
export const Man = ({ muscles }: { muscles: Muscle[] }) => <Figure map={sideOf(muscles)} muscles={muscles} />;
/** Front and back together. */
export function Both({ muscles }: { muscles: Muscle[] }) {
  const map = sideOf(muscles);
  return (
    <div className="figs">
      <Figure map={map} muscles={muscles} />
      <Figure map={map === FRONT ? BACK : FRONT} muscles={muscles} className="less" />
    </div>
  );
}
