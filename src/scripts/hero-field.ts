/**
 * Draws the hero photograph as one hundred crop rows on a canvas and lets each
 * row grow to the height set by the chosen pack. It only paints while moving.
 */
import { bands, isTagged, type Band, type Nutrient } from '../lib/rows';

const field = document.querySelector<HTMLElement>('[data-field]');
const canvas = field?.querySelector('canvas');
const image = field?.querySelector<HTMLImageElement>('img.ground');
const context = canvas?.getContext('2d');

if (field && canvas && image && context) {
  const inputs = [...document.querySelectorAll<HTMLInputElement>('input[name="analysis"]')];
  const status = field.querySelector<HTMLElement>('[data-status]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const style = getComputedStyle(document.documentElement);
  const colour = Object.fromEntries((['n', 'p', 'k'] as const).map((key) => [key, style.getPropertyValue(`--${key}`).trim()]));

  const height = new Float32Array(100);
  const from = new Float32Array(100);
  const target = new Float32Array(100);
  // A fixed, slight unevenness, so the rows read as planted and not as a chart.
  const uneven = Array.from({ length: 100 }, (_, i) => Math.sin(i * 12.9898) * 0.012);
  let owner: Nutrient[] = [];
  let started = 0;
  let frame = 0;

  const room = () => (matchMedia('(max-width: 760px)').matches ? 60 : 88);

  const paint = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const tall = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== tall) {
      canvas.width = width;
      canvas.height = tall;
    }
    context.clearRect(0, 0, width, tall);

    const scale = Math.max(width / image.naturalWidth, tall / image.naturalHeight);
    const cropX = (image.naturalWidth - width / scale) / 2;
    const furrow = Math.max(1, Math.round(width / 900));
    const reach = tall - room() * ratio;
    const cap = Math.round(7 * ratio);

    for (let i = 0; i < 100; i += 1) {
      const left = Math.round((i / 100) * width);
      const right = Math.round(((i + 1) / 100) * width);
      const edge = i > 0 && owner[i] !== owner[i - 1] ? furrow * 3 : 0;
      const x = left + edge;
      const w = right - x - furrow;
      const h = Math.round(height[i]! * reach);
      if (h <= 0 || w <= 0) continue;
      const y = tall - h;
      context.drawImage(image, cropX + x / scale, image.naturalHeight - h / scale, w / scale, h / scale, x, y, w, h);
      const key = owner[i]!;
      if (key === 'rest') {
        context.fillStyle = 'rgba(18, 26, 63, 0.42)';
        context.fillRect(x, y, w, h);
      } else {
        context.fillStyle = colour[key]!;
        context.fillRect(x, y, w, cap);
      }
    }
  };

  const tick = (now: number) => {
    let moving = false;
    for (let i = 0; i < 100; i += 1) {
      const t = Math.min(1, Math.max(0, (now - started - i * 5) / 750));
      const eased = 1 - (1 - t) ** 4;
      height[i] = from[i]! + (target[i]! - from[i]!) * eased;
      if (t < 1) moving = true;
    }
    paint();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };

  const grow = (list: Band[]) => {
    owner = list.flatMap((band) => Array<Nutrient>(band.count).fill(band.key));
    list.forEach((band) => {
      for (let i = band.start; i < band.start + band.count; i += 1) target[i] = band.height + uneven[i]!;
    });
    from.set(height);
    cancelAnimationFrame(frame);
    if (calm.matches) {
      height.set(target);
      paint();
      return;
    }
    started = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const show = (input: HTMLInputElement, announce: boolean) => {
    const list = bands({ n: Number(input.dataset.n), p: Number(input.dataset.p), k: Number(input.dataset.k) });
    list.forEach((band) => {
      const tag = field.querySelector<HTMLElement>(`[data-tag="${band.key}"]`);
      if (!tag) return;
      tag.hidden = !isTagged(band);
      tag.style.setProperty('--x', String(band.start));
      tag.style.setProperty('--h', String(band.height));
      tag.querySelector('b')!.textContent = String(band.count);
    });
    field.querySelectorAll<HTMLElement>('[data-pack]').forEach((pack) => {
      pack.hidden = pack.dataset.pack !== input.value;
    });
    if (announce && status) status.textContent = input.dataset.say ?? '';
    grow(list);
  };

  const start = () => {
    field.classList.add('is-live');
    show(inputs.find((input) => input.checked) ?? inputs[0]!, false);
    new ResizeObserver(() => {
      if (!frame) paint();
    }).observe(canvas);
  };

  inputs.forEach((input) => input.addEventListener('change', () => show(input, true)));
  image.decode().then(start, () => undefined);
}
