import { describe, expect, test } from 'vitest';
import { CLASSIC, splitFor } from '../src/data/workouts';
import { buildWorkout, minutes, musclesOf, planFor, workoutOn } from '../src/logic/plan';
import { cleanState } from '../src/logic/saved';
import type { Goal, Profile } from '../src/types';
import version1 from './version1-plans.json';

const strong = { exp: '3', gap: 'y', lifts: ['sq', 'bp', 'rd', 'ro'], push: '2', pull: '2', inj: [], flag: [], miss: [], time: '75', sleep: '2' };
const profile = (o: Record<string, unknown>): Profile => cleanState({ p: { a: strong, start: '2026-12-07', ...o } }).p;

test('the six-day plan is the same as in version 1', () => {
  for (const { a, plans } of version1) {
    const p = profile({ a, swap: { '0-1': 'incsmith' } });
    [1, 4, 8].forEach((week, w) => CLASSIC.forEach((id, d) => {
      expect(buildWorkout(p, id, week).map((e) => `${e.x.id} ${e.n}x${e.lo}-${e.hi} r${e.r}`).join(', ')).toBe(plans[w][d]);
    }));
  }
});

const everyWeek = Array.from({ length: 128 }, (_, n) => [0, 1, 2, 3, 4, 5, 6].filter((d) => n & (1 << d))).filter((d) => d.length > 1 && d.length < 7);
describe('any choice of days', () => {
  test('gives each day a workout and leaves the rest free', () => {
    for (const days of everyWeek) {
      const p = profile({ days });
      expect(splitFor(days).ids).toHaveLength(days.length);
      for (let d = 0; d < 7; d++) expect(!!workoutOn(p, d)).toBe(days.includes(d));
    }
  });
  test('never leads with the same muscle two days in a row', () => {
    for (const days of everyWeek) {
      const p = profile({ days });
      for (const d of days) if (days.includes((d + 1) % 7)) {
        const heavy = (day: number) => planFor(p, day, 4).filter((e) => e.x.compound && e.x.muscle !== 'Abs').map((e) => musclesOf(e.x)[0]);
        expect(heavy(d).filter((m) => heavy((d + 1) % 7).includes(m)), `days ${days}, day ${d}`).toEqual([]);
      }
    }
  });
  test('trains every large muscle', () => {
    for (const days of everyWeek) {
      const p = profile({ days }), worked = new Set(days.flatMap((d) => planFor(p, d, 4).flatMap((e) => musclesOf(e.x))));
      for (const m of ['Chest', 'Back', 'Quads', 'Hamstrings', 'Glutes']) expect(worked, `${m} on ${days}`).toContain(m);
    }
  });
});

test('sessions fit the time for every goal and level', () => {
  for (const days of [[0, 3], [1, 2], [0, 2, 4], [0, 1, 2], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]])
    for (const goal of ['both', 'muscle', 'strength', 'fit'] as Goal[])
      for (const time of ['30', '45', '60', '75', '90'])
        for (const exp of ['0', '3']) {
          const p = profile({ days, goal, a: { ...strong, time, exp, ...(exp === '0' && { lifts: [], push: '0', pull: '0' }) } });
          for (const d of days) for (const week of [1, 4, 7]) {
            const items = planFor(p, d, week);
            expect(items.length).toBeGreaterThanOrEqual(3);
            expect(minutes(p, items), `${days} ${goal} ${time} ${exp}`).toBeLessThanOrEqual(Number(time) + 8);
          }
        }
});

test('goals change reps, not the exercises', () => {
  const of = (goal: Goal) => planFor(profile({ goal }), 0, 4);
  expect(of('strength')[0]).toMatchObject({ lo: 3, hi: 6, r: 180 });
  expect(of('muscle')[0]).toMatchObject({ lo: 8, hi: 12 });
  expect(of('fit')[0]).toMatchObject({ lo: 10, hi: 15 });
  expect(of('fit').map((e) => e.x.id)).toEqual(of('both').map((e) => e.x.id));
});

test('your own workout is used as written, and halved in the deload week', () => {
  const custom = { 'own-a': { name: 'Arms', items: [{ x: 'dbcurl', n: 4, lo: 8, hi: 12, r: 60 }, { x: 'own-z', n: 3, lo: 10, hi: 10, r: 45 }] } };
  const own = { 'own-z': { name: 'Band curl', muscle: 'Biceps', gear: 'bw', compound: false } };
  const p = profile({ days: [2, 5], custom, own, put: { 5: 'own-a' } });
  expect(workoutOn(p, 5)).toMatchObject({ name: 'Arms', tint: 'pull' });
  expect(planFor(p, 5, 4).map((e) => [e.x.name, e.n])).toEqual([['Dumbbell curl', 4], ['Band curl', 3]]);
  expect(planFor(p, 5, 8).map((e) => e.n)).toEqual([2, 2]);
});
