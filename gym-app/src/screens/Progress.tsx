import { useEffect, useRef, useState } from 'react';
import { Both } from '../components/Body';
import { DAY_NAMES } from '../data/workouts';
import { iso, monday, fromIso, shortDate, today } from '../logic/dates';
import { countSets, doneSets, history, inWeek, isStalled, knownExercise, LB, live, sessionName, sessionTint, show, trend, volume } from '../logic/log';
import { tintOn } from '../logic/plan';
import type { AppState, Session } from '../types';
import { deleteSession, go, setUi, useApp, useUi } from '../store';

// Rough weights, in kg
const THINGS: [number, string][] = [[500, 'a grand piano'], [1500, 'a family car'], [6000, 'an elephant'], [12000, 'a double-decker bus'], [41000, 'an empty Boeing 737'], [150000, 'a blue whale'], [420000, 'the International Space Station']];

function Lifted({ s, tint }: { s: AppState; tint: string }) {
  const { unit } = s.p, kg = live(s).reduce((n, t) => n + volume(t), 0);
  if (!kg) return null;
  const at = THINGS.findIndex((x) => x[0] > kg), next = THINGS[at], passed = THINGS[(at < 0 ? THINGS.length : at) - 1], text = (v: number) => Math.round(unit === 'lb' ? v * LB : v).toLocaleString();
  return (
    <div className={`tons knurl ${tint}`}>
      <div className="num">{text(kg)}</div>
      <p>{unit} lifted so far{passed && `. That’s more than ${passed[1]}`}.{next && ` Next up: ${next[1]}, about ${text(next[0])} ${unit}.`}</p>
      {next && <div className="track"><i style={{ width: `${(kg / next[0]) * 100}%` }} /></div>}
    </div>
  );
}

function Chart({ s, id }: { s: AppState; id: string }) {
  const ref = useRef<SVGSVGElement>(null), [width, setWidth] = useState(0), { points } = trend(s, id), H = 240;
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const o = new ResizeObserver(() => setWidth(box.clientWidth));
    o.observe(box);
    return () => o.disconnect();
  }, []);
  const values = points.map((p) => p.v), low = Math.min(...values), high = Math.max(...values), room = Math.max((high - low) * 0.2, high * 0.05, 1), a = Math.max(0, low - room), b = high + room, z = points.length - 1;
  const x = (i: number) => (z ? 46 + (i * (width - 76)) / z : width / 2), y = (v: number) => 22 + ((b - v) / (b - a)) * (H - 60);
  return (
    <svg id="chart" ref={ref} role="img" aria-label={`Trend for ${knownExercise(s, id)?.name}, now ${values[z]?.toFixed(1)}`}>
      {width > 0 && points.length > 0 && (
        <>
          {[0, 0.5, 1].map((f) => { const v = a + (b - a) * f; return <g key={f}><line x1="46" x2={width} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x="0" y={y(v) + 5}>{Math.round(v)}</text></g>; })}
          <polyline fill="none" stroke="var(--hot)" strokeWidth="4" strokeLinejoin="round" points={points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
          {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="5" fill="var(--hot)"><title>{`${shortDate(p.d)}: ${p.v.toFixed(1)}`}</title></circle>)}
          <text x={x(z)} y={y(values[z]) - 13} textAnchor={z ? 'end' : 'middle'} className="latest">{values[z].toFixed(values[z] % 1 ? 1 : 0)}</text>
          <text x="46" y={H - 4}>{shortDate(points[0].d)}</text>
          {z > 0 && <text x={width} y={H - 4} textAnchor="end">{shortDate(points[z].d)}</text>}
        </>
      )}
    </svg>
  );
}

