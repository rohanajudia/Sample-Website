import { useEffect, useRef, useState } from 'react';
import { Man, Figure, sideOf } from '../components/Body';
import { Alternatives, Cues, NeedsDoctor, NumberBox, WeightBox } from '../components/bits';
import { DAY_NAMES } from '../data/workouts';
import { clock } from '../logic/dates';
import { doneCount, doneSets, history, LB, nextSet, oneRep, planOn, scoreOf, sessionOn, show, target, toKg, volume } from '../logic/log';
import { coolList, coolTime, isBlocked, musclesOf, nextDay, range, repsLeft, unitOf, warmList, warmTime, weekNo, workoutOn, type Workout as Plan } from '../logic/plan';
import type { AppState, Item, Unit } from '../types';
import { burst } from '../components/confetti';
import { chime, useNow } from '../components/timer';
import { editSession, focusOn, getApp, getUi, go, setUi, setWork, useApp, useUi, type Draft, type Work } from '../store';

/* ---------- moving through the workout ---------- */

/** Opens the workout for a day where it was left, or at the warm-up. */
export function begin(day: number) {
  const s = getApp(), items = planOn(s, day), { work } = getUi();
  if (work?.day === day && work.i <= items.length) return;
  const started = items.some((e) => doneCount(s, day, e)), at = items.findIndex((e) => nextSet(s, day, e) >= 0);
  setUi({ work: { day, i: started ? Math.max(0, at) : -1, edit: null, rest: null, d: {}, t: {} } });
}
function leave() {
  const { work } = getUi();
  if (work && work.i > planOn(getApp(), work.day).length) setUi({ work: null });
  go('train');
}
function jump(i: number) {
  const s = getApp(), { work } = getUi();
  if (!work) return;
  const items = planOn(s, work.day);
  if (i > items.length && work.i === items.length && items.some((e) => doneCount(s, work.day, e))) burst(60);
  setWork({ i, edit: null, rest: null });
  scrollTo(0, 0);
  focusOn('#xh');
}

/** What the weight and rep boxes show: what was typed, what was logged, or the suggestion. */
function draftOf(s: AppState, work: Work, e: Item, set: number): Draft {
  const typed = work.d[e.x.id + set];
  if (typed) return typed;
  const rows = sessionOn(s, work.day)?.sets[e.x.id] ?? [], row = rows[set], before = rows.slice(0, set).filter((z) => z?.done).pop(), goal = target(s, work.day, e);
  if (row?.done) return { w: row.w, r: row.r };
  return { w: row?.w ?? (before ? before.w : goal.w), r: row?.r ?? (before ? before.r : goal.r) };
}
/** The exercise and set on screen right now, read fresh so held-down buttons never use old values. */
function current() {
  const s = getApp(), { work } = getUi(), e = work && planOn(s, work.day)[work.i];
  if (!work || !e) return null;
  const set = work.edit ?? nextSet(s, work.day, e);
  return set < 0 ? null : { s, work, e, set, draft: draftOf(s, work, e, set), unit: s.p.unit };
}
function type(change: Partial<Draft>) {
  const c = current();
  if (c) setWork({ d: { ...c.work.d, [c.e.x.id + c.set]: { ...c.draft, ...change } } });
}
function stepBy(field: 'w' | 'r', by: 1 | -1) {
  const c = current();
  if (!c) return;
  const { e, draft, unit } = c, lbs = unit === 'lb';
  if (field === 'r') return type({ r: Math.max(0, (draft.r ?? 0) + by * (e.x.hold ? 5 : 1)) });
  const step = e.x.compound ? (lbs ? 5 : 2.5) : lbs ? 2.5 : 1;
  const next = draft.w == null ? (e.x.gear === 'bar' ? (lbs ? 45 : 20) : step) : Math.max(0, Number(show(draft.w, unit)) + by * step);
  type({ w: toKg(String(next), unit) });
}

