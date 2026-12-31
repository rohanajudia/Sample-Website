import { useEffect, useRef, useState, type ReactNode } from 'react';
import { irritates, irritatesText, hasGear } from '../logic/plan';
import { show, toKg, toNumber } from '../logic/log';
import type { Exercise, Item, Profile, Unit } from '../types';
import { editProfile, getUi, hideToast, setWork, toast, useToast } from '../store';

export const Points = ({ list }: { list: string[] }) => <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>;

/** A row of buttons where one is chosen. `name` becomes the data attribute. */
export function Choice<T extends string>({ options, value, onPick, label }: { options: [T, string][]; value?: T; onPick: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} data-pick={v} aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>)}
    </div>
  );
}

export function Cues({ x }: { x: Exercise }) {
  if (!x.cue) return <p className="soft">You added this exercise, so there are no instructions for it.</p>;
  return (
    <>
      <ol className="cue">{x.cue.split(/(?<=\.) (?=[A-Z])/).map((c) => <li key={c}>{c}</li>)}</ol>
      <p><b>Avoid:</b> {x.avoid}</p>
    </>
  );
}

/** Other exercises for the same place in the workout, with a button to swap each one in. */
export function Alternatives({ p, item, workoutId, all, onSwap }: { p: Profile; item: Item; workoutId: string; all: Item[]; onSwap?: () => void }) {
  if (!item.options.length) return <p className="soft">No other exercise fits here. Edit the workout to choose any exercise.</p>;
  const swap = (x: Exercise) => {
    editProfile((d) => {
      const custom = d.custom[workoutId];
      if (custom) custom.items[item.q].x = x.id;
      else d.swap[`${workoutId}-${item.q}`] = x.id;
    });
    if (getUi().work) setWork({ edit: null, rest: null });
    onSwap?.();
    toast(`${x.name} swapped in`);
  };
  return (
    <>
      {item.options.map((o) => {
        const hurts = irritates(p, o), why = hurts.length ? irritatesText(hurts) : !hasGear(p, o) ? 'Not at your gym' : all.some((z) => z.x.id === o.id) ? 'Already in this session' : '';
        return (
          <div className="alt" key={o.id}>
            <span><b>{o.name}</b><br /><span className="soft">{why || `${o.compound ? 'Compound' : 'Isolation'}, ${o.kind.toLowerCase()}`}</span></span>
            {!why && <button data-swap={item.q} onClick={() => swap(o)}>Swap in</button>}
          </div>
        );
      })}
    </>
  );
}

/** A dialog that closes with Escape, the backdrop or its own buttons. */
export function Sheet({ label, onClose, children, tint = '' }: { label: string; onClose: () => void; children: ReactNode; tint?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className={tint}>{children}</div>
    </dialog>
  );
}

export function Toast() {
  const t = useToast();
  return (
    <div id="toast" role="status" hidden={!t} style={t?.action ? undefined : { padding: '8px 16px' }}>
      {t?.text}
      {t?.action && <button onClick={() => { hideToast(); t.action?.run(); }}>{t.action.label}</button>}
    </div>
  );
}

/** A number box that lets you type freely, such as "62.", and reports the value as you go. */
export function NumberBox({ value, onValue, ...rest }: { value: number | null; onValue: (v: number | null) => void; id?: string; label: string; onEnter?: () => void; className?: string; max?: number; placeholder?: string }) {
  const { label, onEnter, ...props } = rest;
  const [typed, setText] = useState('');
  // What was typed, unless the value has since changed some other way, such as with the + button.
  const text = toNumber(typed) === value ? typed : value == null ? '' : String(value);
  return (
    <input {...props} type="number" inputMode="decimal" min="0" step="any" aria-label={label} value={text}
      onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') onEnter?.(); }}
      onChange={(e) => { setText(e.target.value); onValue(toNumber(e.target.value)); }} />
  );
}
/** The same for a weight, stored in kg and shown in the person's unit. */
export function WeightBox({ kg, unit, onKg, ...rest }: { kg: number | null; unit: Unit; onKg: (v: number | null) => void; id?: string; label: string; onEnter?: () => void; placeholder?: string }) {
  const shown = show(kg, unit);
  return <NumberBox {...rest} value={shown === '' ? null : Number(shown)} onValue={(v) => onKg(v == null ? null : toKg(String(v), unit))} />;
}
export const NeedsDoctor = () => (
  <div className="notice">
    <p><b>See a doctor before you start.</b> One of your health answers needs medical clearance before hard training. Your plan stays hidden until then.</p>
    <button className="go" data-a="clear" onClick={() => editProfile((p) => { p.a.cleared = true; })}>A doctor has cleared me to lift</button>
  </div>
);
