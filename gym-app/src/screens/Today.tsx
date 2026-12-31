import { useRef, useState } from 'react';
import { Both, Figure, sideOf } from '../components/Body';
import { Alternatives, Choice, Cues, NeedsDoctor, Points, Sheet } from '../components/bits';
import { Man } from '../components/Body';
import { DAY_NAMES, shortDay } from '../data/workouts';
import { today } from '../logic/dates';
import { doneCount, planOn, sessionOn, show, streak, streakGoal, target } from '../logic/log';
import { about, coolList, coolTime, dose, isBlocked, isSetUp, minutes, musclesOf, nextDay, tintOn, titleOf, warmList, warmTime, weekNo, workoutOn } from '../logic/plan';
import type { AppState, Item, Ready } from '../types';
import { editSession, focusOn, go, setUi, useApp, useUi } from '../store';
import { openEditor } from './Editor';
import { resumeSetup } from './Setup';
import { begin } from './Workout';

export function WeekBar({ s, sel }: { s: AppState; sel: number }) {
  return (
    <div className="bar" role="group" aria-label="Choose a day">
      {DAY_NAMES.map((name, d) => {
        const w = workoutOn(s.p, d), items = w ? planOn(s, d) : [], total = items.reduce((t, e) => t + e.n, 0), done = items.reduce((t, e) => t + Math.min(e.n, doneCount(s, d, e)), 0), now = d === today();
        return (
          <button key={d} className={`${w?.tint ?? 'rest'}${now ? ' now' : ''}`} data-day={d} aria-pressed={d === sel} onClick={() => { setUi({ sel: d }); focusOn(`[data-day="${d}"]`); }}
            aria-label={`${name}${now ? ', today' : ''}: ${w ? `${titleOf(w)}, ${done} of ${total} sets done` : 'rest day'}`}>
            <i style={{ '--n': d, height: w ? Math.min(100, 42 + total * 3) : undefined }} />
            {w && <b className={done && done < total ? 'part' : undefined}>{done ? (done >= total ? '✓' : `${done}/${total}`) : total}</b>}
            <span>{shortDay(d)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Swipe left or right on the poster to change day. */
function useSwipe(sel: number) {
  const from = useRef<[number, number] | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { from.current = [e.touches[0].clientX, e.touches[0].clientY]; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!from.current) return;
      const x = e.changedTouches[0].clientX - from.current[0], y = e.changedTouches[0].clientY - from.current[1];
      from.current = null;
      if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) setUi({ sel: (sel + (x < 0 ? 1 : 6)) % 7 });
    },
  };
}

function Details({ s, day, q, onClose }: { s: AppState; day: number; q: number; onClose: () => void }) {
  const items = planOn(s, day), e = items.find((z) => z.q === q), w = workoutOn(s.p, day);
  if (!e || !w) return null;
  return (
    <Sheet label="Exercise details" tint={w.tint} onClose={onClose}>
      <h1 className="small">{e.x.name}</h1>
      <p className="soft">{about(e.x)}</p>
      <p className="num" style={{ fontSize: 32 }}>{dose(e)}, rest {e.r} s</p>
      <p className="tip">{target(s, day, e).why}</p>
      <div className="how"><div><Cues x={e.x} /></div><Man muscles={musclesOf(e.x).slice(0, 1)} /></div>
      <h2>Alternatives</h2>
      <Alternatives p={s.p} item={e} workoutId={w.id} all={items} />
      <button className="go big" data-a="close" style={{ marginTop: 16 }} onClick={onClose}>Close</button>
    </Sheet>
  );
}

function Row({ s, day, e, onOpen }: { s: AppState; day: number; e: Item; onOpen: () => void }) {
  const n = doneCount(s, day, e), goal = target(s, day, e), muscles = musclesOf(e.x);
  return (
    <button className="row x" data-info={e.q} onClick={onOpen}>
      <Figure map={sideOf(muscles)} muscles={muscles} />
      <span><b>{e.x.name}</b><span className="soft">{n ? `${n} of ${e.n} sets done` : goal.w ? `${e.x.muscle}, aim for ${show(goal.w, s.p.unit)} ${s.p.unit}` : about(e.x)}</span></span>
      <span className="num">{n >= e.n ? '✓' : dose(e)}</span>
    </button>
  );
}

function RestCards({ next }: { next: string }) {
  return (
    <div className="trio">
      <div className="card"><h2>Why rest?</h2><p className="flush">Muscle is built between sessions. A full day off lets joints, tendons and sleep catch up before your next workout.</p></div>
      <div className="card"><h2>Do</h2><Points list={['Sleep 7–9 hours.', 'Walk for 20–40 minutes if you feel stiff. Keep it easy.', 'Eat as much protein as on training days.', 'Stretch for 10 minutes if you like.']} /></div>
      <div className="card"><h2>Skip</h2><Points list={['Lifting, “light” gym sessions and abs circuits.', 'Hard running or sport.', `Making up a missed workout. Pick up again on ${next}.`]} /></div>
    </div>
  );
}

export function Today() {
  const s = useApp(), { sel } = useUi(), [open, setOpen] = useState<number | null>(null), swipe = useSwipe(sel);
  const { p } = s;
  if (isBlocked(p)) return <section className="wrap"><NeedsDoctor /></section>;
  const w = workoutOn(p, sel), items = w ? planOn(s, sel) : [], week = weekNo(p), weeks = streak(s), next = nextDay(p, sel);
  const total = items.reduce((t, e) => t + e.n, 0), done = items.reduce((t, e) => t + Math.min(e.n, doneCount(s, sel, e)), 0);
  const ready: Ready = sessionOn(s, sel)?.ready ?? 'ok', muscles = [...new Set(items.flatMap((e) => musclesOf(e.x)))];
  const name = w?.name ?? 'Rest day', focus = w?.focus ?? 'No gym';
  return (
    <div className="wrap stack">
      {!isSetUp(p) && (
        <div className="notice"><p><b>This is a beginner preview.</b> Answer a few questions to get your own plan.</p><button className="go" data-a="setup" onClick={resumeSetup}>Finish setup</button></div>
      )}
      <WeekBar s={s} sel={sel} />
      <section className={`hero knurl ${tintOn(p, sel)}`} {...swipe}>
        <div className="huge" aria-hidden="true">{name.split(' ')[0]}</div>
        <Both muscles={muscles} />
        <div>
          <h1 className={name.length > 9 ? 'long' : undefined}>{name}</h1>
          <p className="sub">{focus[0].toUpperCase() + focus.slice(1)}</p>
          {w && (
            <div className="dock">
              <div className="facts">
                <div><b>{minutes(p, items)}</b><span>minutes</span></div>
                <div><b>{total}</b><span>sets</span></div>
                <div><b>{week}/8</b><span>{week === 8 ? 'deload week' : 'program week'}</span></div>
              </div>
              <button className="big" data-a="start" onClick={() => { begin(sel); go('workout'); }}>
                {done >= total ? 'Review workout' : done ? `Continue, ${done} of ${total} done` : sel === today() ? 'Start workout' : `Start ${DAY_NAMES[sel]}’s workout`}
              </button>
            </div>
          )}
        </div>
      </section>
      {weeks > 0 && <div className="card streak"><span className="num">{weeks}</span><span><b>week{weeks > 1 ? 's' : ''} in a row</b><br /><span className="soft">with {streakGoal(s)} or more workouts</span></span></div>}
      {!w ? <RestCards next={DAY_NAMES[next]} /> : (
        <div className="duo">
          <div className="stack">
            <div className="card list">{items.map((e) => <Row key={e.x.id} s={s} day={sel} e={e} onOpen={() => setOpen(e.q)} />)}</div>
            <button className="wide" data-a="edit" onClick={() => openEditor(w.id, sel, 'train')}>Edit this workout</button>
          </div>
          <div className="stack">
            <div className="card">
              <h2>How do you feel?</h2>
              <Choice<Ready> label="How do you feel?" options={[['ok', 'Ready'], ['sore', 'Sore'], ['pain', 'Joint pain']]} value={ready} onPick={(v) => editSession(sel, (t) => { t.ready = v; })} />
              {ready === 'sore' && <p className="after">One set is removed from the longer exercises. If soreness still changes how you move after the warm-up, train another day.</p>}
              {ready === 'pain' && <p className="after"><b>Don’t train through joint pain.</b> Swap to a pain-free lift, keep it light, or stop. See a professional if it is sharp, swollen or lasts over 2 weeks.</p>}
            </div>
            <div className="card"><h2>Why this order?</h2><p className="flush">{w.why}</p></div>
            <div className="card">
              <h2>Warm up, then cool down</h2>
              <p className="soft">{warmTime(p)} before. The guided workout ticks these off with you.</p>
              <Points list={warmList(p, w.kind)} />
              <p className="soft" style={{ marginTop: 12 }}>{coolTime(p)} after</p>
              <Points list={coolList(p, w.kind)} />
            </div>
          </div>
        </div>
      )}
      {open != null && <Details s={s} day={sel} q={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
