import type { Analysis } from '../data/products';

/**
 * The hundred-row system. A pack analysis is a percentage by weight, so one
 * hundred rows stand for the whole pack: 19:19:19 is 19 rows of nitrogen, 19 of
 * phosphate, 19 of potash and 43 rows of everything else.
 */
export type Nutrient = 'n' | 'p' | 'k' | 'rest';

export interface Band {
  key: Nutrient;
  count: number;
  /** Rows before this band. */
  start: number;
  /** Drawn height, 0 to 1. */
  height: number;
}

export const nutrientName: Record<Nutrient, string> = {
  n: 'nitrogen',
  p: 'phosphate',
  k: 'potash',
  rest: 'everything else',
};

export function bands({ n, p, k }: Analysis): Band[] {
  const counts: [Nutrient, number][] = [['n', n], ['p', p], ['k', k], ['rest', 100 - n - p - k]];
  let start = 0;
  return counts.map(([key, count]) => {
    const height = key === 'rest' ? 0.34 : 0.66 + 0.34 * Math.min(1, count / 52);
    const band = { key, count, start, height };
    start += count;
    return band;
  });
}

/** The pack stands on the remaining rows, so their label needs room beside it. */
export const isTagged = ({ key, count }: Band) => (key === 'rest' ? count >= 40 : count > 0);

export const describe = (a: Analysis) =>
  `${a.n}% nitrogen, ${a.p}% phosphate, ${a.k}% potash and ${100 - a.n - a.p - a.k}% everything else, by weight`;
