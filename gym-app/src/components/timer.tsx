import { useEffect, useState } from 'react';
import { clock } from '../logic/dates';
import { go, setUi, useUi } from '../store';

let audio: AudioContext | null = null;
function tone(frequency: number, seconds: number) {
  if (!audio) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    g.gain.value = 0.15;
    o.frequency.value = frequency;
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + seconds);
  } catch { /* no sound */ }
}
export const chime = {
  /** Browsers only allow sound after a tap, so this runs when a set is logged. */
  unlock() { try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound */ } },
  tick: () => tone(600, 0.08),
  end() { try { navigator.vibrate?.([200, 100, 200]); } catch { /* not supported */ } tone(980, 0.4); },
};

/** The time, updated four times a second while `on`. */
export function useNow(on: boolean): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [on]);
  return now;
}

/** Counts down out loud, and shows the time left on every other screen. */
export function RestPill() {
  const { work, view } = useUi(), end = work?.rest?.end ?? 0, now = useNow(end > 0);
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : null;
  const [heard, setHeard] = useState<number | null>(null);
  useEffect(() => {
    // Only sound for a change seen while counting, not when the page opens with a finished rest.
    if (left === heard) return;
    if (left === 0 && heard) chime.end();
    else if (left && left <= 3) chime.tick();
    setHeard(left);
  }, [left, heard]);
  if (!work || left == null || view === 'workout') return null;
  return <button id="pill" onClick={() => { setUi({ sel: work.day }); go('workout'); }}>{left ? `Rest ${clock(left)}. Back to workout` : 'Rest over. Back to workout'}</button>;
}