function SixWeeks({ sessions }: { sessions: Session[] }) {
  const weeks = Array.from({ length: 6 }, (_, r) => { const d = monday(new Date()); d.setDate(d.getDate() - 7 * (5 - r)); return iso(d); });
  return (
    <div className="cal">
      <span />{DAY_NAMES.map((d) => <span key={d}>{d[0]}</span>)}
      {weeks.map((w) => [
        <span key={w}>{shortDate(w)}</span>,
        ...DAY_NAMES.map((name, day) => { const t = sessions.find((z) => z.day === day && iso(monday(fromIso(z.d))) === w); return <i key={w + day} className={t ? `${sessionTint(t)} y` : ''} title={`${name}${t ? ', trained' : ''}`} />; }),
      ])}
    </div>
  );
}

export function Progress() {
  const s = useApp(), { sel } = useUi(), [picked, setPicked] = useState(''), { p } = s;
  const sessions = live(s).filter(countSets).sort((a, b) => (a.id < b.id ? 1 : -1));
  if (!sessions.length)
    return (
      <section className="wrap">
        <div className="hero knurl pull">
          <Both muscles={[]} />
          <div><h1 className="long">Your first set starts the chart</h1><p style={{ margin: '12px 0 24px' }}>Log a workout and this page fills with your strength trend, best lifts, stalled lifts and session history.</p><button className="big" data-a="open" onClick={() => { setUi({ sel: today() }); go('train'); }}>Go to today</button></div>
        </div>
      </section>
    );
  const ids = [...new Set(sessions.flatMap((t) => Object.keys(t.sets).filter((k) => doneSets(t, k).length)))].filter((id) => knownExercise(s, id));
  const id = ids.includes(picked) ? picked : [...ids].sort((a, b) => history(s, b).length - history(s, a).length)[0], x = knownExercise(s, id)!;
  const week = sessions.filter(inWeek), stalled = ids.filter((i) => isStalled(s, i));
  return (
    <div className="wrap stack">
      <h1>Your progress</h1>
      <Lifted s={s} tint={tintOn(p, sel)} />
      <div className="nums">
        <div className="card"><span className="num">{new Set(week.map((t) => t.day)).size}/{p.days.length}</span>workouts this week</div>
        <div className="card"><span className="num">{week.reduce((n, t) => n + countSets(t), 0)}</span>sets this week</div>
        <div className="card"><span className="num">{sessions.length}</span>workouts in total</div>
      </div>
      {stalled.length > 0 && <div className="notice"><p><b>Stalled for three sessions: {stalled.map((i) => knownExercise(s, i)!.name.toLowerCase()).join(', ')}.</b> Check sleep and food first. Then cut the weight 10% and rebuild, or swap the lift for 6–8 weeks.</p></div>}
      <div className="duo">
        <div className="card">
          <select id="chx" aria-label="Exercise" value={id} onChange={(e) => setPicked(e.target.value)}>{ids.map((i) => <option key={i} value={i}>{knownExercise(s, i)!.name}</option>)}</select>
          <p className="soft" style={{ margin: '16px 0 8px' }}>{trend(s, id).loaded ? `Estimated one-rep max, ${p.unit}` : x.hold ? 'Longest hold, seconds' : 'Best set, reps'}</p>
          <Chart s={s} id={id} />
        </div>
        <div className="card"><h2>Last six weeks</h2><SixWeeks sessions={sessions} /></div>
      </div>
      <h2 style={{ marginTop: 32 }}>Workouts</h2>
      <div className="card list">
        {sessions.slice(0, 60).map((t) => (
          <details className="past" key={t.id} data-h={t.id}>
            <summary><span>{sessionName(t)}<br /><span className="soft">{shortDate(t.d)}, {countSets(t)} sets</span></span></summary>
            {Object.keys(t.sets).filter((k) => doneSets(t, k).length).map((k) => <div key={k} style={{ marginBottom: 8 }}><b>{knownExercise(s, k)?.name}</b><br /><span className="soft">{doneSets(t, k).map((r) => `${r.w ? `${show(r.w, p.unit)} × ` : ''}${r.r}`).join(', ')}</span></div>)}
            <button data-del={t.id} style={{ margin: '8px 0 16px' }} onClick={() => deleteSession(t)}>Delete workout</button>
          </details>
        ))}
      </div>
    </div>
  );
}
