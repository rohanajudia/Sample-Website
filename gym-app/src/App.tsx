import { useEffect, type FC } from 'react';
import { Toast } from './components/bits';
import { RestPill } from './components/timer';
import { tintOn } from './logic/plan';
import { Editor } from './screens/Editor';
import { Guide } from './screens/Guide';
import { Plan } from './screens/Plan';
import { Progress } from './screens/Progress';
import { Setup } from './screens/Setup';
import { Today } from './screens/Today';
import { Workout } from './screens/Workout';
import { go, route, useApp, useUi, type View } from './store';

const SCREENS: Record<View, FC> = { assess: Setup, train: Today, week: Plan, progress: Progress, guide: Guide, workout: Workout, edit: Editor };
const NAV: [View, string, string][] = [
  ['train', 'Today', 'M2 12h20M6 7v10M18 7v10M9.5 5v14M14.5 5v14'],
  ['week', 'Plan', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'],
  ['progress', 'Progress', 'M3 18l6-6 4 4 8-9M15 7h6v6'],
  ['guide', 'Guide', 'M12 6v14M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1z'],
  ['assess', 'You', 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-5 4-7 8-7s7 2 8 7'],
];

export function App() {
  const { view, step, sel, work } = useUi(), { p } = useApp(), Screen = SCREENS[view];
  const focus = view === 'workout' || view === 'edit' || (view === 'assess' && step != null);
  const tint = view === 'assess' && step != null ? 'push' : tintOn(p, view === 'workout' && work ? work.day : sel);
  useEffect(() => {
    addEventListener('hashchange', route);
    return () => removeEventListener('hashchange', route);
  }, []);
  useEffect(() => { document.body.className = `${tint}${focus ? ' focus' : ''}`; }, [tint, focus]);
  return (
    <>
      <header id="top" className="wrap">
        <p className="brand">Gym coach</p>
        <nav id="nav" aria-label="Main">
          {NAV.map(([to, label, d]) => (
            <a key={to} href={`#${to}`} aria-current={to === view ? 'page' : undefined} onClick={(e) => { if (to === view) { e.preventDefault(); go(to); } }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>{label}</a>
          ))}
        </nav>
      </header>
      <main id="main" className="in"><Screen key={view} /></main>
      <footer id="foot"><div className="wrap">Saved on this phone. General guidance for healthy adults, not medical advice. Stop for sharp pain, chest pain, dizziness or faintness and get it checked.</div></footer>
      <Toast />
      <RestPill />
    </>
  );
}
