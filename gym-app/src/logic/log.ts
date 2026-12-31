import type { AppState, Exercise, Item, Session, SetRow, Tint, Unit } from '../types';
import { CLASSIC, TEMPLATES, TINT } from '../data/workouts';
import { LIBRARY } from '../data/exercises';
import { fromIso, iso, monday, thisWeek } from './dates';
import { planFor, repsLeft, titleOf, weekNo, workoutOn } from './plan';

/* ---------- units ---------- */

export const LB = 2.2046226;
export const toNumber = (v: unknown): number | null => (v === '' || v == null || !isFinite(Number(v)) || Number(v) < 0 ? null : Number(v));
export const show = (kg: number | null, unit: Unit) => (kg == null ? '' : String(Math.round((unit === 'lb' ? kg * LB : kg) * 10) / 10));
export const toKg = (text: string, unit: Unit) => {
  const v = toNumber(text);
  return v == null ? null : unit === 'lb' ? v / LB : v;
};
const roundTo = (kg: number, step: number, unit: Unit) => (unit === 'lb' ? (Math.round((kg * LB) / step) * step) / LB : Math.round(kg / step) * step);

/* ---------- reading the log ---------- */

export const live = (s: AppState) => Object.values(s.s).filter((t) => !t.del);
export const inWeek = (t: Session) => iso(monday(fromIso(t.d))) === thisWeek();
/** This week's session for a day of the plan. */
export const sessionOn = (s: AppState, day: number): Session | undefined =>
  live(s).filter((t) => t.day === day && inWeek(t)).sort((a, b) => (b.d < a.d ? -1 : 1))[0];

type DoneSet = SetRow & { r: number };
export const doneSets = (t: Session | undefined, id: string) => (t?.sets[id] ?? []).filter((r): r is DoneSet => !!r?.done && !!r.r);
export const countSets = (t: Session) => Object.keys(t.sets).reduce((n, k) => n + doneSets(t, k).length, 0);
export const history = (s: AppState, id: string) => live(s).filter((t) => doneSets(t, id).length).sort((a, b) => (a.d < b.d ? -1 : 1));
export const planOn = (s: AppState, day: number): Item[] => planFor(s.p, day, weekNo(s.p), sessionOn(s, day)?.ready ?? 'ok');
export const doneCount = (s: AppState, day: number, e: Item) => doneSets(sessionOn(s, day), e.x.id).length;
/** The first set still to do, or -1. */
export function nextSet(s: AppState, day: number, e: Item): number {
  const rows = sessionOn(s, day)?.sets[e.x.id] ?? [];
  for (let i = 0; i < e.n; i++) if (!rows[i]?.done) return i;
  return -1;
}

export function newSession(s: AppState, day: number): Session {
  const d = iso(new Date()), w = workoutOn(s.p, day);
  return { id: `${d}-${day}`, d, day, wk: weekNo(s.p), ready: 'ok', sets: {}, rir: {}, u: 0, ...(w && { name: titleOf(w), tint: w.tint }) };
}
/** Older sessions did not store a name: they always followed the fixed six-day week. */
export const sessionName = (t: Session) => t.name ?? titleOf({ ...TEMPLATES[CLASSIC[t.day] ?? 'pushA'], tint: 'push' });
export const sessionTint = (t: Session): Tint => t.tint ?? TINT[TEMPLATES[CLASSIC[t.day] ?? 'pushA'].kind];

/* ---------- next target ---------- */

