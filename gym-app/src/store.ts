// All app data and screen state. Screens read it with useApp() and useUi(), and change it with the functions below.
// Saving goes through `storage`, so an online account can be added later by writing a second one.
import { useSyncExternalStore } from 'react';
import { iso, today } from './logic/dates';
import { newSession, sessionOn } from './logic/log';
import { isSetUp } from './logic/plan';
import { cleanState } from './logic/saved';
import { blankState } from './logic/saved';
import type { AppState, Profile, Session } from './types';

const KEY = 'sixday-coach-1'; // unchanged since version 1, so saved workouts carry over
const UI_KEY = `${KEY}-ui`;

function store<T>(value: T) {
  const listeners = new Set<() => void>();
  const get = () => value;
  return {
    get,
    set(next: T) { value = next; listeners.forEach((l) => l()); },
    use: () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, get),
  };
}
const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

const storage = {
  load: (): AppState => { const raw = read(KEY); return raw ? cleanState(raw) : blankState(); },
  save: (s: AppState) => write(KEY, s),
};

/* ---------- saved data ---------- */

let warned = false;
const app = store<AppState>(storage.load());
export const useApp = app.use;
export const getApp = app.get;
export function replaceApp(next: AppState) {
  app.set(next);
  if (storage.save(next)) warned = false;
  else if (!warned) { warned = true; toast('Not saved. This phone’s storage is full or blocked.'); }
}
export function editProfile(change: (p: Profile) => void) {
  const now = app.get(), p = structuredClone(now.p);
  change(p);
  p.u = Math.max(Date.now(), now.p.u + 1);
  replaceApp({ ...now, p });
}
function putSession(t: Session) {
  const now = app.get();
  t.u = Math.max(Date.now(), t.u + 1);
  replaceApp({ ...now, s: { ...now.s, [t.id]: t } });
}
/** Changes this week's session for a day, starting one if needed. */
export function editSession(day: number, change: (t: Session) => void) {
  const now = app.get(), t = structuredClone(sessionOn(now, day) ?? newSession(now, day));
  change(t);
  putSession(t);
}
export function deleteSession(t: Session) {
  putSession({ ...t, sets: {}, rir: {}, del: true });
  toast('Workout deleted', { label: 'Undo', run: () => putSession({ ...t, u: app.get().s[t.id].u }) });
}
// Another tab changed the data.
addEventListener('storage', (e) => { if (e.key === KEY) app.set(storage.load()); });

/* ---------- screen state ---------- */

export type View = 'assess' | 'train' | 'week' | 'progress' | 'guide' | 'workout' | 'edit';
const VIEWS: View[] = ['assess', 'train', 'week', 'progress', 'guide', 'workout', 'edit'];

export interface Rest { end: number; len: number; best?: boolean }
export interface Draft { w: number | null; r: number | null }
/** The workout being done. i is -1 for the warm-up, then each exercise, then the cool-down and the summary. */
export interface Work {
  day: number;
  i: number;
  edit: number | null;
  rest: Rest | null;
  d: Record<string, Draft>;
  t: { w?: number[]; c?: number[] };
}
export interface Ui {
  view: View;
  /** The chosen day, 0 is Monday. */
  sel: number;
  work: Work | null;
  /** The setup question on screen, or null. */
  step: number | null;
  editing: boolean;
  welcomed: boolean;
  /** The workout open in the editor. `day` is where a new workout goes. */
  edit: { id: string; day: number; back: View } | null;
}
export interface ToastState { text: string; action?: { label: string; run: () => void } }

function firstUi(): Ui {
  const base: Ui = { view: 'train', sel: today(), work: null, step: null, editing: false, welcomed: false, edit: null };
  const saved = read(UI_KEY) as { d?: string; W?: Work } | null, w = saved?.W;
  if (saved?.d === iso(new Date()) && w && Number.isInteger(w.day) && w.day >= 0 && w.day < 7 && Number.isInteger(w.i) && w.d && w.t) {
    base.work = { day: w.day, i: w.i, edit: w.edit ?? null, rest: w.rest ?? null, d: w.d, t: w.t };
    if (location.hash === '#workout') base.sel = w.day;
  }
  return base;
}
const ui = store<Ui>(firstUi());
export const useUi = ui.use;
export const getUi = ui.get;
export function setUi(change: Partial<Ui>) {
  ui.set({ ...ui.get(), ...change });
  if ('work' in change) write(UI_KEY, { d: iso(new Date()), W: ui.get().work });
}
export const setWork = (change: Partial<Work>) => { const { work } = ui.get(); if (work) setUi({ work: { ...work, ...change } }); };

const toastStore = store<ToastState | null>(null);
export const useToast = toastStore.use;
let toastTimer = 0;
export function toast(text: string, action?: ToastState['action']) {
  toastStore.set({ text, action });
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastStore.set(null), 6000);
}
export const hideToast = () => toastStore.set(null);

/* ---------- moving between screens ---------- */

export function route() {
  const { p } = app.get(), was = ui.get(), asked = location.hash.slice(1) as View;
  let view: View = VIEWS.includes(asked) ? asked : isSetUp(p) ? 'train' : 'assess';
  if (view === 'edit' && !was.edit) view = 'week';
  const next: Partial<Ui> = { view };
  if (view === 'assess') { if (!isSetUp(p) && was.step == null) next.step = 0; } else Object.assign(next, { step: null, editing: false });
  if (view !== 'edit') next.edit = null;
  setUi(next);
  if (was.view !== view) scrollTo(0, 0);
}
export function go(view: View) {
  if (location.hash === `#${view}`) { route(); scrollTo(0, 0); } else location.hash = view;
}
/** Moves keyboard focus once the screen has updated. */
export const focusOn = (selector: string) => void setTimeout(() => document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
