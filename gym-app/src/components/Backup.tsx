import { useRef, useState } from 'react';
import { shortDate, iso } from '../logic/dates';
import { countSets, live } from '../logic/log';
import { backupText, mergeBackup, readBackup } from '../logic/saved';
import type { AppState } from '../types';
import { getApp, replaceApp, setUi, toast } from '../store';
import { Sheet } from './bits';

async function saveBackup() {
  const file = new File([backupText(getApp())], `gym-coach-backup-${iso(new Date())}.json`, { type: 'application/json' });
  // On a phone the share menu can save to Files or Drive, or send it to yourself.
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast('Backup saved to your downloads');
}
const logged = (s: AppState) => live(s).filter(countSets).sort((a, b) => (a.d < b.d ? -1 : 1));

export function BackupCard() {
  const input = useRef<HTMLInputElement>(null), [found, setFound] = useState<AppState | null>(null);
  const open = async (file: File | undefined) => {
    if (!file) return;
    const s = file.size < 2e7 ? readBackup(await file.text()) : null;
    if (s) setFound(s); else toast('That file isn’t a Gym coach backup');
  };
  const use = (next: AppState, text: string) => {
    const before = getApp();
    replaceApp(next);
    setUi({ work: null });
    setFound(null);
    toast(text, { label: 'Undo', run: () => replaceApp(before) });
  };
  const list = found ? logged(found) : [], here = logged(getApp()).length;
  return (
    <div className="card">
      <h2>Backup</h2>
      <p>Your workouts are saved only on this phone. Save a backup file now and then, or before you change phones.</p>
      <div className="acts"><button className="go" data-a="backup" onClick={saveBackup}>Save a backup</button><button data-a="restore" onClick={() => input.current?.click()}>Restore</button></div>
      <input ref={input} id="restore" type="file" accept=".json,application/json" hidden onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
      {found && (
        <Sheet label="Restore a backup" onClose={() => setFound(null)}>
          <h1 className="small">Restore a backup</h1>
          <p style={{ marginTop: 16 }}>{list.length ? `This file has ${list.length} workout${list.length > 1 ? 's' : ''}, from ${shortDate(list[0].d)} to ${shortDate(list[list.length - 1].d)}.` : 'This file has your settings but no logged workouts.'} This phone has {here}.</p>
          <div className="stack">
            <button className="go big" data-a="replace" onClick={() => use(found, 'Backup restored')}>Replace what’s here</button>
            <button className="big" data-a="merge" onClick={() => use(mergeBackup(getApp(), found), 'Workouts added')}>Only add its workouts</button>
            <div className="center"><button className="link" onClick={() => setFound(null)}>Cancel</button></div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
