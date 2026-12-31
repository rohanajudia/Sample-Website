import { expect, test } from 'vitest';
import { doneSets, sessionName, sessionTint, streak } from '../src/logic/log';
import { iso, monday } from '../src/logic/dates';
import { backupText, blankState, cleanState, mergeBackup, readBackup } from '../src/logic/saved';

const old = {
  p: { a: { exp: '2', gap: 'y', lifts: ['sq'], push: '1', pull: '1', inj: [], flag: [], miss: [], time: '75', sleep: '2', cleared: false }, age: 23, unit: 'lb', bw: 72, start: '2026-11-30', swap: { '0-1': 'incsmith', '5-2': 'bss' }, u: 5 },
  s: { '2026-12-02-2': { id: '2026-12-02-2', d: '2026-12-02', day: 2, wk: 1, ready: 'ok', sets: { squat: [{ w: 80, r: 8, done: true }] }, rir: { squat: 2 }, u: 9 } },
};

test('data from version 1 carries over', () => {
  const s = cleanState(old);
  expect(s.p).toMatchObject({ days: [0, 1, 2, 3, 4, 5], goal: 'both', unit: 'lb', bw: 72, start: '2026-11-30', swap: { 'pushA-1': 'incsmith', 'legsB-2': 'bss' } });
  const t = s.s['2026-12-02-2'];
  expect(doneSets(t, 'squat')).toEqual([{ w: 80, r: 8, done: true }]);
  expect([sessionName(t), sessionTint(t)]).toEqual(['Legs A: quad focus', 'legs']);
});
test('cleaning twice changes nothing', () => {
  const s = cleanState(old);
  expect(cleanState(JSON.parse(JSON.stringify(s)))).toEqual(s);
});
test('damaged or hostile data is dropped', () => {
  for (const junk of [null, 5, 'x', [], { p: 7, s: 'no' }, { p: { a: [], custom: { x: 1 }, own: { 'own-a': null }, days: [9, 'a'] }, s: { a: null, b: { id: '../../x' } } }]) {
    const s = cleanState(junk);
    expect(Object.keys(s.s)).toEqual([]);
    expect(s.p.days.length).toBeGreaterThan(1);
  }
  const s = cleanState({ p: { custom: { 'own-a': { name: 'x'.repeat(99), items: [{ x: 'bench', n: 999, lo: 30, hi: 2, r: -5 }, { x: 'bench' }, { x: 'nope' }] } }, put: { 9: 'own-a', 1: 'missing' } } });
  expect(s.p.custom['own-a'].name).toHaveLength(24);
  expect(s.p.custom['own-a'].items).toEqual([{ x: 'bench', n: 8, lo: 30, hi: 30, r: 90 }]);
  expect(s.p.put).toEqual({});
});
test('a backup restores everything', () => {
  const s = cleanState(old);
  expect(readBackup(backupText(s))).toEqual(s);
  expect(readBackup('{"app":"other","data":{}}')).toBeNull();
  expect(readBackup('not json')).toBeNull();
});
test('adding a backup keeps the newer copy of each workout', () => {
  const file = cleanState(old), now = blankState(), id = '2026-12-02-2';
  now.s[id] = { ...file.s[id], u: 99, sets: {} };
  expect(mergeBackup(now, file).s[id].u).toBe(99);
  expect(mergeBackup(blankState(), file).s[id].u).toBe(9);
  expect(mergeBackup(now, file).p.days).toEqual(now.p.days);
});
test('a two-day week can still build a streak', () => {
  const s = blankState();
  s.p.days = [0, 3];
  for (const week of [1, 2]) for (const day of [0, 3]) {
    const d = monday(new Date());
    d.setDate(d.getDate() - 7 * week + day);
    const id = `${iso(d)}-${day}`;
    s.s[id] = { id, d: iso(d), day, wk: 1, ready: 'ok', sets: { bench: [{ w: 50, r: 8, done: true }] }, rir: {}, u: 1 };
  }
  expect(streak(s)).toBe(2);
});
