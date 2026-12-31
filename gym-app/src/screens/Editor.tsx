import { useEffect, useMemo, useState } from 'react';
import { NumberBox, Sheet, Choice } from '../components/bits';
import { LIBRARY } from '../data/exercises';
import { TEMPLATES } from '../data/workouts';
import { about, buildWorkout, exercise, irritates, irritatesText, minutes, range, workoutIdOn } from '../logic/plan';
import { KINDS, LIMITS, MUSCLES, ownExercise } from '../logic/saved';
import type { CustomItem, CustomWorkout, Exercise, Gear, Muscle, Profile } from '../types';
import { editProfile, getApp, go, hideToast, setUi, toast, useApp, useUi, type View } from '../store';

const newId = () => `own-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
export function openEditor(id: string, day: number, back: View) { hideToast(); setUi({ edit: { id, day, back } }); go('edit'); }
/** day is null when the workout is only being saved for later. */
export const newWorkout = (day: number | null) => openEditor(newId(), day ?? -1, 'week');

const starting = (x: Exercise): CustomItem => (x.hold ? { x: x.id, n: 3, lo: 20, hi: 45, r: 60 } : x.compound ? { x: x.id, n: 3, lo: 8, hi: 10, r: 120 } : { x: x.id, n: 3, lo: 10, hi: 15, r: 60 });

/** The workout as it stands today, as an editable list. */
function load(p: Profile, id: string): CustomWorkout {
  if (p.custom[id]) return structuredClone(p.custom[id]);
  const t = TEMPLATES[id];
  // Week 4 has the full number of sets, so edits do not start from a lighter first or deload week.
  return { id, name: t?.name ?? '', items: t ? buildWorkout(p, id, 4).map((e) => ({ x: e.x.id, n: e.n, lo: e.lo, hi: e.hi, r: e.r })) : [] };
}

/* ---------- choosing or creating an exercise ---------- */

function CreateExercise({ name: typed, onCreate, onBack }: { name: string; onCreate: (x: Exercise) => void; onBack: () => void }) {
  const [name, setName] = useState(typed), [muscle, setMuscle] = useState<Muscle>('Chest'), [gear, setGear] = useState<Gear>('db'), [how, setHow] = useState<'one' | 'many' | 'hold'>('many');
  const clean = name.replace(/\s+/g, ' ').trim();
  const p = getApp().p, taken = [...Object.values(LIBRARY), ...Object.values(p.own).filter((x) => !x.gone)].some((x) => x.name.toLowerCase() === clean.toLowerCase());
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (clean && !taken) onCreate(ownExercise(newId(), clean, muscle, gear, how === 'many', how === 'hold')); }}>
      <h1 className="small">New exercise</h1>
      <label className="field"><span>Name</span><input id="xname" type="text" maxLength={LIMITS.exercise} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
      {taken && <p role="alert" className="flush">You already have an exercise with this name.</p>}
      <label className="field"><span>Main muscle</span><select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label className="field"><span>Equipment</span><select value={gear} onChange={(e) => setGear(e.target.value as Gear)}>{KINDS.map(([g, , label]) => <option key={g} value={g}>{label}</option>)}</select></label>
      <div><p className="label">Type</p><Choice label="Type" options={[['many', 'Several joints'], ['one', 'One joint'], ['hold', 'Timed hold']]} value={how} onPick={setHow} /></div>
      <button className="go big" data-a="create" disabled={!clean || taken}>Add to workout</button>
      <div className="center"><button type="button" className="link" onClick={onBack}>Back to the list</button></div>
    </form>
  );
}

function Picker({ p, used, onPick, onClose }: { p: Profile; used: string[]; onPick: (x: Exercise) => void; onClose: () => void }) {
  const [find, setFind] = useState(''), [muscle, setMuscle] = useState(''), [making, setMaking] = useState(false);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const own = Object.values(p.own).filter((x) => !x.gone);
  const list = [...own, ...Object.values(LIBRARY)].filter((x) => (!muscle || x.muscle === muscle) && words.every((w) => `${x.name} ${x.muscle} ${x.kind}`.toLowerCase().includes(w)));
  const remove = (x: Exercise) => {
    const before = p;
    editProfile((d) => {
      d.own[x.id].gone = true;
      for (const c of Object.values(d.custom)) { c.items = c.items.filter((i) => i.x !== x.id); if (!c.items.length) { delete d.custom[c.id]; for (const k in d.put) if (d.put[k] === c.id && !TEMPLATES[c.id]) delete d.put[k]; } }
    });
    toast(`${x.name} deleted. Logged sets are kept.`, { label: 'Undo', run: () => editProfile((d) => { d.own = before.own; d.custom = before.custom; d.put = before.put; }) });
  };
  return (
    <Sheet label="Add an exercise" onClose={onClose}>
      {making ? <CreateExercise name={find} onCreate={(x) => { editProfile((d) => { d.own[x.id] = x; }); onPick(x); }} onBack={() => setMaking(false)} /> : (
        <>
          <div className="between"><h1 className="small">Add an exercise</h1><button data-a="close" aria-label="Close" onClick={onClose}>✕</button></div>
          <div className="find">
            <input id="find" type="search" aria-label="Search exercises" placeholder="Search" value={find} onChange={(e) => setFind(e.target.value)} />
            <select aria-label="Muscle" value={muscle} onChange={(e) => setMuscle(e.target.value)}><option value="">All muscles</option>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <button className="wide" data-a="make" onClick={() => setMaking(true)}>Create your own exercise</button>
          <div className="picks">
            {list.map((x) => {
              const hurts = irritates(p, x), has = used.includes(x.id);
              return (
                <div className="pick" key={x.id}>
                  <button className="row" data-add={x.id} disabled={has} onClick={() => onPick(x)}><span><b>{x.name}</b><span className="soft">{has ? 'Already in this workout' : hurts.length ? irritatesText(hurts) : about(x)}</span></span>{!has && <span className="num" aria-hidden="true">+</span>}</button>
                  {p.own[x.id] && !has && <button className="link" aria-label={`Delete ${x.name}`} onClick={() => remove(x)}>Delete</button>}
                </div>
              );
            })}
            {!list.length && <p className="soft" style={{ padding: '16px 0' }}>No exercise matches. You can create it above.</p>}
          </div>
        </>
      )}
    </Sheet>
  );
}

/* ---------- the editor ---------- */

function Line({ p, item, at, count, open, onOpen, onChange, onMove, onRemove }: { p: Profile; item: CustomItem; at: number; count: number; open: boolean; onOpen: () => void; onChange: (c: Partial<CustomItem>) => void; onMove: (by: 1 | -1) => void; onRemove: () => void }) {
  const x = exercise(p, item.x);
  if (!x) return null;
  const hurts = irritates(p, x), max = x.hold ? LIMITS.seconds : LIMITS.reps, unit = x.hold ? 's' : 'reps';
  const box = (label: string, value: number, top: number, set: (v: number) => void) => <label className="mini"><span>{label}</span><NumberBox label={`${x.name}: ${label}`} value={value} onValue={(v) => { if (v) set(Math.min(top, Math.round(v))); }} /></label>;
  return (
    <li className="item">
      <div className="itemhead">
        <button className="name" aria-expanded={open} data-item={x.id} onClick={onOpen}><b>{x.name}</b><span className="soft">{item.n} × {range({ lo: Math.min(item.lo, item.hi), hi: Math.max(item.lo, item.hi) })} {unit}, rest {item.r} s</span></button>
        <button aria-label={`Move ${x.name} up`} data-up={x.id} disabled={!at} onClick={() => onMove(-1)}>↑</button>
        <button aria-label={`Move ${x.name} down`} data-down={x.id} disabled={at === count - 1} onClick={() => onMove(1)}>↓</button>
      </div>
      {hurts.length > 0 && <p className="soft warn">{irritatesText(hurts)}.</p>}
      {open && (
        <div className="itembody">
          <div className="minis">
            {box('Sets', item.n, LIMITS.sets, (n) => onChange({ n }))}
            {box(x.hold ? 'From, seconds' : 'Reps from', item.lo, max, (lo) => onChange({ lo }))}
            {box(x.hold ? 'To, seconds' : 'Reps to', item.hi, max, (hi) => onChange({ hi }))}
            {box('Rest, seconds', item.r, LIMITS.rest, (r) => onChange({ r }))}
          </div>
          <button className="link" data-remove={x.id} onClick={onRemove}>Remove from workout</button>
        </div>
      )}
    </li>
  );
}

function EditWorkout({ id, day, back }: { id: string; day: number; back: View }) {
  const { p } = useApp(), first = useMemo(() => load(p, id), [id]); // eslint-disable-line react-hooks/exhaustive-deps -- only on opening
  const [w, setW] = useState(first), [open, setOpen] = useState<string | null>(null), [adding, setAdding] = useState(false);
  const builtIn = !!TEMPLATES[id], saved = !!p.custom[id], dirty = JSON.stringify(w) !== JSON.stringify(first);
  const set = (items: CustomItem[]) => setW({ ...w, items });
  const items = w.items.filter((i) => p.own[i.x]?.gone !== true), draft: Profile = { ...p, custom: { ...p.custom, [id]: { ...w, items } } }, plan = buildWorkout(draft, id, 4);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);
  const move = (at: number, by: 1 | -1) => { const next = [...items]; [next[at], next[at + by]] = [next[at + by], next[at]]; set(next); };
  const save = () => {
    // Typed the wrong way round, such as 12 to 8.
    const tidy = items.map((i) => ({ ...i, lo: Math.min(i.lo, i.hi), hi: Math.max(i.lo, i.hi) }));
    const name = w.name.replace(/\s+/g, ' ').trim() || TEMPLATES[id]?.name || 'My workout';
    editProfile((d) => { d.custom[id] = { id, name, items: tidy }; if (day >= 0 && workoutIdOn(d, day) !== id) d.put[day] = id; });
    toast(day < 0 ? `${name} saved. Choose a day for it below.` : `${name} saved`);
    go(back);
  };
  const remove = () => {
    const { custom, put } = p;
    editProfile((d) => { delete d.custom[id]; if (!builtIn) for (const k in d.put) if (d.put[k] === id) delete d.put[k]; });
    toast(builtIn ? 'Suggested workout restored' : 'Workout deleted', { label: 'Undo', run: () => editProfile((d) => { d.custom = custom; d.put = put; }) });
    go(back);
  };
  const leave = () => {
    if (dirty) toast('Changes not saved', { label: 'Undo', run: () => { stash = w; openEditor(id, day, back); } });
    go(back);
  };
  useEffect(() => { if (stash?.id === id) { setW(stash); stash = null; } }, [id]);
  return (
    <div className="narrow editor">
      <div className="askhead"><button className="link" data-a="cancel" onClick={leave}>Cancel</button><button className="go" data-a="save" disabled={!items.length} onClick={save}>Save</button></div>
      <h1>{saved || builtIn ? 'Edit workout' : 'New workout'}</h1>
      <label className="field"><span>Name</span><input id="wname" type="text" maxLength={LIMITS.name} value={w.name} placeholder="My workout" onChange={(e) => setW({ ...w, name: e.target.value })} /></label>
      <p className="soft">{items.length ? `${items.length} exercise${items.length > 1 ? 's' : ''}, ${plan.reduce((n, e) => n + e.n, 0)} sets, about ${minutes(p, plan)} minutes.` : 'Add your first exercise.'}</p>
      {items.length > 0 && (
        <ol className="card list items">
          {items.map((i, at) => <Line key={i.x} p={p} item={i} at={at} count={items.length} open={open === i.x} onOpen={() => setOpen(open === i.x ? null : i.x)} onMove={(by) => move(at, by)}
            onChange={(c) => set(items.map((z) => (z.x === i.x ? { ...z, ...c } : z)))} onRemove={() => { set(items.filter((z) => z.x !== i.x)); toast('Exercise removed', { label: 'Undo', run: () => set(items) }); }} />)}
        </ol>
      )}
      <button className={`big${items.length ? '' : ' go'}`} data-a="add" disabled={items.length >= LIMITS.items} onClick={() => setAdding(true)}>{items.length >= LIMITS.items ? `${LIMITS.items} exercises is the most` : 'Add an exercise'}</button>
      {saved && <div className="center"><button className="link" data-a="reset" onClick={remove}>{builtIn ? 'Go back to the suggested workout' : 'Delete this workout'}</button></div>}
      {adding && <Picker p={p} used={items.map((i) => i.x)} onClose={() => setAdding(false)} onPick={(x) => { set([...items, starting(x)]); setOpen(x.id); setAdding(false); }} />}
    </div>
  );
}
/** Edits that were cancelled, kept so the Undo button can bring them back. */
let stash: CustomWorkout | null = null;

export function Editor() {
  const { edit } = useUi();
  return edit ? <EditWorkout key={edit.id} {...edit} /> : null;
}
