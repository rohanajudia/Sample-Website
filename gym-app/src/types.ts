export type Joint = 's' | 'e' | 'b' | 'k' | 'h';
export type Gear = 'bar' | 'db' | 'cab' | 'mac' | 'leg' | 'bw' | 'pub';
export type Muscle =
  | 'Chest' | 'Front delts' | 'Side delts' | 'Rear delts' | 'Triceps' | 'Biceps' | 'Back'
  | 'Quads' | 'Hamstrings' | 'Glutes' | 'Calves' | 'Abs' | 'Core';

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  compound: boolean;
  kind: string;
  gear: Gear;
  joints: Joint[];
  cue: string;
  avoid: string;
  /** Measured in seconds instead of reps. */
  hold: boolean;
  bodyweight: boolean;
  /** An exercise the person deleted. Kept so old workouts can still show its name. */
  gone?: boolean;
}

export type Kind = 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'full';
/** CSS class that sets the colour of a day. */
export type Tint = 'push' | 'pull' | 'legs' | 'full' | 'rest';

export interface Slot {
  options: string[];
  sets: number;
  lo: number;
  hi: number;
  rest: number;
}

export interface Template {
  id: string;
  kind: Kind;
  name: string;
  focus: string;
  muscles: string;
  why: string;
  slots: Slot[];
}

/** One exercise in a workout the person built or edited. */
export interface CustomItem {
  x: string;
  n: number;
  lo: number;
  hi: number;
  r: number;
}
export interface CustomWorkout {
  id: string;
  name: string;
  items: CustomItem[];
}

/** One exercise in a finished plan, ready to train. */
export interface Item {
  /** Position in the workout, used to swap exercises. */
  q: number;
  x: Exercise;
  n: number;
  lo: number;
  hi: number;
  r: number;
  options: Exercise[];
}

export type Goal = 'both' | 'muscle' | 'strength' | 'fit';
export type Unit = 'kg' | 'lb';
export type Ready = 'ok' | 'sore' | 'pain';

export interface Answers {
  exp?: string;
  gap?: string;
  lifts?: string[];
  push?: string;
  pull?: string;
  inj?: string[];
  flag?: string[];
  miss?: string[];
  time?: string;
  sleep?: string;
  cleared?: boolean;
}

export interface Profile {
  a: Answers;
  goal: Goal;
  /** Training days, 0 is Monday. Always 2 to 6 of them. */
  days: number[];
  /** Workouts the person moved to a day themselves, by day. */
  put: Record<string, string>;
  unit: Unit;
  bw: number | null;
  /** Monday of week 1 of the 8-week block. */
  start: string;
  /** Chosen alternatives, by "workout-position". */
  swap: Record<string, string>;
  custom: Record<string, CustomWorkout>;
  own: Record<string, Exercise>;
  /** When this last changed. Newer wins when two copies are merged. */
  u: number;
}

export interface SetRow {
  w: number | null;
  r: number | null;
  done: boolean;
}
export interface Session {
  id: string;
  d: string;
  day: number;
  wk: number;
  ready: Ready;
  sets: Record<string, SetRow[]>;
  rir: Record<string, number>;
  /** Name and colour of the workout on the day it was logged. Older sessions have none. */
  name?: string;
  tint?: Tint;
  del?: boolean;
  u: number;
}

export interface AppState {
  p: Profile;
  s: Record<string, Session>;
}
