// Saved data comes from a phone's storage or a file someone picked, so nothing in it is trusted:
// only known shapes are kept. This is also where data from version 1 is brought up to date.
import { LIBRARY } from '../data/exercises';
import { QUESTIONS } from '../data/questions';
import { CLASSIC, TEMPLATES } from '../data/workouts';
import type { AppState, CustomWorkout, Exercise, Gear, Goal, Muscle, Profile, Session, Tint } from '../types';
import { iso, monday } from './dates';
import { toNumber } from './log';

export const MUSCLES: Muscle[] = ['Chest', 'Front delts', 'Side delts', 'Rear delts', 'Triceps', 'Biceps', 'Back', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Core'];
export const KINDS: [gear: Gear, kind: string, label: string][] = [['db', 'Free weight', 'Dumbbell'], ['bar', 'Free weight', 'Barbell'], ['cab', 'Cable machine', 'Cable'], ['mac', 'Machine', 'Machine'], ['bw', 'Bodyweight', 'Bodyweight']];
export const LIMITS = { name: 24, exercise: 40, items: 12, sets: 8, reps: 60, seconds: 300, rest: 300 };

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {});
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const between = (v: unknown, lo: number, hi: number, or: number) => {
  const n = toNumber(v);
  return n == null ? or : Math.min(hi, Math.max(lo, Math.round(n)));
};
const OWN = /^own-[a-z0-9]{1,24}$/, DATE = /^\d{4}-\d\d-\d\d$/;

export const ownExercise = (id: string, name: string, muscle: Muscle, gear: Gear, compound: boolean, hold: boolean): Exercise => {
  const kind = (KINDS.find((k) => k[0] === gear) ?? KINDS[0])[1];
  return { id, name, muscle, compound, kind, gear, joints: [], cue: '', avoid: '', hold, bodyweight: kind === 'Bodyweight' };
};

export const blankProfile = (): Profile => ({
  a: {}, goal: 'both', days: [0, 1, 3, 4], put: {}, unit: 'kg', bw: null, start: iso(monday(new Date())), swap: {}, custom: {}, own: {}, u: 0,
});
export const blankState = (): AppState => ({ p: blankProfile(), s: {} });

export const cleanDays = (v: unknown): number[] | null => {
  if (!Array.isArray(v)) return null;
  const days = [...new Set(v)].filter((d): d is number => Number.isInteger(d) && d >= 0 && d < 7).sort((a, b) => a - b);
  return days.length >= 2 && days.length <= 6 ? days : null;
};

function cleanProfile(raw: unknown): Profile {
  const p = blankProfile();
  if (!raw || typeof raw !== 'object') return p;
  const o = obj(raw), a = obj(o.a);
  for (const q of QUESTIONS) {
    if (q.k === 'goal' || q.k === 'days') continue;
    const v = a[q.k], ok = (x: unknown) => q.o.some((z) => z[0] === x);
    if (q.multi) { if (Array.isArray(v)) Object.assign(p.a, { [q.k]: v.filter(ok) }); }
    else if (ok(v)) Object.assign(p.a, { [q.k]: v });
  }
  p.a.cleared = !!a.cleared;
  if (['both', 'muscle', 'strength', 'fit'].includes(o.goal as string)) p.goal = o.goal as Goal;
  // Version 1 had no choice of days: it was always Monday to Saturday.
  p.days = cleanDays(o.days) ?? [0, 1, 2, 3, 4, 5];
  p.unit = o.unit === 'lb' ? 'lb' : 'kg';
  p.bw = toNumber(o.bw);
  if (typeof o.start === 'string' && DATE.test(o.start)) p.start = o.start;
  for (const [id, v] of Object.entries(obj(o.own))) {
    const x = obj(v), name = text(x.name, LIMITS.exercise);
    if (!OWN.test(id) || !name || !MUSCLES.includes(x.muscle as Muscle)) continue;
    p.own[id] = ownExercise(id, name, x.muscle as Muscle, x.gear as Gear, !!x.compound, !!x.hold);
    if (x.gone) p.own[id].gone = true;
  }
  for (const [id, v] of Object.entries(obj(o.custom))) {
    const w = obj(v), seen = new Set<string>();
    if (!TEMPLATES[id] && !OWN.test(id)) continue;
    const items = (Array.isArray(w.items) ? w.items : []).flatMap((i) => {
      const e = obj(i), x = String(e.x), known = LIBRARY[x] ?? p.own[x];
      if (!known || known.gone || seen.has(x)) return [];
      seen.add(x);
      const max = known.hold ? LIMITS.seconds : LIMITS.reps, lo = between(e.lo, 1, max, 8);
      return [{ x, n: between(e.n, 1, LIMITS.sets, 3), lo, hi: between(e.hi, lo, max, Math.max(lo, 12)), r: between(e.r, 0, LIMITS.rest, 90) }];
    }).slice(0, LIMITS.items);
    if (items.length) p.custom[id] = { id, name: text(w.name, LIMITS.name) || TEMPLATES[id]?.name || 'My workout', items } satisfies CustomWorkout;
  }
  for (const [day, id] of Object.entries(obj(o.put))) if (/^[0-6]$/.test(day) && typeof id === 'string' && (TEMPLATES[id] || p.custom[id])) p.put[day] = id;
  for (const [key, x] of Object.entries(obj(o.swap))) {
    if (typeof x !== 'string' || !LIBRARY[x]) continue;
    const old = /^([0-5])-(\d)$/.exec(key); // version 1 used the day number
    const now = old ? `${CLASSIC[Number(old[1])]}-${old[2]}` : key;
    if (TEMPLATES[now.split('-')[0]] && /^[a-zA-Z]+-\d$/.test(now)) p.swap[now] = x;
  }
  p.u = toNumber(o.u) ?? 0;
  return p;
}

