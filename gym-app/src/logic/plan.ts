import { LIBRARY } from '../data/exercises';
import { JOINT_NAMES, QUESTIONS } from '../data/questions';
import { splitFor, TEMPLATES, TINT, COOL, WARM } from '../data/workouts';
import type { AppState, CustomWorkout, Exercise, Item, Joint, Kind, Muscle, Profile, Ready, Slot, Tint } from '../types';
import { fromIso, monday } from './dates';

/* ---------- about the person ---------- */

export const exercise = (p: Profile, id: string): Exercise | undefined => LIBRARY[id] ?? p.own[id];
export const isSetUp = (p: Profile) => QUESTIONS.every((q) => q.k === 'goal' || q.k === 'days' || q.opt || p.a[q.k] != null);
export const isBlocked = (p: Profile) => (p.a.flag?.length ?? 0) > 0 && !p.a.cleared;

export interface Level {
  points: number;
  parts: [label: string, points: number, max: number][];
  returning: boolean;
  intermediate: boolean;
}
export function levelOf(p: Profile): Level {
  const { a } = p;
  const lifts = a.lifts?.length ?? 0;
  const parts: Level['parts'] = [
    ['Training history', Number(a.exp ?? 0), 3],
    ['Lifting technique', lifts > 3 ? 2 : lifts > 1 ? 1 : 0, 2],
    ['Push-up strength', Number(a.push ?? 0), 2],
    ['Pull-up strength', Number(a.pull ?? 0), 2],
  ];
  const points = parts.reduce((t, x) => t + x[1], 0);
  const returning = a.gap === 'n';
  return { points, parts, returning, intermediate: isSetUp(p) && points >= 5 && Number(a.exp) >= 1 && !returning };
}

export function weekNo(p: Profile): number {
  const w = Math.round((+monday(new Date()) - +monday(fromIso(p.start))) / 6048e5);
  return (((w % 8) + 8) % 8) + 1;
}
export function repsLeft(p: Profile, week: number): string {
  if (week === 8) return '4 or more';
  if (levelOf(p).intermediate) return week < 3 ? '3' : week < 6 ? '2' : '1–2';
  return week < 3 ? '3–4' : week < 6 ? '3' : '2';
}

/* ---------- which workout on which day ---------- */

export interface Workout {
  id: string;
  kind: Kind;
  tint: Tint;
  name: string;
  focus: string;
  muscles: string;
  why: string;
  /** Set when the person built or edited this workout. */
  custom?: CustomWorkout;
}

const PUSH: Muscle[] = ['Chest', 'Front delts', 'Side delts', 'Triceps'];
const PULL: Muscle[] = ['Back', 'Rear delts', 'Biceps'];
const LEGS: Muscle[] = ['Quads', 'Hamstrings', 'Glutes', 'Calves'];

function kindOf(muscles: Muscle[]): Kind {
  const count = (group: Muscle[]) => muscles.filter((m) => group.includes(m)).length;
  const push = count(PUSH), pull = count(PULL), legs = count(LEGS), all = push + pull + legs;
  if (!all) return 'full';
  if (push / all >= 0.75) return 'push';
  if (pull / all >= 0.75) return 'pull';
  if (legs / all >= 0.75) return 'legs';
  return legs ? 'full' : 'upper';
}

export function workoutById(p: Profile, id: string): Workout | null {
  const t = TEMPLATES[id], custom = p.custom[id];
  if (custom) {
    const muscles = custom.items.map((i) => exercise(p, i.x)?.muscle).filter((m): m is Muscle => !!m);
    const kind = kindOf(muscles), names = [...new Set(muscles)];
    return {
      id, kind, tint: TINT[kind], name: custom.name, focus: t ? 'your version' : 'your workout',
      muscles: names.length > 1 ? `${names[0]}, ${names.slice(1).join(', ').toLowerCase()}` : names[0] ?? '',
      why: 'You built this one. The app still tracks each lift and suggests your next weight.', custom,
    };
  }
  return t ? { id, kind: t.kind, tint: TINT[t.kind], name: t.name, focus: t.focus, muscles: t.muscles, why: t.why } : null;
}

