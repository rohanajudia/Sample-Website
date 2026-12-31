import { useState } from 'react';
import { Choice, NeedsDoctor, Points } from '../components/bits';
import { DayPicker } from '../components/DayPicker';
import { GOALS } from '../data/questions';
import { DAY_NAMES, splitFor, TEMPLATES } from '../data/workouts';
import { iso, monday } from '../logic/dates';
import { dose, isBlocked, minutes, planFor, planText, repsLeft, titleOf, weeklySets, weekNo, workoutIdOn, workoutOn } from '../logic/plan';
import type { Goal, Profile } from '../types';
import { editProfile, go, setUi, toast, useApp } from '../store';
import { newWorkout, openEditor } from './Editor';

const COLOUR: Record<string, string> = { Chest: 'red', Shoulders: 'red', Triceps: 'red', Back: 'blue', Biceps: 'blue', 'Abs, core': 'steel' };
const EFFORT = [40, 40, 58, 58, 58, 78, 78, 24];
const effortText = (w: number) => (w === 8 ? 'Deload: half the sets and about 10% less weight.' : w < 3 ? 'Learn the weights. Stop well short of failure.' : w < 6 ? 'Push a little closer to your limit.' : 'The hardest weeks. Keep every rep clean.');
const MAIN = ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Glutes'];

