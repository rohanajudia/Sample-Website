/** Drops coloured weight plates down the screen. */
export function burst(count: number) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  document.getElementById('fx')?.remove();
  const box = document.createElement('div'), r = Math.random;
  box.id = 'fx';
  for (let i = 0; i < count; i++) {
    const plate = document.createElement('i');
    plate.style.cssText = `--x:${r() * 100}%;--c:var(--${['red', 'blue', 'yel'][i % 3]});--t:${1.4 + r() * 1.4}s;--w:${r() * 0.5}s;--r:${r() * 900 - 450}deg`;
    box.append(plate);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3600);
}