export function workoutIdOn(p: Profile, day: number): string | null {
  const at = p.days.indexOf(day);
  if (at < 0) return null;
  const chosen = p.put[day];
  return chosen && (TEMPLATES[chosen] || p.custom[chosen]) ? chosen : splitFor(p.days).ids[at];
}
/** null on a rest day. */
export function workoutOn(p: Profile, day: number): Workout | null {
  const id = workoutIdOn(p, day);
  return id ? workoutById(p, id) : null;
}
export const tintOn = (p: Profile, day: number): Tint => workoutOn(p, day)?.tint ?? 'rest';
export const titleOf = (w: Workout) => `${w.name}: ${w.focus}`;

/** The next training day after this one, wrapping into next week. */
export function nextDay(p: Profile, day: number): number {
  for (let i = 1; i <= 7; i++) if (p.days.includes((day + i) % 7)) return (day + i) % 7;
  return day;
}

/* ---------- building a session ---------- */

export const irritates = (p: Profile, x: Exercise): Joint[] => x.joints.filter((j) => p.a.inj?.includes(j));
export const hasGear = (p: Profile, x: Exercise) => !p.a.miss?.includes(x.gear);
export const irritatesText = (joints: Joint[]) => `Can irritate your ${joints.map((j) => JOINT_NAMES[j]).join(' or ')}`;

const sessionTime = (p: Profile) => Number(p.a.time ?? 75);
const isShort = (p: Profile) => sessionTime(p) <= 45;
export const warmList = (p: Profile, kind: Kind) => (isShort(p) ? WARM[kind].slice(0, 3) : WARM[kind]);
export const coolList = (p: Profile, kind: Kind) => (isShort(p) ? COOL[kind].slice(0, 2) : COOL[kind]);
export const warmTime = (p: Profile) => (isShort(p) ? '5 minutes' : '8–10 minutes');
export const coolTime = (p: Profile) => (isShort(p) ? '3 minutes' : '5 minutes');

/** Rough length: warm-up and cool-down, 45 s a set plus rest, and time to set up each lift. */
export function minutes(p: Profile, items: Item[]): number {
  const perLift = levelOf(p).intermediate || isShort(p) ? 2 : 3;
  const oneSided = (x: Exercise) => (/per leg|per side|each side|each arm|one arm/i.test(x.cue) ? 1.2 : 1);
  return Math.round((isShort(p) ? 8 : 14) + perLift * items.length + 3 + items.reduce((t, e) => t + ((e.n * (45 + e.r)) / 60) * oneSided(e.x), 0));
}

/** Reps and rest for the person's goal. "both" keeps the numbers written in the workout. */
function aim(p: Profile, x: Exercise, slot: Slot, q: number, intermediate: boolean) {
  if (x.hold) return { lo: 20, hi: 45, r: slot.rest };
  let { lo, hi, rest: r } = slot;
  const loaded = x.compound && !x.bodyweight;
  if (p.goal === 'muscle' && loaded && hi <= 10) { lo = 8; hi = 12; r = Math.min(r, 120); }
  if (p.goal === 'strength' && loaded) {
    if (q === 0) { lo = intermediate ? 3 : 5; hi = intermediate ? 6 : 8; r = 180; }
    else if (hi > 8) { lo = 6; hi = 8; r = Math.max(r, 120); }
  }
  if (p.goal === 'fit') { if (!x.bodyweight) { lo = x.compound ? 10 : 12; hi = 15; } r = Math.min(r, x.compound ? 90 : 60); }
  const time = sessionTime(p), heavy = p.goal === 'strength' && q === 0;
  if (time <= 30 && !heavy) r = Math.min(r, x.compound ? 90 : 45);
  else if (time <= 45 && !heavy) r = Math.min(r, x.compound ? 120 : 60);
  return { lo, hi, r };
}

