/**
 * Browser checks for the built site. Usage: npm run build && npm test
 * Set QA_BASE when the site was built with BASE_PATH.
 */
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from 'playwright';

const port = Number(process.env.QA_PORT || 4399);
const base = (process.env.QA_BASE || '').replace(/\/$/, '');
const origin = `http://localhost:${port}`;
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const widths = [360, 768, 1280, 1920];
const problems = [];
let checks = 0;
const ok = (condition, message) => {
  checks += 1;
  if (!condition) problems.push(message);
};

const files = await readdir('dist', { recursive: true });
const pages = files.filter((f) => f.endsWith('index.html')).map((f) => `/${path.dirname(f)}/`.replace('/./', '/').replaceAll('\\', '/'));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml' };
const root = path.resolve('dist');
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, origin);
  const local = pathname.startsWith(`${base}/`) ? decodeURIComponent(pathname.slice(base.length)) : null;
  const file = local && path.join(root, local.endsWith('/') ? `${local}index.html` : local);
  try {
    if (!file?.startsWith(root)) throw new Error('outside');
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});
await new Promise((resolve) => server.listen(port, resolve));

const browser = await chromium.launch();
const links = new Map();

/** Every page, every width: errors, images, overflow, headings, axe. */
async function checkPage(route) {
  const context = await browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`${route} console: ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => problems.push(`${route} error: ${e.message}`));
  await page.goto(origin + base + route, { waitUntil: 'load' });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction((w) => innerWidth === w, width);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(extra <= 0, `${route} scrolls sideways by ${extra}px at ${width}px`);
    if (width === 360 || width === 1280) {
      await page.evaluate(axe);
      const found = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`));
      ok(found.length === 0, `${route} accessibility at ${width}px: ${found.join('; ')}`);
    }
  }
  const facts = await page.evaluate(async () => {
    const images = [...document.images];
    images.forEach((i) => (i.loading = 'eager'));
    await Promise.all(images.map((i) => i.decode().catch(() => {})));
    return {
      broken: images.filter((i) => !i.naturalWidth).map((i) => i.src),
      noAlt: images.filter((i) => !i.hasAttribute('alt')).length,
      h1: document.querySelectorAll('h1').length,
      title: document.title,
      description: document.querySelector('meta[name=description]')?.content ?? '',
      noindex: Boolean(document.querySelector('meta[name=robots][content*=noindex]')),
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href),
      live: document.documentElement.innerHTML.includes('/macros/s/'),
    };
  });
  ok(!facts.broken.length, `${route} broken images: ${facts.broken}`);
  ok(!facts.noAlt, `${route} has images without alt`);
  ok(facts.h1 === 1, `${route} has ${facts.h1} h1 elements`);
  ok(facts.description.length > 25, `${route} has no useful description`);
  ok(facts.noindex, `${route} may be indexed`);
  ok(!facts.live, `${route} contains a Google Apps Script address`);
  facts.links.filter((l) => l.startsWith(origin)).forEach((l) => links.set(l.split('#')[0], route));
  await context.close();
  return facts.title;
}

