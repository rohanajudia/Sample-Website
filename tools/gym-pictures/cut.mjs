// Takes a drawing off its light blue background and gives it the app's colours.
// The drawings have dark outlines, light blue around them and flat shadows on the floor. Each step below removes one kind of
// background. What the rules can't tell apart is pointed out for a single picture in hints.json.
import sharp from 'sharp';

const SHIRT = [222, 222, 226], SHORTS = [72, 74, 84], LINE = [150, 153, 163], SKIN = [246, 180, 141];
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
/** Soft end of a drawing that runs out of its frame, in pixels. */
const FADE = 34;

/**
 * Hints, in pixels of the original:
 *   keep   points in light areas that belong to the drawing, such as white shoes
 *   solid  boxes in which everything belongs to the drawing
 *   clear  points on a floor that looks like a machine or a mat, with how much its colour may vary
 *   empty  boxes with nothing worth keeping
 */
export async function cut(file, { keep = [], solid = [], clear = [], empty = [] } = {}) {
  const { data, info: { width: w, height: h } } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const N = w * h, lum = new Float32Array(N), hue = new Float32Array(N), sat = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2], top = Math.max(r, g, b), d = top - Math.min(r, g, b);
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = top ? d / top : 0;
    hue[i] = d ? ((top === r ? ((g - b) / d) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360 : 0;
  }
  const around = (i) => { const x = i % w; return [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w < N ? i + w : -1]; };
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;

  /* ---------- the background: a plane through the colours at the edge, refined with everything close to it ---------- */

  let plane = [0, 1, 2].map((c) => {
    const edge = [];
    for (let k = 0; k < w; k += 3) edge.push(data[(2 * w + k) * 3 + c], data[((h - 3) * w + k) * 3 + c], data[(k * w + 2) * 3 + c], data[(k * w + w - 3) * 3 + c]);
    return [middle(edge), 0, 0];
  });
  const back = (c, x, y) => plane[c][0] + plane[c][1] * x + plane[c][2] * y;
  /** How far a pixel is from the background's colour at that place. */
  const far = (i) => { const x = i % w, y = (i / w) | 0; return Math.hypot(data[i * 3] - back(0, x, y), data[i * 3 + 1] - back(1, x, y), data[i * 3 + 2] - back(2, x, y)); };
  for (let pass = 0; pass < 3; pass++) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    const sums = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let y = 1; y < h; y += 4) for (let x = 1; x < w; x += 4) {
      const i = y * w + x;
      if (far(i) > (pass ? 14 : 26)) continue;
      n++; sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y;
      for (let c = 0; c < 3; c++) { const v = data[i * 3 + c]; sums[c][0] += v; sums[c][1] += v * x; sums[c][2] += v * y; }
    }
    const det = n * (sxx * syy - sxy * sxy) - sx * (sx * syy - sxy * sy) + sy * (sx * sxy - sxx * sy);
    plane = sums.map(([a, b, c]) => [
      (a * (sxx * syy - sxy * sxy) - sx * (b * syy - sxy * c) + sy * (b * sxy - sxx * c)) / det,
      (n * (b * syy - c * sxy) - a * (sx * syy - sxy * sy) + sy * (sx * c - b * sy)) / det,
      (n * (sxx * c - sxy * b) - sx * (sx * c - b * sy) + a * (sx * sxy - sxx * sy)) / det,
    ]);
  }

  /* ---------- the ground: everything that is not the drawing ---------- */

  const ground = new Uint8Array(N), kept = new Uint8Array(N), stack = [];
  const grow = (ok) => { while (stack.length) { const i = stack.pop(); for (const j of around(i)) if (j >= 0 && !ground[j] && ok(j, i)) { ground[j] = 1; stack.push(j); } } };
  /** Marks the area around a point. */
  const fill = (x, y, ok, mark) => { const at = y * w + x, list = [at]; mark[at] = 1; for (let k = 0; k < list.length; k++) for (const j of around(list[k])) if (j >= 0 && !mark[j] && ok(j, at)) { mark[j] = 1; list.push(j); } };
  /** Connected areas that are neither ground nor kept. */
  const patches = (ok) => {
    const seen = new Uint8Array(N), all = [];
    for (let s = 0; s < N; s++) {
      if (ground[s] || kept[s] || seen[s] || !ok(s)) continue;
      const part = [s];
      seen[s] = 1;
      for (let k = 0; k < part.length; k++) for (const j of around(part[k])) if (j >= 0 && !ground[j] && !kept[j] && !seen[j] && ok(j)) { seen[j] = 1; part.push(j); }
      all.push(part);
    }
    return all;
  };

  for (const [x, y] of keep) {
    if (lum[y * w + x] < 165) throw new Error(`${x},${y} is not in a light area`);
    fill(x, y, (j) => lum[j] > 150, kept);
  }
  if (keep.length && kept.reduce((n, v) => n + v, 0) > 9000) throw new Error('The area to keep is not closed');

  // What can be reached from the edge without crossing an outline.
  const near = (j) => !kept[j] && far(j) < 15;
  for (let k = 0; k < w; k++) for (const i of [k, (h - 1) * w + k, k * w, k * w + w - 1]) if (near(i) && !ground[i]) { ground[i] = 1; stack.push(i); }
  grow(near);
  for (const [x0, y0, x1, y1] of solid) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!ground[y * w + x]) kept[y * w + x] = 1;

  // Gaps between arms, legs and machine parts have the background's blue. White shoes don't, and neither do their soles.
  const bluish = (i) => data[i * 3] <= data[i * 3 + 2] + 3;
  const light = patches((i) => lum[i] > 221 && bluish(i)).map((part) => {
    const mid = (of) => middle(part.map(of)), blue = mid((i) => sat[i]), tone = mid((i) => hue[i]);
    return { part, blue, white: blue < 0.095 && part.length > 190, metal: tone >= 205 && mid((i) => lum[i]) < 229, grey: tone >= 198 && mid(far) > 11 };
  });
  const shoe = new Uint8Array(N);
  for (const { part, white } of light) if (white) for (const i of part) shoe[i] = 1;
  const byShoe = (part) => part.some((i) => {
    const x = i % w, y = (i / w) | 0;
    for (let v = -6; v <= 6; v += 2) for (let u = -6; u <= 6; u += 2) if (inside(x + u, y + v) && shoe[(y + v) * w + x + u]) return true;
    return false;
  });
  // The shaded side of a white shoe is as blue as a gap, so the whole area inside its outline stays.
  for (const { part, white } of light) if (white) {
    const list = [...part], mine = new Uint8Array(N), most = 5200;
    for (const i of part) mine[i] = 1;
    for (let k = 0; k < list.length && list.length < most; k++) for (const j of around(list[k])) if (j >= 0 && !mine[j] && !ground[j] && lum[j] > 172 && bluish(j)) { mine[j] = 1; list.push(j); }
    if (list.length < most) for (const i of list) kept[i] = 1;
  }
  for (const { part, grey, white } of light) if (!white && grey && part.length < 700 && byShoe(part)) for (const i of part) kept[i] = 1;
  // A shine on metal has no dark line around it. A gap does.
  const lined = (part) => {
    let rim = 0, dark = 0;
    for (const i of part) if (around(i).some((j) => j >= 0 && lum[j] <= 221)) {
      const x = i % w, y = (i / w) | 0;
      let found = 0;
      for (let v = -4; v <= 4 && !found; v++) for (let u = -4; u <= 4 && !found; u++) if (inside(x + u, y + v) && lum[(y + v) * w + x + u] < 118) found = 1;
      rim++;
      dark += found;
    }
    return rim && dark / rim > 0.86;
  };
  for (const { part, blue, white, metal } of light) if (!white && !metal && !kept[part[0]] && blue > 0.075 && (blue > 0.1 || (!byShoe(part) && lined(part)))) for (const i of part) { ground[i] = 1; stack.push(i); }
  grow((j) => near(j) && sat[j] > 0.1);

  // Shadows and floors have no outline, so they run into the background.
  for (let i = 0; i < N; i++) if (ground[i]) stack.push(i);
  grow((j, i) => !kept[j] && lum[j] > 112 && Math.abs(lum[j] - lum[i]) < 26 && hue[j] > 185 && hue[j] < 206 && sat[j] > 0.13 + 0.09 * clamp((190 - lum[j]) / 40) && sat[j] < 0.42);
  for (const [x, y, vary = 24] of clear) {
    const area = new Uint8Array(N);
    fill(x, y, (j, at) => !kept[j] && Math.hypot(...[0, 1, 2].map((c) => data[j * 3 + c] - data[at * 3 + c])) < vary, area);
    for (let i = 0; i < N; i++) if (area[i]) ground[i] = 1;
  }
  // A floor seen through a machine has the colour of the floor around it.
  const floor = [];
  for (let i = 0; i < N; i++) if (ground[i] && lum[i] > 112 && lum[i] < 165) floor.push(i);
  if (floor.length > 1500) {
    const [r, g, b] = [0, 1, 2].map((c) => middle(floor.map((i) => data[i * 3 + c]))), s = middle(floor.map((i) => sat[i]));
    for (const part of patches((i) => Math.hypot(data[i * 3] - r, data[i * 3 + 1] - g, data[i * 3 + 2] - b) < 14 && Math.abs(sat[i] - s) < 0.05)) if (part.length > 150) for (const i of part) ground[i] = 1;
  }
  // Light remains of the background along the edges.
  for (let k = 0; k < 3; k++) {
    const off = [];
    for (let i = 0; i < N; i++) if (!ground[i] && !kept[i] && lum[i] > 188 && sat[i] > 0.07 && hue[i] > 178 && hue[i] < 225 && around(i).some((j) => j >= 0 && ground[j])) off.push(i);
    for (const i of off) ground[i] = 1;
  }
  // 2 is ground without a shadow.
  for (const [x0, y0, x1, y1] of empty) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) ground[y * w + x] = 2;
  kept.fill(0);
  for (const part of patches(() => true)) if (part.length < 110) for (const i of part) ground[i] = 2; // specks that belong to nothing

  /* ---------- colours and edges ---------- */

  // The skin differs a little from picture to picture. One tone looks like one person.
  const skin = (i) => clamp((data[i * 3] - data[i * 3 + 2] - 40) / 30) * clamp((lum[i] - 95) / 40) * (hue[i] > 10 && hue[i] < 48 ? 1 : 0), tones = [[], [], []];
  for (let i = 0; i < N; i += 3) if (!ground[i] && lum[i] > 170 && lum[i] < 205 && skin(i) === 1) for (let c = 0; c < 3; c++) tones[c].push(data[i * 3 + c]);
  const gain = tones[0].length > 250 ? tones.map((v, c) => clamp(SKIN[c] / middle(v), 0.85, 1.2)) : [1, 1, 1];

  const out = Buffer.alloc(N * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (ground[i]) {
      // A shadow stays a shadow, on any background.
      const bright = 0.299 * back(0, x, y) + 0.587 * back(1, x, y) + 0.114 * back(2, x, y);
      out[i * 4 + 3] = ground[i] === 2 ? 0 : Math.round(255 * clamp((1 - lum[i] / bright - 0.02) * 1.1, 0, 0.45));
      continue;
    }
    // At the edge the colour is taken from the darkest neighbour, so that no light blue shines through.
    let edge = 9, dark = lum[i], from = i, bright = 0, alpha = 1;
    for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
      const j = (y + v) * w + x + u, d = Math.hypot(u, v);
      if (!inside(x + u, y + v) || d > 3) continue;
      if (ground[j]) { if (d < edge) edge = d; if (lum[j] > bright) bright = lum[j]; } else if (d <= 2.3 && lum[j] < dark) { dark = lum[j]; from = j; }
    }
    const at = edge < 1.5 ? from : i, solidEdge = edge < 1.5 && bright - dark > 40;
    if (solidEdge) alpha = clamp(((bright - lum[i]) / (bright - dark)) * 1.15);
    let rgb = [0, 1, 2].map((c) => data[(solidEdge ? from : i) * 3 + c]);
    const l = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2], warm = skin(at);
    if (warm) rgb = rgb.map((v, c) => v * (1 + (gain[c] - 1) * warm));
    if (hue[at] > 170 && hue[at] < 260) {
      const shirt = clamp((sat[at] - 0.55) / 0.15) * clamp((rgb[2] - 110) / 60), shorts = (1 - shirt) * clamp((sat[at] - 0.36) / 0.12) * clamp((l - 18) / 12), grey = [l * 0.98, l * 0.985, l * 1.03];
      rgb = rgb.map((_, c) => (grey[c] * (1 - shorts) + SHORTS[c] * Math.min(1.25, 0.35 + (0.65 * l) / 50) * shorts) * (1 - shirt) + SHIRT[c] * Math.min(1.1, l / 142) * shirt);
    }
    // A dark outline would vanish on a dark screen, so the outer line is light.
    const line = clamp(2.9 - edge) * clamp((95 - (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2])) / 45);
    for (let c = 0; c < 3; c++) out[i * 4 + c] = clamp(rgb[c] * (1 - line) + LINE[c] * line, 0, 255);
    out[i * 4 + 3] = Math.round(alpha * 255);
  }

  // Machines that run out of the frame end softly.
  const ends = [0, 0, 0, 0];
  for (let k = 0; k < w; k++) for (const [e, i] of [k, (h - 1) * w + k, k * w, k * w + w - 1].entries()) if (!ground[i] || out[i * 4 + 3] > 40) ends[e]++;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const f = Math.min(1, ...[y, h - 1 - y, x, w - 1 - x].map((d, e) => (ends[e] > 3 ? d / FADE : 1)));
    if (f < 1) out[i * 4 + 3] = Math.round(out[i * 4 + 3] * f * f * (3 - 2 * f));
  }
  return { data: out, w, h };
}
