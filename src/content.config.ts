import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    topic: z.string(),
    photo: z.string(),
    date: z.coerce.date(),
    order: z.number(),
    sources: z.array(z.object({ title: z.string(), url: z.url() })),
  }),
});

export const collections = { notes };
