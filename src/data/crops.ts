import type { PhotoKey } from './photos';

export type CropSlug = 'fruits' | 'vegetables' | 'field-crops' | 'nursery';

export interface Crop {
  slug: CropSlug;
  name: string;
  line: string;
  /** Header on the products page. */
  photo: PhotoKey;
  /** Growing in the field, on the homepage. */
  fieldPhoto: PhotoKey;
  /** Tint used for products whose pack photograph has not arrived yet. */
  tint: string;
}

export const crops: Crop[] = [
  { slug: 'fruits', name: 'Fruits', line: 'Orchards and fruiting plants', photo: 'fruit-market', fieldPhoto: 'mangoes', tint: '#fbe0c8' },
  { slug: 'vegetables', name: 'Vegetables', line: 'Leafy, root and fruiting vegetables', photo: 'vegetable-harvest', fieldPhoto: 'drip-rows', tint: '#dcebc9' },
  { slug: 'field-crops', name: 'Field crops', line: 'Open-field crops in every season', photo: 'ploughing', fieldPhoto: 'cotton-field', tint: '#f6e7b4' },
  { slug: 'nursery', name: 'Nursery and horticulture', line: 'Seedlings, saplings and young plants', photo: 'nursery-benches', fieldPhoto: 'greenhouse', tint: '#cfe6e1' },
];

export const cropBySlug = (slug: CropSlug) => crops.find((c) => c.slug === slug)!;