function Settings({ p }: { p: Profile }) {
  const split = splitFor(p.days), changed = Object.keys(p.put).length > 0;
  const times: [string, string][] = [['30', '30'], ['45', '45'], ['60', '60'], ['75', '75'], ['90', '90']];
  return (
    <div className="card settings">
      <h2>Days, goal and time</h2>
      <DayPicker days={p.days} onChange={(days) => editProfile((d) => { d.days = days; for (const k of Object.keys(d.put)) if (!days.includes(Number(k))) delete d.put[k]; })} />
      <p className="soft">{p.days.length} days: {changed ? 'your own mix of workouts' : split.name.toLowerCase()}.{changed && <button className="link" data-a="auto" onClick={() => { const { put } = p; editProfile((d) => { d.put = {}; }); toast('Suggested week restored', { label: 'Undo', run: () => editProfile((d) => { d.put = put; }) }); }}>Use the suggested week</button>}</p>
      <label className="field"><span>Goal</span><select id="goal" value={p.goal} onChange={(e) => editProfile((d) => { d.goal = e.target.value as Goal; })}>{GOALS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <p className="label">Minutes per session</p>
      <Choice label="Minutes per session" options={times} value={p.a.time ?? '75'} onPick={(v) => editProfile((d) => { d.a.time = v; })} />
    </div>
  );
}

function Day({ p, day, week }: { p: Profile; day: number; week: number }) {
  const w = workoutOn(p, day), items = planFor(p, day, week), auto = splitFor(p.days).ids, chosen = workoutIdOn(p, day) ?? '';
  if (!w)
    return <div className="pd rest"><button className="tag" data-day={day} aria-label={`Open ${DAY_NAMES[day]}`} onClick={() => { setUi({ sel: day }); go('train'); }}>{DAY_NAMES[day]}</button><div><b>Rest day</b></div><div className="soft">No gym today.</div><div className="length">Rest</div></div>;
  const mine = Object.values(p.custom).filter((c) => !TEMPLATES[c.id]), name = (id: string) => p.custom[id]?.name ?? TEMPLATES[id].name;
  const inWeek = [...new Set(auto)], others = Object.keys(TEMPLATES).filter((id) => !inWeek.includes(id));
  const pick = (id: string) => (id === 'new' ? newWorkout(day) : editProfile((d) => { if (id === auto[p.days.indexOf(day)]) delete d.put[day]; else d.put[day] = id; }));
  return (
    <div className={`pd ${w.tint}`}>
      <button className="tag" data-day={day} aria-label={`Open ${DAY_NAMES[day]}`} onClick={() => { setUi({ sel: day }); go('train'); }}>{DAY_NAMES[day]}</button>
      <div><b>{titleOf(w)}</b><br /><span className="soft">{w.muscles}</span></div>
      <div>{items.map((e) => <div className="line" key={e.x.id}><span>{e.x.name}</span><span className="soft">{dose(e)}</span></div>)}</div>
      <div className="length">{minutes(p, items)} min</div>
      <div className="acts">
        <select data-use={day} aria-label={`Workout for ${DAY_NAMES[day]}`} value={chosen} onChange={(e) => pick(e.target.value)}>
          <optgroup label="Suggested">{inWeek.map((id) => <option key={id} value={id}>{name(id)}</option>)}</optgroup>
          {mine.length > 0 && <optgroup label="Yours">{mine.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>}
          <optgroup label="More">{others.map((id) => <option key={id} value={id}>{name(id)}</option>)}<option value="new">Build a new workout…</option></optgroup>
        </select>
        <button data-editday={day} aria-label={`Edit ${w.name}`} onClick={() => openEditor(w.id, day, 'week')}>Edit</button>
      </div>
    </div>
  );
}

export function Plan() {
  const s = useApp(), { p } = s, now = weekNo(p), [picked, setPicked] = useState<number | null>(null), week = picked ?? now;
  if (isBlocked(p)) return <section className="wrap"><NeedsDoctor /></section>;
  const sets = Object.entries(weeklySets(p, week)).sort((a, b) => b[1] - a[1]), most = Math.max(1, ...sets.map((x) => x[1]));
  const own = Object.keys(p.put).length > 0 || p.days.some((d) => p.custom[workoutIdOn(p, d) ?? '']);
  const missing = MAIN.filter((m) => !sets.some((x) => x[0] === m));
  const imHere = () => { const m = monday(new Date()); m.setDate(m.getDate() - 7 * (week - 1)); editProfile((d) => { d.start = iso(m); }); toast(`You’re now in week ${week}`); setPicked(null); };
  const copy = async () => { try { await navigator.clipboard.writeText(planText(s, week, DAY_NAMES)); toast('Plan copied'); } catch { toast('Your browser blocked copying'); } };
  return (
    <div className="wrap stack">
      <h1>Your week</h1>
      <Settings p={p} />
      <div className="card list">{DAY_NAMES.map((_, d) => <Day key={d} p={p} day={d} week={week} />)}</div>
      <div className="acts"><button data-a="new" onClick={() => newWorkout(null)}>Build a new workout</button><button data-a="copy" onClick={copy}>Copy the plan as text</button></div>
      <div className="card">
        <div className="wk" role="group" aria-label="Program weeks by effort">{EFFORT.map((h, i) => <button key={i} data-pw={i + 1} aria-pressed={i + 1 === week} aria-label={`Week ${i + 1}`} onClick={() => setPicked(i + 1)}><i style={{ height: h }} />{i + 1}</button>)}</div>
        <div className="between"><p className="flush"><b>Week {week}{week === now ? ', where you are now' : ''}.</b> {effortText(week)} Stop with {repsLeft(p, week)} reps left.</p>{week !== now && <button className="go" data-a="setwk" onClick={imHere}>I’m in week {week}</button>}</div>
      </div>
      <div className="duo">
        <div className="card">
          <h2>Working sets per muscle</h2>
          {sets.map(([m, n]) => <div className="vol" key={m}><span>{m}</span><div><i style={{ '--c': `var(--${COLOUR[m] ?? 'yel'})`, width: `${(n / most) * 100}%` }} /></div><b>{n}</b></div>)}
          {missing.length > 0 && <p className="after">Nothing trains your {missing.map((m) => m.toLowerCase()).join(' or ')} directly this week.</p>}
        </div>
        <div className="card">
          <h2>{own ? 'Check your balance' : 'Why it is balanced'}</h2>
          <Points list={own ? ['Leave about 48 hours before training the same muscle hard again.', 'About 10 or more weekly sets per large muscle suits growth for most lifters.', 'Match pressing with pulling, so your shoulders stay balanced.', 'Put the lifts that matter most to you first, while you are fresh.'] : splitFor(p.days).notes} />
        </div>
      </div>
    </div>
  );
}
