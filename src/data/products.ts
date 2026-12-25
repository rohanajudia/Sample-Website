import type { ImageMetadata } from 'astro';
import type { CropSlug } from './crops';

const packs = import.meta.glob<{ default: ImageMetadata }>('../assets/packs/*.webp', { eager: true });

export interface Analysis {
  n: number;
  p: number;
  k: number;
}

export interface Product {
  slug: string;
  name: string;
  crop: CropSlug;
  /**
   * What the front of the pack says, transcribed from the pack photograph.
   * Nothing here is inferred. Leave it out when there is no photograph to read.
   */
  label?: { kind: string; facts: [term: string, value: string][] };
  /** Percent by weight, as printed on the pack. */
  analysis?: Analysis;
  /** Pack photograph file name in src/assets/packs, plus the colour it stands on. */
  pack?: { file: string; ground: string; ink: 'dark' | 'light' };
}

export const products: Product[] = [
  // Fruits
  {
    slug: 'tripple-bloom',
    name: 'Tripple Bloom',
    crop: 'fruits',
    label: {
      kind: 'Plant growth regulator',
      facts: [['Contains', 'Homobrassinolide 0.04% w/w min.']],
    },
    pack: { file: 'tripple-bloom', ground: '#86bfcc', ink: 'dark' },
  },
  {
    slug: 'cham-cham',
    name: 'Cham Cham',
    crop: 'fruits',
    label: {
      kind: 'For foliar and drip use',
      facts: [
        ['Series', 'Nutriwise'],
        ['Use', 'Foliar & drip'],
        ['Shown on the pack', 'Zn, Mn, Mo, B, Cu, Fe'],
      ],
    },
    pack: { file: 'cham-cham', ground: '#0d5a5c', ink: 'light' },
  },
  {
    slug: 'lizon',
    name: 'Lizon',
    crop: 'fruits',
    label: {
      kind: 'Macromix suspension',
      facts: [
        ['Variant', 'Crysta+TE'],
        ['N:P:K', '11:11:08 + TE'],
        ['Fortified with', 'Zinc and boron'],
        ['Form', 'Suspension'],
      ],
    },
    analysis: { n: 11, p: 11, k: 8 },
    pack: { file: 'lizon', ground: '#a9d077', ink: 'dark' },
  },
  { slug: 'sweet-fruit-finisher', name: 'Sweet Fruit Finisher', crop: 'fruits' },
  { slug: 'citrus-care-mix', name: 'Citrus Care Mix', crop: 'fruits' },

  // Vegetables
  {
    slug: 'npk-00-00-50',
    name: 'N.P.K. 00:00:50',
    crop: 'vegetables',
    label: {
      kind: 'Potassium sulphate',
      facts: [
        ['Series', 'Nutriwise'],
        ['N:P:K', '00:00:50'],
        ['Material', 'Potassium sulphate'],
        ['Type', '100% water soluble mixture fertilizer'],
        ['Net weight', '1 kg'],
      ],
    },
    analysis: { n: 0, p: 0, k: 50 },
    pack: { file: 'npk-00-00-50', ground: '#f3c79c', ink: 'dark' },
  },
  {
    slug: 'npk-00-52-34',
    name: 'N.P.K. 00:52:34',
    crop: 'vegetables',
    label: {
      kind: 'Mono potassium phosphate',
      facts: [
        ['Series', 'Nutriwise'],
        ['N:P:K', '00:52:34'],
        ['Material', 'Mono potassium phosphate'],
        ['Type', '100% water soluble mixture fertilizer'],
        ['Net weight', '1 kg'],
      ],
    },
    analysis: { n: 0, p: 52, k: 34 },
    pack: { file: 'npk-00-52-34', ground: '#f4b9b2', ink: 'dark' },
  },
  { slug: 'root-crop-builder', name: 'Root Crop Builder', crop: 'vegetables' },
  { slug: 'flower-and-fruit-mix', name: 'Flower and Fruit Mix', crop: 'vegetables' },
  { slug: 'vegetable-vigour-plus', name: 'Vegetable Vigour Plus', crop: 'vegetables' },

  // Field crops
  {
    slug: 'npk-19-19-19',
    name: 'N.P.K. 19:19:19',
    crop: 'field-crops',
    label: {
      kind: 'Balanced N:P:K',
      facts: [
        ['Series', 'Nutriwise'],
        ['N:P:K', '19:19:19'],
        ['Type', '100% water soluble mixture fertilizer'],
        ['Net weight', '1 kg'],
      ],
    },
    analysis: { n: 19, p: 19, k: 19 },
    pack: { file: 'npk-19-19-19', ground: '#9fbdea', ink: 'dark' },
  },
  {
    slug: 'ultra-hd-00-52-34',
    name: 'Ultra HD 00:52:34',
    crop: 'field-crops',
    label: {
      kind: 'Mono potassium phosphate',
      facts: [
        ['Series', 'Nutriwise'],
        ['N:P:K', '00:52:34'],
        ['Material', 'Mono potassium phosphate'],
        ['Described as', 'Nano N.P.K.'],
        ['Type', '100% water soluble mixture fertilizer'],
      ],
    },
    analysis: { n: 0, p: 52, k: 34 },
    pack: { file: 'ultra-hd-00-52-34', ground: '#b5dbbf', ink: 'dark' },
  },
  { slug: 'groundnut-booster', name: 'Groundnut Booster', crop: 'field-crops' },
  { slug: 'cereal-growth-mix', name: 'Cereal Growth Mix', crop: 'field-crops' },
  { slug: 'soil-health-plus', name: 'Soil Health Plus', crop: 'field-crops' },

  // Nursery and horticulture
  {
    slug: 'real-mix',
    name: 'Real Mix',
    crop: 'nursery',
    label: {
      kind: 'Micronutrient foliar spray',
      facts: [
        ['Series', 'Nutriwise'],
        ['Contains', 'Micronutrients (Gujarat Grade-1)'],
        ['Use', 'Partially chelated foliar spray'],
        ['Form', 'Liquid fertilizer'],
        ['Net content', '1 litre'],
      ],
    },
    pack: { file: 'real-mix', ground: '#c9d9d2', ink: 'dark' },
  },
  {
    slug: 'sleek-gold',
    name: 'Sleek Gold',
    crop: 'nursery',
    label: {
      kind: 'Humic acid bio stimulant',
      facts: [
        ['Contains', 'Humic acid 51%'],
        ['Form', 'Granular (flakes)'],
        ['Type', 'Bio stimulant'],
        ['Net quantity', '1 kg'],
      ],
    },
    pack: { file: 'sleek-gold', ground: '#f4b826', ink: 'dark' },
  },
  { slug: 'nursery-growth-booster', name: 'Nursery Growth Booster', crop: 'nursery' },
  { slug: 'potting-mix-enhancer', name: 'Potting Mix Enhancer', crop: 'nursery' },
  { slug: 'sapling-vigour-mix', name: 'Sapling Vigour Mix', crop: 'nursery' },
];

export function packImage(product: Product): ImageMetadata | undefined {
  if (!product.pack) return undefined;
  const entry = packs[`../assets/packs/${product.pack.file}.webp`];
  if (!entry) throw new Error(`Missing pack photograph: ${product.pack.file}`);
  return entry.default;
}

export const byCrop = (crop: CropSlug) => products.filter((p) => p.crop === crop);

const pad = (value: number) => String(value).padStart(2, '0');
export const formatAnalysis = ({ n, p, k }: Analysis) => [n, p, k].map(pad).join(':');
