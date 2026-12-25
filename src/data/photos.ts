import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.{webp,jpg}', { eager: true });

/** Every photograph on the site, with its description. Credits live in docs/IMAGE-CREDITS.md. */
const descriptions = {
  'crop-rows-aerial': 'Straight rows of a leafy crop seen from directly above',
  'contour-rows': 'Curving ploughed rows in a green field, seen from the air',
  'red-soil-field': 'Vegetable rows running through red soil towards a tree line',
  'fruit-market': 'Baskets of oranges, grapes, mangoes and pomegranates',
  'vegetable-harvest': 'Freshly picked cucumbers, tomatoes and potatoes in baskets',
  'cotton-field': 'Open cotton bolls in a field ready for picking',
  'nursery-benches': 'Potted succulents and cacti on nursery benches',
  mangoes: 'Green mangoes hanging from a tree',
  'drip-rows': 'Young vegetable plants in rows fed by drip lines',
  greenhouse: 'Dense rows of young plants filling a long greenhouse',
  ploughing: 'A tractor ploughing brown soil beside a green field, seen from above',
  'drip-lines': 'Seedlings in dark soil with drip irrigation lines between them',
  'spraying-paddy': 'A farmer with a backpack sprayer walking through a paddy field',
  'women-farmers': 'Women in saris tending a crop in a sunny field',
  paddy: 'Paddy ripening in a green field',
  'soil-in-hand': 'A gloved hand holding dry soil',
  'founder-raghavji-bhai-ajudia': 'Late Shri Raghavji Bhai Ajudia, founder of the family business',
} as const;

export type PhotoKey = keyof typeof descriptions;

export function photo(key: PhotoKey) {
  const match = Object.entries(files).find(([path]) => path.includes(`/${key}.`));
  if (!match) throw new Error(`Missing photograph: ${key}`);
  return { src: match[1].default, alt: descriptions[key] };
}