/** Saves the set. Returns what is missing, if anything. */
function log(): { text: string; field: 'w' | 'r' } | null {
  const c = current();
  if (!c) return null;
  const { s, work, e, set, draft } = c, { x } = e;
  if (draft.w == null && !x.bodyweight) return { text: 'Enter the weight you lifted. Use 0 for none.', field: 'w' };
  if (!draft.r) return { text: `Enter your ${unitOf(e)}.`, field: 'r' };
  const now = sessionOn(s, work.day), old = history(s, x.id).filter((t) => t !== now).flatMap((t) => doneSets(t, x.id));
  const score = scoreOf(x, { w: draft.w, r: draft.r });
  const best = old.length > 0 && score > Math.max(...old.map((r) => scoreOf(x, r)), ...doneSets(now, x.id).map((r) => scoreOf(x, r)));
  editSession(work.day, (t) => {
    const rows = (t.sets[x.id] ??= []);
    while (rows.length <= set) rows.push({ w: null, r: null, done: false });
    rows[set] = { w: draft.w, r: draft.r, done: true };
  });
  // Later sets start from what was just lifted.
  const d = Object.fromEntries(Object.entries(work.d).filter(([k]) => !(k.startsWith(x.id) && Number(k.slice(x.id.length)) >= set)));
  if (work.edit != null) { setWork({ d, edit: null }); return null; }
  chime.unlock();
  setWork({ d, rest: { end: Date.now() + e.r * 1000, len: Math.max(1, e.r), best } });
  try { navigator.vibrate?.(best ? [60, 60, 60, 60, 200] : 40); } catch { /* not supported */ }
  if (best) burst(24);
  if (innerWidth < 761) scrollTo(0, 0);
  focusOn('main .day.big');
  return null;
}

/* ---------- pieces ---------- */

// Plates for one side of the bar: size, colour, height, thickness
const KG: [number, string, number, number][] = [[25, 'var(--red)', 88, 19], [20, 'var(--blue)', 88, 16], [15, 'var(--yel)', 78, 14], [10, '#1f9d55', 66, 12], [5, '#f3f3f0', 50, 10], [2.5, 'var(--red)', 40, 8], [1.25, '#a9adb2', 32, 7]];
const POUNDS: typeof KG = [[45, 'var(--blue)', 88, 18], [35, 'var(--yel)', 78, 15], [25, '#1f9d55', 70, 13], [10, '#f3f3f0', 52, 11], [5, 'var(--red)', 42, 9], [2.5, '#a9adb2', 32, 7]];
const ON_BAR = ['bench', 'squat', 'rdl', 'thrust'];

function LoadedBar({ kg, unit }: { kg: number | null; unit: Unit }) {
  const bar = unit === 'lb' ? 45 : 20, weight = Number(show(kg, unit));
  if (!weight) return null;
  if (weight < bar) return <p className="soft center">Lighter than an empty {bar} {unit} bar.</p>;
  let left = (weight - bar) / 2;
  const plates: typeof KG = [];
  for (const plate of unit === 'lb' ? POUNDS : KG) while (left >= plate[0] - 0.001) { plates.push(plate); left -= plate[0]; }
  return (
    <>
      <div className="plates" aria-hidden="true">{plates.map((p, i) => <i key={`${i}-${p[0]}`} style={{ '--p': p[1], '--h': `${p[2]}px`, '--w': `${p[3]}px` }} />)}</div>
      <p className="soft center">{plates.length ? `Each side: ${plates.map((p) => p[0]).join(' + ')} ${unit}` : 'Empty bar'}{left > 0.01 ? ', nearest match' : ''}. Bar {bar} {unit}.</p>
    </>
  );
}

