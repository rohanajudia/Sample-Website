import { useEffect, useRef } from 'react';
import { Both } from '../components/Body';
import { NeedsDoctor, Points, WeightBox } from '../components/bits';
import { BackupCard } from '../components/Backup';
import { DayPicker } from '../components/DayPicker';
import { QUESTIONS, type Question } from '../data/questions';
import { shortDay } from '../data/workouts';
import { today } from '../logic/dates';
import { show } from '../logic/log';
import { isBlocked, isSetUp, levelOf, planNotes } from '../logic/plan';
import type { Profile } from '../types';
import { editProfile, focusOn, getApp, getUi, go, setUi, useApp, useUi } from '../store';

const LAST = QUESTIONS.length; // the body-weight step comes after the questions

const answerOf = (p: Profile, q: Question): string | string[] | undefined => (q.k === 'goal' ? p.goal : q.k === 'days' ? undefined : p.a[q.k]);
function answerText(p: Profile, q: Question): string {
  if (q.k === 'days') return p.days.map(shortDay).join(', ');
  const v = answerOf(p, q), name = (x: string) => q.o.find((o) => o[0] === x)?.[1] ?? '';
  return Array.isArray(v) ? v.map(name).join(', ') || 'None' : v ? name(v) : q.multi ? 'None' : 'Not answered';
}

function advance() {
  const { editing, step } = getUi();
  setUi(editing ? { editing: false, step: null } : { step: (step ?? 0) + 1 });
  scrollTo(0, 0);
  focusOn('#qh');
}
function skip() { setUi({ step: null }); go('train'); }

function Welcome() {
  return (
    <div className="welcome push knurl">
      <Both muscles={['Chest', 'Side delts', 'Front delts', 'Biceps', 'Abs', 'Quads', 'Back', 'Glutes', 'Calves']} />
      <div>
        <h1>Your days. Your plan.</h1>
        <p style={{ margin: '16px 0 0', fontSize: 20 }}>Pick your training days, answer a few quick questions and get a plan built around you.</p>
        <button className="big" data-a="meet" onClick={() => { setUi({ welcomed: true }); scrollTo(0, 0); }}>Build my plan</button>
        <div className="center"><button className="link" data-a="skip" onClick={skip}>Look around first</button></div>
      </div>
    </div>
  );
}

function LoadedBar({ n }: { n: number }) {
  return (
    <div className="load" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={LAST + 1} aria-valuenow={n}>
      {Array.from({ length: n }, (_, i) => <i key={i} className={['push', 'pull', 'legs'][i % 3]} style={{ '--i': i }} />)}
    </div>
  );
}

const Scores = ({ p }: { p: Profile }) => (
  <>
    {levelOf(p).parts.map(([label, points, max]) => (
      <div className="score" key={label}><span>{label}</span><b>{points} of {max}</b><div><i style={{ width: `${(points / max) * 100}%` }} /></div></div>
    ))}
    <p className="soft flush">Intermediate needs 5 of 9 points, at least 3 months of lifting and recent training.</p>
  </>
);