async function withPage(route, run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${route} error: ${e.message}`));
  // The security policy is active here (checkPage bypasses it to load axe).
  page.on('console', (m) => m.type() === 'error' && problems.push(`${route} console: ${m.text().slice(0, 200)}`));
  try {
    await page.goto(origin + base + route);
    await run(page, context);
  } catch (error) {
    problems.push(`${route} flow failed: ${error.message.split('\n')[0]}`);
  }
  await context.close();
}

const flows = [
  () => withPage('/', async (page) => {
    await page.locator('.is-live').waitFor();
    await page.getByRole('radio', { name: '00:52:34' }).check({ force: true });
    ok((await page.locator('[data-tag="p"] b').textContent()) === '52', 'hero: phosphate row count is wrong');
    ok(await page.locator('[data-tag="n"]').isHidden(), 'hero: empty nitrogen group is still shown');
    ok(await page.locator('[data-pack="npk-00-52-34"]').isVisible(), 'hero: pack did not change');
    ok((await page.locator('[data-status]').textContent()).includes('52% phosphate'), 'hero: change is not announced');
    const next = page.getByRole('button', { name: 'Next products' });
    await next.scrollIntoViewIfNeeded();
    await next.click();
    await page.waitForFunction(() => document.querySelector('[data-shelf] ul').scrollLeft > 100);
    ok(await page.getByRole('button', { name: 'Previous products' }).isEnabled(), 'shelf: cannot go back');
  }),
  () => withPage('/products/?crop=nursery', async (page) => {
    const shown = () => page.locator('[data-item]:visible').count();
    ok((await shown()) === 5, 'range: crop from the address is not applied');
    await page.getByRole('radio', { name: 'All 20' }).check({ force: true });
    ok((await shown()) === 20, 'range: not all 20 products are shown');
    const search = page.getByRole('searchbox');
    for (const [term, count] of [['191919', 1], ['potassium', 3], ['humic', 1], ['zzz', 0]]) {
      await search.fill(term);
      ok((await shown()) === count, `range: "${term}" found ${await shown()}, expected ${count}`);
    }
    ok(await page.getByText('No product matches that.').isVisible(), 'range: no empty message');
    await page.getByRole('button', { name: 'Show all products' }).click();
    ok((await shown()) === 20, 'range: reset failed');
  }),
  () => withPage('/distributor/', async (page) => {
    const submit = page.getByRole('button', { name: 'Review application' });
    await submit.click();
    ok((await page.locator('[aria-invalid="true"]').count()) === 8, 'distributor: empty form should flag 8 fields');
    ok(await page.getByLabel('Full name').evaluate((el) => el === document.activeElement), 'distributor: focus did not move to the first error');
    const mobile = page.getByLabel('Mobile number');
    await mobile.pressSequentially('98765432109999');
    ok((await mobile.inputValue()) === '9876543210', 'distributor: mobile accepts more than 10 digits');
    await mobile.fill('+91 98765 43210');
    ok((await mobile.inputValue()) === '9876543210', 'distributor: pasted +91 number is not cleaned');
    await page.getByLabel('Full name').fill('Test Person');
    await page.getByLabel('Company name').fill('Test & Sons <Agro>');
    await page.getByLabel('Business type').selectOption('Dealer');
    await page.getByLabel('Address', { exact: true }).fill('1 Test Road');
    await page.getByLabel('City').fill('Rajkot');
    await page.getByLabel('State', { exact: true }).selectOption('Gujarat');
    await submit.click();
    ok((await page.locator('[aria-invalid="true"]').count()) === 1, 'distributor: email should be the only error');
    await page.getByLabel('Email').fill('test@example.com');
    await submit.click();
    ok(await page.getByText('Nothing has been sent yet').isVisible(), 'distributor: review is not shown');
    const href = await page.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href');
    ok(decodeURIComponent(href).includes('Mobile number: +91 9876543210') && decodeURIComponent(href).includes('Test & Sons <Agro>'), 'distributor: WhatsApp message is incomplete');
    ok((await page.getByRole('link', { name: 'Send by email' }).getAttribute('href')).startsWith('mailto:'), 'distributor: no email link');
    await page.getByRole('button', { name: 'Change something' }).click();
    ok((await page.getByLabel('City').inputValue()) === 'Rajkot', 'distributor: edit loses the answers');
    await page.getByLabel('Country').selectOption('Kenya');
    ok(await page.getByLabel('State or region').isVisible(), 'distributor: region field missing outside India');
    await mobile.fill('254712345678');
    ok((await mobile.inputValue()) === '254712345678', 'distributor: foreign number is cut');
  }),
  () => withPage('/contact/?topic=private-label&product=Lizon', async (page) => {
    ok((await page.getByLabel('Topic').inputValue()) === 'private-label', 'contact: topic is not filled in');
    ok((await page.getByLabel('Product (optional)').inputValue()) === 'Lizon', 'contact: product is not filled in');
    await page.route('https://www.google.com/**', (r) => r.fulfill({ body: 'map' }));
    await page.getByRole('button', { name: 'Show the map' }).click();
    ok(await page.locator('iframe[title^="Map"]').isVisible(), 'contact: map does not open');
  }),
  () => withPage('/', async (page) => {
    await page.getByRole('button', { name: 'Menu' }).click();
    ok(await page.getByRole('dialog').isVisible(), 'menu: does not open');
    await page.keyboard.press('Escape');
    ok(await page.getByRole('dialog').isHidden(), 'menu: Escape does not close it');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'About' }).click();
    await page.waitForURL('**/about/');
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
  () => withPage('/', async (page) => {
    ok(await page.getByRole('heading', { level: 1 }).isVisible(), 'no script: homepage is empty');
    await page.goto(`${origin}${base}/products/`);
    ok((await page.locator('[data-item]:visible').count()) === 20, 'no script: products are missing');
  }, { javaScriptEnabled: false }),
];

const queue = [...pages.map((p) => () => checkPage(p)), ...flows];
const titles = [];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const title = await queue.shift()();
    if (typeof title === 'string') titles.push(title);
  }
}));
ok(new Set(titles).size === titles.length, 'two pages share a title');
await Promise.all([...links].map(async ([link, from]) => {
  const response = await fetch(link);
  ok(response.ok, `${from} links to ${link} (${response.status})`);
}));

await browser.close();
server.close();
console.log(`${pages.length} pages, ${links.size} internal links, ${checks} checks, ${problems.length} problems`);
problems.forEach((p) => console.log(`- ${p}`));
process.exit(problems.length ? 1 : 0);