/** A minus and a plus button around a big number. Holding a button repeats it. */
function Stepper({ field, label, children, onStep }: { field: 'w' | 'r'; label: string; children: React.ReactNode; onStep: (by: 1 | -1) => void }) {
  const timer = useRef(0), held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const button = (by: 1 | -1) => (
    <button data-st={`${field},${by}`} aria-label={`${by < 0 ? 'Less' : 'More'} ${label}`} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={() => { held.current = false; stop(); const repeat = () => { held.current = true; onStep(by); timer.current = window.setTimeout(repeat, 110); }; timer.current = window.setTimeout(repeat, 420); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onClick={() => { if (held.current) held.current = false; else onStep(by); }}>{by < 0 ? '−' : '+'}</button>
  );
  return <div className="step">{button(-1)}<label>{label}{children}</label>{button(1)}</div>;
}

function RestClock({ work }: { work: Work }) {
  const now = useNow(!!work.rest), rest = work.rest;
  if (!rest) return null;
  const left = Math.max(0, Math.ceil((rest.end - now) / 1000));
  const add = (by: number) => { const end = Math.max(Date.now(), rest.end) + by * 1000; setWork({ rest: { ...rest, end, len: Math.max(rest.len, (end - Date.now()) / 1000) } }); };
  return (
    <div className="clock">
      {rest.best && <div className="best">New best!</div>}
      <div className={`ring${left > 0 && left <= 5 ? ' hot' : ''}`} id="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" /><circle id="tb" cx="60" cy="60" r="54" style={{ strokeDashoffset: 339.3 * (1 - Math.min(1, left / rest.len)) }} /></svg>
        <p className="soft flush">{left ? 'Rest' : 'Rest over'}</p>
        <div className="num" id="tl" role="timer">{left ? clock(left) : 'Go'}</div>
      </div>
      <div className="pair"><button data-rest="-15" onClick={() => add(-15)}>−15 s</button><button data-rest="30" onClick={() => add(30)}>+30 s</button></div>
    </div>
  );
}

function Head({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const { i, day } = work, n = items.length;
  const parts = [
    { name: 'Warm-up', done: (work.t.w?.length ?? 0) / warmList(s.p, plan.kind).length },
    ...items.map((e) => ({ name: e.x.name, done: Math.min(1, doneCount(s, day, e) / e.n) })),
    { name: 'Cool-down', done: (work.t.c?.length ?? 0) / coolList(s.p, plan.kind).length },
  ];
  return (
    <div className="gymhead glass">
      <button data-a="exit" aria-label="Leave workout" onClick={leave}>✕</button>
      <div className="steps">{parts.map((part, j) => <button key={j} data-go={j - 1} aria-label={part.name} aria-current={j - 1 === i ? 'step' : undefined} onClick={() => jump(j - 1)}><i style={{ '--f': `${part.done * 100}%` }} /></button>)}</div>
      <span className="soft">{i < 0 ? 'Start' : i < n ? `${i + 1} of ${n}` : 'End'}</span>
    </div>
  );
}

function Checklist({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const warm = work.i < 0, key = warm ? 'w' : 'c', first = items[0].x, ticked = work.t[key] ?? [];
  const list = warm ? [...warmList(s.p, plan.kind), `Ramp-up sets of ${first.name.toLowerCase()}: ${first.bodyweight ? 'one easy set' : '40% × 8, 60% × 5, 80% × 3 of today’s weight'}`] : coolList(s.p, plan.kind);
  return (
    <div className="narrow">
      <h1>{warm ? 'Warm up' : 'Cool down'}</h1>
      <p className="soft">{warm ? `${warmTime(s.p)}. Get warm, then ramp up to your working weight.` : `${coolTime(s.p)}. Breathe slowly and ease into each stretch.`}</p>
      <div className="card list" style={{ margin: '16px 0' }}>
        {list.map((text, j) => <button key={text} className="tick" data-t={`${key},${j}`} aria-pressed={ticked.includes(j)} onClick={() => setWork({ t: { ...work.t, [key]: ticked.includes(j) ? ticked.filter((z) => z !== j) : [...ticked, j] } })}>{text}</button>)}
      </div>
      <button className="day big" data-go={work.i + 1} onClick={() => jump(work.i + 1)}>{warm ? `Start ${first.name.toLowerCase()}` : 'Finish workout'}</button>
    </div>
  );
}

function Lift({ s, work, items, plan }: { s: AppState; work: Work; items: Item[]; plan: Plan }) {
  const { day, i } = work, { unit } = s.p, e = items[i], { x } = e, session = sessionOn(s, day), rows = session?.sets[x.id] ?? [];
  const next = nextSet(s, day, e), set = work.edit ?? next, after = items[i + 1], resting = work.edit == null && work.rest, muscles = musclesOf(x);
  // The message goes away as soon as anything is typed.
  const [problem, setProblem] = useState<{ text: string; when: Work['d'] } | null>(null), error = problem?.when === work.d ? problem.text : '';
  const save = () => { const missing = log(); if (missing) { setProblem({ text: missing.text, when: work.d }); focusOn(`#in-${missing.field}`); } };
  const pickSet = (j: number) => {
    if (rows[j]?.done) { const d = { ...work.d }; delete d[x.id + j]; setWork({ d, edit: j }); } else setWork({ edit: null, rest: null });
  };
  const effort = next < 0 && !x.hold && (
    <>
      <h2 className="gap">How many more reps could you have done?</h2>
      <div className="seg" role="group" aria-label="Reps left">{[0, 1, 2, 3, 4].map((v) => <button key={v} data-rir={v} aria-pressed={session?.rir[x.id] === v} onClick={() => editSession(day, (t) => { t.rir[x.id] = v; })}>{v === 4 ? '4+' : v}</button>)}</div>
    </>
  );
  const onward = <button className="day big gap" data-go={i + 1} onClick={() => jump(i + 1)}>{after ? `Next: ${after.x.name.toLowerCase()}` : 'Go to cool-down'}</button>;
  const draft = set >= 0 ? draftOf(s, work, e, set) : null;
  return (
    <>
      <div className="title knurl">
        <Figure map={sideOf(muscles)} muscles={muscles} />
        <h1 id="xh" tabIndex={-1}>{x.name}</h1>
        <p>{e.n} sets of {range(e)} {unitOf(e)}, stop {repsLeft(s.p, weekNo(s.p))} early</p>
      </div>
      <div className="duo gap">
        <div className="card">
          <div className="sets">
            {Array.from({ length: e.n }, (_, j) => {
              const r = rows[j];
              return <button key={j} data-set={j} className={r?.done ? 'on' : ''} aria-current={j === set && !work.rest ? 'true' : undefined} aria-label={`Set ${j + 1}${r?.done ? ', done, tap to edit' : ''}`} onClick={() => pickSet(j)}><small>Set {j + 1}</small>{r?.done ? `${r.w ? `${show(r.w, unit)} × ` : ''}${r.r}` : '–'}</button>;
            })}
          </div>
          {set === 0 && !work.rest && work.edit == null && <p className="tip">{target(s, day, e).why}</p>}
          {resting ? (
            <><RestClock work={work} />{effort}{next < 0 ? onward : <button className="day big gap" data-a="lift" onClick={() => { setWork({ rest: null }); focusOn('[data-a=log]'); }}>Start set {next + 1}</button>}</>
          ) : !draft ? (
            <><p className="num" style={{ fontSize: 32, margin: '16px 0 0' }}>All {e.n} sets done</p>{effort}{onward}</>
          ) : (
            <>
              <Stepper field="w" label={`${x.bodyweight ? 'Added weight' : 'Weight'}, ${unit}`} onStep={(by) => stepBy('w', by)}><WeightBox key={`w${set}`} id="in-w" label={`${x.bodyweight ? 'Added weight' : 'Weight'}, ${unit}`} placeholder="0" kg={draft.w} unit={unit} onKg={(w) => type({ w })} onEnter={save} /></Stepper>
              {ON_BAR.includes(x.id) && <div id="load"><LoadedBar kg={draft.w} unit={unit} /></div>}
              <Stepper field="r" label={x.hold ? 'Seconds' : 'Reps'} onStep={(by) => stepBy('r', by)}><NumberBox key={`r${set}`} id="in-r" label={x.hold ? 'Seconds' : 'Reps'} placeholder="0" value={draft.r} onValue={(r) => type({ r })} onEnter={save} /></Stepper>
              <p id="err" role="alert" hidden={!error}>{error}</p>
              <button className="day big gap" data-a="log" onClick={save}>{work.edit != null ? 'Update' : 'Log'} set {set + 1}</button>
              {work.edit != null && rows[set]?.done && (
                <div className="center">
                  <button className="link" data-a="unlog" onClick={() => { editSession(day, (t) => { t.sets[x.id][set].done = false; }); setWork({ edit: null }); }}>Remove this set</button>
                  <button className="link" data-a="noedit" onClick={() => setWork({ edit: null })}>Cancel</button>
                </div>
              )}
            </>
          )}
        </div>
        <div className="stack">
          <div className="card"><h2>How to do it</h2><Cues x={x} /></div>
          <div className="card"><h2>Machine busy?</h2><Alternatives p={s.p} item={e} workoutId={plan.id} all={items} onSwap={() => { if (innerWidth < 761) scrollTo(0, 0); }} /></div>
        </div>
      </div>
    </>
  );
}

function Summary({ s, day, items }: { s: AppState; day: number; items: Item[] }) {
  const t = sessionOn(s, day), did = items.filter((e) => doneCount(s, day, e)), sets = did.reduce((n, e) => n + doneCount(s, day, e), 0), { unit } = s.p;
  const bests = did.filter((e) => {
    const old = history(s, e.x.id).filter((z) => z !== t).flatMap((z) => doneSets(z, e.x.id)), score = (r: { w: number | null; r: number }) => (e.x.bodyweight ? r.r : oneRep(r));
    return old.length > 0 && Math.max(...doneSets(t, e.x.id).map(score)) > Math.max(...old.map(score));
  });
  const next = nextDay(s.p, day), rest = next !== (day + 1) % 7, lifted = t ? volume(t) : 0;
  return (
    <>
      <div className="center lit"><Man muscles={[...new Set(did.flatMap((e) => musclesOf(e.x)))]} /></div>
      <h1 className="center">{sets ? (did.length === items.length ? 'Workout complete' : 'Session saved') : 'No sets logged'}</h1>
      {sets ? (
        <>
          <div className="nums center">
            <div className="card"><span className="num">{sets}</span>sets</div>
            <div className="card"><span className="num">{Math.round(unit === 'lb' ? lifted * LB : lifted).toLocaleString()}</span>{unit} lifted</div>
            <div className="card"><span className="num">{bests.length}</span>{bests.length === 1 ? 'new best' : 'new bests'}</div>
          </div>
          {bests.length > 0 && <div className="card" style={{ marginTop: 12 }}><b>New bests:</b> {bests.map((e) => e.x.name.toLowerCase()).join(', ')}</div>}
          <p className="center gap">{rest ? `Tomorrow is a rest day. ${workoutOn(s.p, next)?.name} is next, on ${DAY_NAMES[next]}.` : `Eat, sleep, and come back for ${workoutOn(s.p, next)?.name}. Your next weights are set.`}</p>
        </>
      ) : <p className="center">Go back to any exercise to log a set.</p>}
      <button className="go big" data-a="exit" onClick={leave}>Done</button>
      <div className="center"><button className="link" data-go={items.length - 1} onClick={() => jump(items.length - 1)}>Back to exercises</button></div>
    </>
  );
}

export function Workout() {
  const s = useApp(), { work, sel } = useUi();
  const day = work?.day ?? sel, plan = workoutOn(s.p, day), items = plan ? planOn(s, day) : [], n = items.length;
  // Opened from a link or after a reload, with nothing in progress.
  useEffect(() => { if (!n) go('train'); else if (!work) begin(day); }, [n, work, day]);
  if (isBlocked(s.p)) return <section className="wrap" style={{ paddingTop: 16 }}><NeedsDoctor /></section>;
  if (!plan || !n || !work) return null;
  const at = Math.min(work.i, n + 1), now = { ...work, i: at };
  return (
    <div className={`gym ${plan.tint}${at > n ? ' done' : ''}`} key={at}>
      {at > n ? <Summary s={s} day={day} items={items} /> : <><Head s={s} work={now} items={items} plan={plan} />{at < 0 || at === n ? <Checklist s={s} work={now} items={items} plan={plan} /> : <Lift s={s} work={now} items={items} plan={plan} />}</>}
    </div>
  );
}
