import { Points } from '../components/bits';
import { guide } from '../data/guide';
import { useApp } from '../store';

export const Guide = () => (
  <div className="wrap stack">
    <h1>Train smart</h1>
    <div className="guide">{guide(useApp().p.bw).map(([title, points], i) => <details className="card" key={title} open={i < 2}><summary>{title}</summary><Points list={points} /></details>)}</div>
  </div>
);