const last = <T,>(list: T[], test: (x: T) => boolean) => [...list].reverse().find(test);

function fromTemplate(p: Profile, id: string, week: number): Item[] {
  const { a } = p, slots = TEMPLATES[id].slots, { intermediate } = levelOf(p), used = new Set<string>(), out: Item[] = [];
  // Exercises to try last, because the answers say they are too hard for now.
  const hard = new Set<string>();
  if (Number(a.pull ?? 0) < 2) hard.add('pullup');
  if (Number(a.push ?? 0) < 1) hard.add('pushup');
  if (!intermediate && !a.lifts?.includes('sq')) hard.add('squat');
  if (!intermediate && !a.lifts?.includes('rd')) hard.add('rdl');
  slots.forEach((slot, q) => {
    const all = slot.options.map((o) => LIBRARY[o]);
    const fits = all.filter((x) => hasGear(p, x) && !irritates(p, x).length && !used.has(x.id));
    const ordered = [...fits.filter((x) => !hard.has(x.id)), ...fits.filter((x) => hard.has(x.id))];
    if (!ordered.length) return;
    const x = ordered.find((e) => e.id === p.swap[`${id}-${q}`]) ?? ordered[0];
    used.add(x.id);
    let n = slot.sets;
    if (!intermediate) n = week < 3 ? (q < (slots.length < 6 ? 2 : 1) ? 3 : 2) : x.compound ? Math.min(3, n) : Math.max(2, n - 1);
    else if (a.sleep === '0' && !x.compound) n = Math.max(2, n - 1);
    else if (a.time === '90' && (q === 1 || q === 2)) n++;
    out.push({ q, x, n, ...aim(p, x, slot, q, intermediate), options: all.filter((e) => e !== x) });
  });
  // Too long: take sets off small lifts first, then drop the last small lifts.
  const limit = sessionTime(p) + 4;
  while (minutes(p, out) > limit) {
    const e = last(out, (i) => i.n > 2 && !i.x.compound) ?? last(out, (i) => i.n > 2);
    if (!e) break;
    e.n--;
  }
  const fewest = isShort(p) ? 3 : 6, spare = isShort(p) ? 0 : 2;
  while (out.length > fewest && minutes(p, out) > limit + spare) out.splice(out.indexOf(last(out, (i) => !i.x.compound) ?? out[out.length - 1]), 1);
  return out;
}

function fromCustom(p: Profile, w: CustomWorkout): Item[] {
  const inUse = new Set(w.items.map((i) => i.x));
  return w.items.flatMap((i, q) => {
    const x = exercise(p, i.x);
    if (!x) return [];
    const options = Object.values(LIBRARY).filter((o) => o.muscle === x.muscle && o.compound === x.compound && !inUse.has(o.id) && hasGear(p, o) && !irritates(p, o).length).slice(0, 5);
    return [{ q, x, n: i.n, lo: i.lo, hi: i.hi, r: i.r, options }];
  });
}

export function buildWorkout(p: Profile, id: string, week = weekNo(p), ready: Ready = 'ok'): Item[] {
  const custom = p.custom[id];
  const out = custom ? fromCustom(p, custom) : TEMPLATES[id] ? fromTemplate(p, id, week) : [];
  if (week === 8) out.forEach((e) => (e.n = Math.max(1, Math.ceil(e.n / 2))));
  else if (ready !== 'ok') out.forEach((e) => (e.n = Math.min(e.n, Math.max(2, e.n - 1))));
  return out;
}
export function planFor(p: Profile, day: number, week = weekNo(p), ready: Ready = 'ok'): Item[] {
  const id = workoutIdOn(p, day);
  return id ? buildWorkout(p, id, week, ready) : [];
}

/* ---------- describing it ---------- */

