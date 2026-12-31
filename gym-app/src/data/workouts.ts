import type { Kind, Slot, Template, Tint } from '../types';

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const shortDay = (i: number) => DAY_NAMES[i].slice(0, 3);

export const TINT: Record<Kind, Tint> = { push: 'push', pull: 'pull', legs: 'legs', upper: 'push', lower: 'legs', full: 'full' };

/** Exercises in order of preference, then sets, rep range and rest in seconds. */
const s = (options: string, sets: number, lo: number, hi: number, rest: number): Slot => ({ options: options.split(' '), sets, lo, hi, rest });

const LIST: Template[] = [
  {
    id: 'pushA', kind: 'push', name: 'Push A', focus: 'chest focus', muscles: 'Chest, side delts, triceps, abs',
    why: 'Chest goes first, so the heaviest press gets your freshest effort. Triceps already help on every press, so they finish here and then rest until your next pressing day.',
    slots: [s('bench dbbench mpress', 4, 6, 8, 150), s('incdb incsmith mpress floor', 3, 8, 10, 120), s('cfly pecdeck squeeze', 3, 12, 15, 75), s('latdb latcab latmac', 3, 12, 15, 60), s('pushdown skull kick', 3, 10, 12, 75), s('ccrunch macrunch rcrunch', 3, 12, 15, 60)],
  },
  {
    id: 'pullA', kind: 'pull', name: 'Pull A', focus: 'back width', muscles: 'Back, rear delts, biceps',
    why: 'Pulling muscles do almost nothing on a push day, so they are fresh while the pressing muscles recover. Every row here is supported or seated, which saves your lower back for leg day.',
    slots: [s('pullup pulldown asspull onearm', 3, 6, 10, 120), s('cabrow macrow onearm', 3, 8, 10, 120), s('sapd macpull pullover', 2, 12, 15, 75), s('revpec rearraise facepull', 3, 12, 15, 60), s('ezcurl dbcurl cabcurl', 3, 8, 12, 75), s('hammer ropeham cross', 2, 10, 12, 60)],
  },
  {
    id: 'legsA', kind: 'legs', name: 'Legs A', focus: 'quad focus', muscles: 'Quads, hamstrings, calves',
    why: 'Leg work gives your whole upper body a day off. Quads lead here, and Legs B leads with hamstrings and glutes, so neither half gets its heaviest work twice.',
    slots: [s('squat legpress hack goblet', 4, 6, 8, 180), s('legpress hack stepup', 3, 10, 12, 120), s('legext cyclist wallsit', 3, 12, 15, 75), s('securl lycurl slider', 3, 10, 12, 75), s('stcalf lpcalf slcalf', 4, 8, 12, 60)],
  },
  {
    id: 'pushB', kind: 'push', name: 'Push B', focus: 'shoulder focus', muscles: 'Shoulders, chest, triceps, abs',
    why: 'Shoulders move to first place because they came after chest last time. The chest work is lighter with higher reps.',
    slots: [s('dbohp macohp landmine kneelpress', 4, 6, 10, 120), s('mpress dbbench floor', 3, 8, 12, 120), s('latcab latdb latmac', 3, 12, 15, 60), s('pushup incpush', 2, 8, 20, 75), s('ohcab ohdb pushdown kick', 3, 10, 12, 75), s('hkr capt rcrunch', 3, 8, 15, 60)],
  },
  {
    id: 'pullB', kind: 'pull', name: 'Pull B', focus: 'back thickness', muscles: 'Back, rear delts, biceps',
    why: 'Rows lead this time, and they are chest-supported so your lower back is ready for the hip hinge on your next leg day.',
    slots: [s('csrow macrow onearm', 4, 8, 10, 120), s('npulldown asspull onearm', 3, 8, 12, 120), s('facepull rearraise revpec', 3, 12, 15, 60), s('incurl dbcurl cabcurl', 3, 10, 12, 75), s('preacher conc cabcurl', 2, 12, 15, 60)],
  },
  {
    id: 'legsB', kind: 'legs', name: 'Legs B', focus: 'glute and hamstring focus', muscles: 'Hamstrings, glutes, quads, calves, core',
    why: 'The most tiring hinge leads this session, when you are freshest. Lunges and curls then finish the same muscles with less load on your back.',
    slots: [s('rdl dbrdl cabpull longbridge', 4, 8, 10, 150), s('thrust macthrust slbridge', 3, 8, 12, 120), s('lunge bss stepup', 2, 10, 12, 90), s('lycurl ballcurl slider', 3, 10, 12, 75), s('secalf dbseat lpcalf', 4, 12, 15, 60), s('pallof deadbug sideplank', 2, 10, 12, 45)],
  },
  {
    id: 'upperA', kind: 'upper', name: 'Upper A', focus: 'chest and back', muscles: 'Chest, back, side delts, arms',
    why: 'Presses and rows alternate, so one side rests while the other works. Arms come last because they already help on every press and row.',
    slots: [s('bench dbbench mpress', 4, 6, 8, 150), s('cabrow macrow onearm', 4, 8, 10, 120), s('incdb incsmith mpress floor', 3, 8, 10, 120), s('pulldown npulldown asspull onearm', 3, 8, 12, 120), s('latdb latcab latmac', 3, 12, 15, 60), s('pushdown skull kick', 2, 10, 12, 60), s('ezcurl dbcurl cabcurl', 2, 8, 12, 60)],
  },
  {
    id: 'lowerA', kind: 'lower', name: 'Lower A', focus: 'quad focus', muscles: 'Quads, hamstrings, calves, abs',
    why: 'Quads lead here, and the other leg day leads with hamstrings and glutes. Abs come last, so your trunk is fresh for squats.',
    slots: [s('squat legpress hack goblet', 4, 6, 8, 180), s('legpress hack stepup', 3, 10, 12, 120), s('securl lycurl slider', 3, 10, 12, 75), s('stcalf lpcalf slcalf', 4, 8, 12, 60), s('ccrunch macrunch rcrunch', 3, 12, 15, 60)],
  },
  {
    id: 'upperB', kind: 'upper', name: 'Upper B', focus: 'shoulders and back', muscles: 'Shoulders, back, chest, arms',
    why: 'The overhead press and vertical pull lead this time, because they came later or not at all in Upper A.',
    slots: [s('dbohp macohp landmine kneelpress', 4, 6, 10, 120), s('pullup pulldown asspull onearm', 4, 6, 10, 120), s('mpress dbbench floor', 3, 8, 12, 120), s('csrow macrow onearm', 3, 8, 10, 120), s('facepull rearraise revpec', 3, 12, 15, 60), s('incurl dbcurl cabcurl', 2, 10, 12, 60), s('ohcab ohdb pushdown kick', 2, 10, 12, 60)],
  },
  {
    id: 'lowerB', kind: 'lower', name: 'Lower B', focus: 'glute and hamstring focus', muscles: 'Hamstrings, glutes, quads, calves, core',
    why: 'The heavy hinge leads, when you are freshest. Lunges keep your quads working without a second heavy squat.',
    slots: [s('rdl dbrdl cabpull longbridge', 4, 8, 10, 150), s('thrust macthrust slbridge', 3, 8, 12, 120), s('lunge bss stepup', 3, 10, 12, 90), s('lycurl ballcurl slider', 3, 10, 12, 75), s('secalf dbseat lpcalf', 4, 12, 15, 60), s('pallof deadbug sideplank', 2, 10, 12, 45)],
  },
  {
    id: 'fullA', kind: 'full', name: 'Full A', focus: 'squat and press', muscles: 'Quads, chest, back, hamstrings, side delts, abs',
    why: 'With fewer days, every session trains the whole body, so each muscle still gets regular work. The biggest lifts come first.',
    slots: [s('squat legpress hack goblet', 3, 6, 8, 180), s('bench dbbench mpress', 3, 6, 8, 150), s('cabrow macrow onearm', 3, 8, 10, 120), s('securl lycurl slider', 3, 10, 12, 75), s('latdb latcab latmac', 2, 12, 15, 60), s('ccrunch macrunch rcrunch', 2, 12, 15, 60)],
  },
  {
    id: 'fullB', kind: 'full', name: 'Full B', focus: 'back and hips', muscles: 'Back, chest, glutes, quads, calves, rear delts',
    why: 'A vertical pull and an incline press replace the row and flat press from Full A. Hips take over from the squat as the main leg lift.',
    slots: [s('pullup pulldown asspull onearm', 3, 6, 10, 120), s('thrust macthrust slbridge', 3, 8, 12, 120), s('incdb incsmith mpress floor', 3, 8, 10, 120), s('legpress hack stepup', 3, 10, 12, 120), s('stcalf lpcalf slcalf', 3, 10, 15, 60), s('facepull rearraise revpec', 2, 12, 15, 60)],
  },
  {
    id: 'fullC', kind: 'full', name: 'Full C', focus: 'hinge and shoulders', muscles: 'Hamstrings, shoulders, back, glutes, arms',
    why: 'The hinge and overhead press get their turn at the start. Arms finish the week, with a day or more to recover before the next press.',
    slots: [s('rdl dbrdl cabpull longbridge', 3, 8, 10, 150), s('dbohp macohp landmine kneelpress', 3, 6, 10, 120), s('csrow macrow onearm', 3, 8, 10, 120), s('lunge bss stepup', 2, 10, 12, 90), s('dbcurl ezcurl cabcurl', 2, 10, 12, 60), s('pushdown skull kick', 2, 10, 12, 60)],
  },
];
export const TEMPLATES: Record<string, Template> = Object.fromEntries(LIST.map((t) => [t.id, t]));