export interface Target {
  w: number | null;
  r: number;
  why: string;
}
/** Weight in kg and reps to aim for, worked out from the last session, with the reason. */
export function target(s: AppState, day: number, e: Item): Target {
  const { unit } = s.p, week = weekNo(s.p), now = sessionOn(s, day), id = e.x.id, h = history(s, id).filter((t) => t !== now && t.wk !== 8);
  if (!h.length)
    return { w: null, r: e.lo, why: e.x.bodyweight ? `First time: stop with ${repsLeft(s.p, week)} good ${e.x.hold ? 'seconds' : 'reps'} left.` : `First time: pick a weight you could lift about ${e.hi + 3} times, then stop at ${e.hi}.` };
  const t = h[h.length - 1], d = doneSets(t, id), lbs = unit === 'lb';
  const top = Math.max(...d.map((r) => r.w ?? 0)), fewest = Math.min(...d.map((r) => r.r));
  const allTop = d.length >= 2 && d.every((r) => r.r >= e.hi), below = (x: Session) => doneSets(x, id).every((r) => r.r < e.lo);
  const bigLeg = /Quads|Ham|Glutes/.test(e.x.muscle) && e.x.compound;
  const add = bigLeg ? (lbs ? 10 : 5) : e.x.compound ? (lbs ? 5 : 2.5) : lbs ? 2.5 : 1, step = lbs ? 2.5 : 0.5;
  const last = `Last time: ${top ? `${show(top, unit)} ${unit} × ` : ''}${d.map((r) => r.r).join(', ')}. `, down = roundTo(top * 0.9, step, unit), lighter = top ? down : null;
  if (t.ready === 'pain') return { w: lighter, r: e.lo, why: `${last}You reported pain, so go lighter or swap, and stop if it returns.` };
  if (week === 8) return { w: lighter, r: e.lo, why: last + (top ? `Deload: use about ${show(down, unit)} ${unit}.` : 'Deload: stop well short of failure.') };
  if (allTop && t.rir?.[id] !== 0) {
    if (!top) return { w: null, r: e.x.hold ? e.hi + 5 : e.hi, why: last + (e.x.hold ? 'Add 5 seconds, or use a harder version.' : 'Add a little weight, or use a harder version.') };
    const up = roundTo(top + (lbs ? add / LB : add), step, unit);
    return { w: up, r: e.lo, why: `${last}Every set hit the top, so go up to ${show(up, unit)} ${unit}, or the next step your gym has.` };
  }
  if (h.length > 1 && below(t) && below(h[h.length - 2]))
    return { w: lighter, r: e.lo, why: last + (top ? `Below range twice, so drop to ${show(down, unit)} ${unit} and rebuild.` : 'Below range twice, so use an easier version and rebuild.') };
  return { w: top || null, r: Math.min(e.hi, fewest + 1), why: `${last}${top ? 'Same weight. ' : ''}Try to beat it by ${e.x.hold ? 'a few seconds' : 'one rep'}.` };
}

/* ---------- progress ---------- */

/** Estimated one-rep max. */
export const oneRep = (r: { w: number | null; r: number }) => (r.w ?? 0) * (1 + r.r / 30);
export const scoreOf = (x: Exercise, r: { w: number | null; r: number }) => (x.bodyweight && !r.w ? r.r / 1000 : oneRep(r));
export const volume = (t: Session) => Object.keys(t.sets).reduce((n, k) => n + doneSets(t, k).reduce((c, r) => c + (r.w ?? 0) * r.r, 0), 0);

export function trend(s: AppState, id: string) {
  const h = history(s, id), loaded = h.some((t) => doneSets(t, id).some((r) => (r.w ?? 0) > 0));
  return { loaded, points: h.map((t) => ({ d: t.d, v: Math.max(...doneSets(t, id).map((r) => (loaded ? oneRep(r) * (s.p.unit === 'lb' ? LB : 1) : r.r))) })) };
}
export function isStalled(s: AppState, id: string): boolean {
  const { points } = trend(s, id);
  if (points.length < 4) return false;
  const best = Math.max(...points.slice(0, -3).map((x) => x.v));
  return points.slice(-3).every((x) => x.v <= best * 1.001);
}

export const streakGoal = (s: AppState) => Math.min(3, s.p.days.length);
/** Weeks in a row with enough different workouts. The current week can only add to it. */
export function streak(s: AppState): number {
  const weeks: Record<string, Set<number>> = {};
  for (const t of live(s)) if (countSets(t)) (weeks[iso(monday(fromIso(t.d)))] ??= new Set()).add(t.day);
  const m = monday(new Date()), enough = () => (weeks[iso(m)]?.size ?? 0) >= streakGoal(s);
  let n = enough() ? 1 : 0;
  m.setDate(m.getDate() - 7);
  while (enough()) { n++; m.setDate(m.getDate() - 7); }
  return n;
}
export const knownExercise = (s: AppState, id: string): Exercise | undefined => LIBRARY[id] ?? s.p.own[id];