export function musclesOf(x: Exercise): Muscle[] {
  if (x.id === 'lunge' || x.id === 'bss') return ['Glutes', 'Quads'];
  if (x.muscle === 'Quads' && x.compound) return ['Quads', 'Glutes'];
  if (x.muscle === 'Hamstrings' && x.compound) return ['Hamstrings', 'Glutes'];
  return [x.muscle];
}
export const unitOf = (e: Item) => (e.x.hold ? 'seconds' : 'reps');
export const range = (e: { lo: number; hi: number }) => (e.lo === e.hi ? `${e.lo}` : `${e.lo}–${e.hi}`);
export const dose = (e: Item) => `${e.n} × ${range(e)}${e.x.hold ? ' s' : ''}`;
export const about = (x: Exercise) => `${x.muscle}. ${x.compound ? 'Compound' : 'Isolation'}, ${x.kind.toLowerCase()}`;

/** Working sets per muscle over the week. */
export function weeklySets(p: Profile, week: number): Record<string, number> {
  const total: Record<string, number> = {};
  for (const day of p.days)
    for (const e of planFor(p, day, week))
      for (const m of musclesOf(e.x)) {
        if (m === 'Glutes' && e.x.muscle === 'Hamstrings') continue;
        const group = /Abs|Core/.test(m) ? 'Abs, core' : /delts/.test(m) ? 'Shoulders' : m;
        total[group] = (total[group] ?? 0) + e.n;
      }
  return total;
}

export function planNotes(p: Profile): string[] {
  const l = levelOf(p), { a } = p, notes: string[] = [];
  if (l.intermediate) {
    const sets = p.days.map((d) => planFor(p, d, 3).reduce((n, e) => n + e.n, 0)), lo = Math.min(...sets), hi = Math.max(...sets);
    notes.push(`You do ${lo === hi ? lo : `${lo}–${hi}`} hard sets a session, stopping about 3 reps short of failure in weeks 1–2.`);
  } else notes.push('Weeks 1–2 use two sets for most lifts, so technique and tendons can adapt. More sets arrive in week 3.');
  if (l.returning) notes.push('After a break, you restart on beginner volume whatever your history. Update your answers in 4–6 weeks.');
  if (!l.intermediate && a.exp === '0' && p.days.length > 4) notes.push(`${p.days.length === 6 ? 'Six' : 'Five'} days is more than a new lifter needs. If you feel run down, train three or four days for the first month. You will still grow.`);
  if (p.goal === 'muscle') notes.push('Main lifts use 8–12 reps, which suits growth and is easier on your joints than heavy sets.');
  if (p.goal === 'strength') notes.push(`The first lift each day is heavy, with ${l.intermediate ? '3–6' : '5–8'} reps and 3 minutes of rest.`);
  if (p.goal === 'fit') notes.push('Most lifts use 10–15 reps with short rests, so your heart works too.');
  if (isShort(p)) notes.push('Short sessions keep the big lifts and drop some small ones. Rests and the warm-up are shorter too.');
  if (a.inj?.length) notes.push(`Lifts that commonly irritate your ${a.inj.map((j) => JOINT_NAMES[j as Joint]).join(' and ')} are swapped out. See a physiotherapist if pain lasts over 2 weeks.`);
  if (a.sleep === '0') notes.push('Short sleep limits recovery, so extra isolation sets are removed. Aim for 7–9 hours.');
  return notes;
}

export const planText = (s: AppState, week: number, names: string[]) =>
  names.map((name, day) => {
    const w = workoutOn(s.p, day);
    if (!w) return `${name}: rest`;
    return `${name}: ${titleOf(w)}\n${planFor(s.p, day, week).map((e, n) => `${n + 1}. ${e.x.name}: ${e.n} x ${range(e).replace('–', '-')}${e.x.hold ? ' s' : ''}, rest ${e.r} s`).join('\n')}`;
  }).join('\n\n');