/** The fixed Monday to Saturday plan of version 1. Old saved workouts refer to it by day. */
export const CLASSIC = ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'legsB'];

export interface Split {
  name: string;
  ids: string[];
  notes: string[];
}
const SHARED = ['Presses also work triceps, and rows and pulldowns also work biceps, so their own sets stay lower.', 'Squats, leg presses and lunges count for both quads and glutes.'];

/** Picks the split that suits the chosen days, so the same muscles are not trained hard on two days in a row. */
export function splitFor(days: number[]): Split {
  const backToBack = days.some((d) => days.includes((d + 1) % 7));
  switch (days.length) {
    case 2:
      return backToBack
        ? { name: 'Upper and lower', ids: ['upperA', 'lowerA'], notes: ['Your two days are back to back, so one trains the upper body and the other the legs.', 'Two days with a gap between them would let you train each muscle twice a week.', ...SHARED] }
        : { name: 'Full body', ids: ['fullA', 'fullB'], notes: ['Both sessions train the whole body, so most muscles get worked twice a week.', 'Two days is enough to get stronger. Growth is slower than with three or four.', ...SHARED] };
    case 3:
      return backToBack
        ? { name: 'Push, pull, legs', ids: ['pushA', 'pullA', 'legsA'], notes: ['Some of your days are back to back, so each session trains different muscles.', 'Each muscle gets one hard day a week. Three days with gaps between them would allow more.', ...SHARED] }
        : { name: 'Full body', ids: ['fullA', 'fullB', 'fullC'], notes: ['Every session trains the whole body, with at least a day off in between.', 'Each session leads with different lifts, so the heavy work is shared out.', ...SHARED] };
    case 4:
      return { name: 'Upper and lower', ids: ['upperA', 'lowerA', 'upperB', 'lowerB'], notes: ['Each major muscle is trained twice, with at least 48 hours in between.', 'Upper and lower days alternate, so one half recovers while the other works.', ...SHARED] };
    case 5:
      return { name: 'Upper, lower, then push, pull, legs', ids: ['upperA', 'lowerA', 'pushB', 'pullB', 'legsB'], notes: ['The first two sessions cover the whole body, and the last three cover it again.', 'Each major muscle is trained twice, with at least 48 hours in between.', ...SHARED] };
    default:
      return { name: 'Push, pull, legs, twice', ids: CLASSIC, notes: ['Each major muscle is trained twice, with at least 72 hours between its two main days.', 'About 10 or more weekly sets per large muscle suits growth for most lifters.', ...SHARED] };
  }
}

