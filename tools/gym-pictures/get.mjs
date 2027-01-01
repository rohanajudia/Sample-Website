// Fetches the exercise pictures, takes them off their background and writes them to a folder of the app:
//   node pictures/get.mjs public/pictures [--optional]
// With --optional a failed download is only a warning. The app then shows the trained muscles in place of the pictures.
//
// Exercise data by RepDB (https://repdb.co), from https://github.com/sergei-argutin/exercise-dataset. The licence allows the
// pictures inside an app, with a visible link to RepDB, but not in a public repository. So they are made during each build.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { cut } from './cut.mjs';

const COMMIT = 'b4b592fcb22bd74cb78ec177bd6ba670049b7f36';
const SOURCE = `https://codeload.github.com/sergei-argutin/exercise-dataset/tar.gz/${COMMIT}`;
/** Width divided by height of one picture. */
const SHAPES = { tall: 3 / 4, square: 1, wide: 4 / 3, flat: 2 };
const SMALL = 192;

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const list = JSON.parse(read('list.json')), { turned, cut: hints } = JSON.parse(read('hints.json'));
/** The originals of an exercise: the start and the end of a rep, or a single one that is named in full. */
function framesOf(id) {
  const [name] = list[id], both = [`${name}-start`, `${name}-peak`];
  // Some presses begin at the bottom there, and with straight arms in this app's steps.
  return /-(start|peak|main)$/.test(name) ? [name] : turned.includes(id) ? both.reverse() : both;
}
/** Small enough for a phone, and still sharp at the edges. */
const WEBP = { quality: 76, alphaQuality: 80, effort: 5, smartSubsample: true };

/* ---------- one exercise ---------- */

/** The part of the frame that is filled. Shadows don't count. */
function filled({ data, w, h }) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 150) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x0, y0, x1 + 1, y1 + 1];
}
/** A box of the given shape around an area, with a little air. */
function boxAround([x0, y0, x1, y1], shape) {
  const w = (x1 - x0) * 1.04, h = (y1 - y0) * 1.04, width = Math.max(w, h * shape), height = width / shape;
  return { left: Math.round((x0 + x1 - width) / 2), top: Math.round((y0 + y1 - height) / 2), width: Math.round(width), height: Math.round(height) };
}
/** That part of a picture. What lies outside of the original is empty. */
function crop({ data, w, h }, { left, top, width, height }) {
  const out = Buffer.alloc(width * height * 4);
  for (let y = Math.max(0, -top); y < height && y + top < h; y++) {
    const x0 = Math.max(0, left), x1 = Math.min(w, left + width);
    if (x1 > x0) data.copy(out, (y * width + x0 - left) * 4, ((y + top) * w + x0) * 4, ((y + top) * w + x1) * 4);
  }
  return sharp(out, { raw: { width, height, channels: 4 } });
}
async function make(id, files, to) {
  const [, shape, more] = list[id], frames = await Promise.all(framesOf(id).map((f) => cut(files[f], hints[f]).catch((e) => { throw new Error(`${f}: ${e.message}`); }))), areas = frames.map(filled);
  // Both pictures share one box, so the parts of the body that don't move stay in place.
  const box = boxAround([0, 1, 2, 3].map((k) => Math[k < 2 ? 'min' : 'max'](...areas.map((a) => a[k]))), SHAPES[shape]);
  for (const [k, frame] of frames.entries()) await crop(frame, box).webp(WEBP).toFile(`${to}/${id}-${k + 1}.webp`);
  const k = more?.cover === 'start' ? 0 : frames.length - 1;
  await crop(frames[k], boxAround(areas[k], 1)).resize(SMALL, SMALL).webp(WEBP).toFile(`${to}/small/${id}.webp`);
}

/* ---------- all of them ---------- */

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function download() {
  for (let tries = 1; ; tries++)
    try {
      const answer = await fetch(SOURCE, { signal: AbortSignal.timeout(90_000) });
      if (!answer.ok) throw new Error(`${answer.status} ${answer.statusText}`);
      return gunzipSync(Buffer.from(await answer.arrayBuffer()));
    } catch (e) {
      if (tries === 4) throw new Error(`The exercise pictures could not be fetched from github.com: ${e.cause?.message ?? e.message}`);
      await wait(2000 * 2 ** (tries - 1));
    }
}
/** The wanted files out of a tar archive. */
function unpack(tar, wanted) {
  const found = {}, text = (at, n) => tar.toString('utf8', at, at + n).split('\0')[0];
  for (let at = 0; at + 512 <= tar.length && tar[at]; ) {
    const size = parseInt(text(at + 124, 12), 8) || 0, name = /\/images\/flat\/([\w-]+)\.webp$/.exec(`${text(at + 345, 155)}/${text(at, 100)}`)?.[1];
    if (name && wanted.has(name)) found[name] = tar.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  const missing = [...wanted].filter((name) => !found[name]);
  if (missing.length) throw new Error(`These pictures are not in the download: ${missing.join(', ')}`);
  return found;
}

async function main() {
  const [to = 'public/pictures'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), stamp = `${to}/.made-from`;
  const version = createHash('sha256').update(['list.json', 'hints.json', 'cut.mjs', 'get.mjs'].map(read).join('\0')).digest('hex');
  if (existsSync(stamp) && readFileSync(stamp, 'utf8') === version) return;
  const ids = Object.keys(list), files = unpack(await download(), new Set(ids.flatMap(framesOf)));
  // Only files this script made are taken away.
  if (existsSync(to)) for (const dir of [to, `${to}/small`]) if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^[a-z]+(-[12])?\.webp$|^\.made-from$/.test(f)) rmSync(`${dir}/${f}`);
  mkdirSync(`${to}/small`, { recursive: true });
  const parts = Math.max(1, Math.min(8, availableParallelism()));
  await Promise.all(Array.from({ length: parts }, (_, k) => new Promise((done, fail) => {
    const mine = ids.filter((_, i) => i % parts === k), needed = Object.fromEntries(mine.flatMap(framesOf).map((f) => [f, new Uint8Array(files[f])]));
    new Worker(new URL(import.meta.url), { workerData: { ids: mine, files: needed, to } }).on('error', fail).on('exit', (code) => (code ? fail(new Error('The exercise pictures could not be made')) : done()));
  })));
  writeFileSync(stamp, version);
  console.log(`${ids.length} exercises have a picture now, in ${to}`);
}

if (!isMainThread && workerData?.files) {
  sharp.concurrency(1);
  for (const id of workerData.ids) await make(id, workerData.files, workerData.to);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').slice(-2).join('/'))) {
  try { await main(); } catch (e) {
    console.error(e.message);
    if (process.argv.includes('--optional')) console.error('Going on without them.');
    else process.exitCode = 1;
  }
}