function cleanSession(raw: unknown, p: Profile): Session | null {
  const o = obj(raw), id = String(o.id);
  if (!/^\d{4}-\d\d-\d\d-[0-6]$/.test(id)) return null;
  const known = (k: string) => !!(LIBRARY[k] ?? p.own[k]);
  const t: Session = { id, d: id.slice(0, 10), day: Number(id.slice(11)), wk: between(o.wk, 1, 8, 1), ready: o.ready === 'sore' || o.ready === 'pain' ? o.ready : 'ok', sets: {}, rir: {}, u: toNumber(o.u) ?? 0 };
  if (o.del) t.del = true;
  if (text(o.name, 80)) t.name = text(o.name, 80);
  if (['push', 'pull', 'legs', 'full'].includes(o.tint as string)) t.tint = o.tint as Tint;
  for (const [k, rows] of Object.entries(obj(o.sets)))
    if (known(k) && Array.isArray(rows)) t.sets[k] = rows.slice(0, LIMITS.sets).map((r) => ({ w: toNumber(obj(r).w), r: toNumber(obj(r).r), done: !!obj(r).done }));
  for (const [k, v] of Object.entries(obj(o.rir))) { const n = toNumber(v); if (known(k) && n != null) t.rir[k] = n; }
  return t;
}

export function cleanState(raw: unknown): AppState {
  const o = obj(raw), state: AppState = { p: cleanProfile(o.p), s: {} };
  for (const v of Object.values(obj(o.s))) { const t = cleanSession(v, state.p); if (t) state.s[t.id] = t; }
  return state;
}

/* ---------- backup file ---------- */

export const backupText = (s: AppState) => JSON.stringify({ app: 'gym-coach', version: 2, saved: new Date().toISOString(), data: s });

/** Reads a backup file. Returns null if it is not one. */
export function readBackup(file: string): AppState | null {
  try {
    const o = obj(JSON.parse(file));
    return o.app === 'gym-coach' && o.data && typeof o.data === 'object' ? cleanState(o.data) : null;
  } catch { return null; }
}
/** Adds the workouts in a backup to this phone. Settings here stay; the newer copy of a workout wins. */
export function mergeBackup(now: AppState, file: AppState): AppState {
  const s = { ...now.s };
  for (const t of Object.values(file.s)) if (!s[t.id] || t.u > s[t.id].u) s[t.id] = t;
  return { p: { ...now.p, own: { ...file.p.own, ...now.p.own }, custom: { ...file.p.custom, ...now.p.custom } }, s };
}