const EASY = '5 minutes easy rower or cross-trainer';
export const WARM: Record<Kind, string[]> = {
  push: [EASY, '10 arm circles each way', '15 band pull-aparts', '10 slow push-ups against a bench'],
  pull: ['5 minutes easy rower', '8 cat-cows', '10 shoulder-blade pulls on the pulldown, arms straight', '15 light band rows'],
  legs: ['5 minutes easy bike', '10 leg swings each way, each leg', '10 bodyweight squats with a pause', '10 glute bridges', '8 ankle rocks per side'],
  upper: [EASY, '15 band pull-aparts', '10 slow push-ups against a bench', '10 shoulder-blade pulls on the pulldown, arms straight'],
  lower: ['5 minutes easy bike', '10 bodyweight squats with a pause', '10 glute bridges', '10 leg swings each way, each leg', '8 ankle rocks per side'],
  full: [EASY, '10 bodyweight squats with a pause', '15 band pull-aparts', '10 glute bridges', '10 slow push-ups against a bench'],
};
const WALK = '2 minutes slow walk';
export const COOL: Record<Kind, string[]> = {
  push: [WALK, 'Doorway chest stretch, 30 s per side, twice', 'Overhead triceps stretch, 30 s per side'],
  pull: [WALK, 'Child’s pose with hands to each side, 30 s per side', 'Bench lat stretch, 30 s, twice'],
  legs: [WALK, 'Hip flexor stretch, 30 s per side', 'Hamstring stretch, 30 s per side', 'Calf stretch on a wall, 30 s per side'],
  upper: [WALK, 'Doorway chest stretch, 30 s per side, twice', 'Bench lat stretch, 30 s, twice'],
  lower: [WALK, 'Hip flexor stretch, 30 s per side', 'Hamstring stretch, 30 s per side', 'Calf stretch on a wall, 30 s per side'],
  full: [WALK, 'Hip flexor stretch, 30 s per side', 'Doorway chest stretch, 30 s per side', 'Bench lat stretch, 30 s, twice'],
};