function Question({ q, p }: { q: Question; p: Profile }) {
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (q.k === 'days') return <div className="opts"><DayPicker days={p.days} onChange={(days) => editProfile((d) => { d.days = days; })} /></div>;
  const value = answerOf(p, q), key = q.k;
  const pick = (v: string) => {
    editProfile((d) => {
      if (key === 'goal') d.goal = v as Profile['goal'];
      else if (q.multi) {
        const list = (d.a[key] as string[] | undefined) ?? [];
        Object.assign(d.a, { [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
        if (key === 'flag') d.a.cleared = false;
      } else Object.assign(d.a, { [key]: v });
    });
    if (q.multi) return;
    // A short pause shows which answer was chosen before the next question.
    clearTimeout(timer.current);
    timer.current = window.setTimeout(advance, 220);
  };
  // The goal has a default, so it only looks chosen once the person has been here before.
  const fresh = key === 'goal' && p.a.time == null;
  return (
    <div className="opts">
      {q.o.map(([v, label]) => (
        <button key={v} data-q={q.k} data-v={v} aria-pressed={q.multi ? !!value?.includes(v) : !fresh && value === v} onClick={() => pick(v)}>{label}</button>
      ))}
    </div>
  );
}

function Steps({ p, step, editing }: { p: Profile; step: number; editing: boolean }) {
  if (step > LAST)
    return (
      <div className="ask">
        <LoadedBar n={LAST + 1} />
        <p className="soft">Your level</p>
        <h1 className="result">{levelOf(p).intermediate ? 'Intermediate' : 'Beginner'}</h1>
        <div className="card"><Scores p={p} /></div>
        <div style={{ margin: '24px 0' }}><Points list={planNotes(p)} /></div>
        {isBlocked(p) ? <NeedsDoctor /> : <button className="go big" data-a="open" onClick={() => { setUi({ step: null, sel: today() }); go('train'); }}>See my plan</button>}
      </div>
    );
  const units = step === LAST, q = QUESTIONS[step];
  const back = () => { setUi(editing ? { editing: false, step: null } : { step: step - 1 }); scrollTo(0, 0); };
  const next = () => {
    if (!units && q.multi && !answerOf(p, q)) editProfile((d) => { Object.assign(d.a, { [q.k]: [] }); });
    advance();
  };
  const chosen = units ? [] : answerOf(p, q);
  const label = units ? (editing ? 'Save' : 'Show my level') : q.k === 'days' ? (editing ? 'Done' : 'Continue') : chosen?.length ? 'Continue' : q.k === 'miss' ? 'Nothing missing' : 'None of these';
  return (
    <div className="ask">
      <div className="askhead">
        {editing || step ? <button className="link" data-a="back" onClick={back}>Back</button> : <span className="gapbox" />}
        <span className="soft">{editing ? '' : `${step + 1} of ${LAST + 1}`}</span>
        {editing ? <span className="gapbox" /> : <button className="link" data-a="skip" onClick={skip}>Skip for now</button>}
      </div>
      {editing ? <div style={{ height: 32 }} /> : <LoadedBar n={step} />}
      <h1 id="qh" tabIndex={-1}>{units ? 'What do you weigh?' : q.q}</h1>
      {units ? (
        <>
          <p className="soft hint">Optional. It sets your protein target.</p>
          <div className="opts">
            <div className="seg" role="group" aria-label="Units">
              {(['kg', 'lb'] as const).map((u) => <button key={u} data-unit={u} aria-pressed={p.unit === u} onClick={() => editProfile((d) => { d.unit = u; })}>{u}</button>)}
            </div>
            <WeightBox id="bw" label={`Body weight in ${p.unit}`} placeholder={`Body weight in ${p.unit}`} kg={p.bw} unit={p.unit} onKg={(v) => editProfile((d) => { d.bw = v; })} onEnter={next} />
          </div>
        </>
      ) : (
        <>
          {q.multi && <p className="soft hint">Choose all that apply.</p>}
          {q.k === 'days' && <p className="soft hint">Choose 2 to 6. Your plan rearranges itself around them.</p>}
          <Question key={q.k} q={q} p={p} />
        </>
      )}
      {(units || q.multi || q.k === 'days') && <button className="go big" data-a="next" onClick={next}>{label}</button>}
    </div>
  );
}

function You({ p }: { p: Profile }) {
  const edit = (step: number) => { setUi({ step, editing: true }); scrollTo(0, 0); };
  return (
    <section className="wrap stack">
      <h1>{levelOf(p).intermediate ? 'Intermediate' : 'Beginner'} lifter</h1>
      <div className="duo">
        <div className="card list">
          {QUESTIONS.map((q, i) => (
            <button className="row" key={q.k} data-edit={i} onClick={() => edit(i)}><span><span className="soft">{q.q}</span><b>{answerText(p, q)}</b></span><span className="soft">Edit</span></button>
          ))}
          <button className="row" data-edit={LAST} onClick={() => edit(LAST)}><span><span className="soft">Units and body weight</span><b>{p.bw ? `${show(p.bw, p.unit)} ${p.unit}` : `${p.unit}, weight not set`}</b></span><span className="soft">Edit</span></button>
        </div>
        <div className="stack">
          {isBlocked(p) && <NeedsDoctor />}
          <div className="card"><h2>What this changes</h2><Points list={planNotes(p)} /></div>
          <BackupCard />
          <div className="card"><h2>How you scored</h2><Scores p={p} /></div>
        </div>
      </div>
    </section>
  );
}

export function Setup() {
  const { p } = useApp(), { step, editing, welcomed } = useUi();
  if (step == null) return <You p={p} />;
  if (!step && !welcomed && !editing && !Object.keys(p.a).some((k) => k !== 'cleared')) return <Welcome />;
  return <Steps key={step} p={p} step={step} editing={editing} />;
}
/** Where setup should continue: the first question without an answer. */
export function resumeSetup() {
  const { p } = getApp(), at = QUESTIONS.findIndex((q) => (q.k === 'goal' || q.k === 'days' ? !Object.keys(p.a).length : p.a[q.k] == null));
  setUi({ step: isSetUp(p) ? null : Math.max(0, at), welcomed: true });
  go('assess');
}
