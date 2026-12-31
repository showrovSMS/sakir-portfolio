// Screenshots every project / case study link found in index.html into ./shots
// Only new links are captured. To retake everything: FORCE=1 node capture.mjs
import { chromium, devices } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const data = html.slice(html.search(/const\s+LN\s*=/), html.indexOf('function casesHTML'));
const { P, CS, links, file } = new Function(data + 'return {P,CS,links,file}')();
const urls = [...new Set([...P.flatMap(links), ...CS.map(c => c[8])].filter(Boolean))];

// Output format: FORMAT=webp|jpg|png (default webp)
const EXT = ['webp', 'jpg', 'png'].includes(process.env.FORMAT) ? process.env.FORMAT : 'webp';
const TYPE = `image/${EXT === 'jpg' ? 'jpeg' : EXT}`;
const save = (path, b64) => { writeFileSync(path, Buffer.from(b64, 'base64')); for (const x of ['webp', 'jpg', 'png']) if (x !== EXT) rmSync(path.replace(/\w+$/, x), { force: true }); };

const SCROLL_STORY = /tidefold|nova/i; // add more sites here

// Heavy WebGL sites: desktop is taken in a visible browser (GitHub Actions provides a virtual screen)
const VISIBLE = /tidefold|ai-chatbot/i;

async function shootVisible(url, path) {
  const gl = process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu'];
  const b = await chromium.launch({ headless: false, args: ['--ignore-gpu-blocklist', ...gl] });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const res = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    if (res && res.status() >= 400) throw new Error(`HTTP ${res.status()}`);
    await page.waitForTimeout(12000);
    await page.mouse.move(720, 450);
    const frames = [], started = Date.now();
    let lastY = -1, last = '';
    while (frames.length < 24 && Date.now() - started < 420000) {
      const y = await page.evaluate(() => Math.round(scrollY));
      const shot = (await page.screenshot({ type: 'jpeg', quality: 90, timeout: 90000 })).toString('base64');
      if (shot === last || (y > 0 && y === lastY)) break; // reached the end
      frames.push(shot); last = shot; lastY = y;
      for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 150); await page.waitForTimeout(150); }
      await page.waitForTimeout(3000);
    }
    const sheet = await b.newPage();
    const out = await sheet.evaluate(async ({ frames, type }) => {
      const c = Object.assign(document.createElement('canvas'), { width: 864, height: 540 * frames.length });
      for (let i = 0; i < frames.length; i++) {
        const im = new Image(); im.src = 'data:image/jpeg;base64,' + frames[i]; await im.decode();
        c.getContext('2d').drawImage(im, 0, i * 540, 864, 540);
      }
      return c.toDataURL(type, 0.75).split(',')[1];
    }, { frames, type: TYPE });
    save(path, out);
  } finally { await b.close(); }
}

const views = {
  desktop: { options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 0.6 }, max: 10000 },
  mobile: { options: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }, max: 8000 },
};

// Scroll-triggered sections stay empty in a normal full-page screenshot. So: photograph one screen
// at a time, after its animations have run, and join the pieces into one tall image.
async function shoot(page, path, max) {
  const { width, height: vh } = page.viewportSize();
  const tall = () => page.evaluate(() => document.documentElement.scrollHeight);
  // first pass: visit everything once so lazy content loads
  for (let y = 0; y < Math.min(await tall(), max); y += vh / 2) { await page.mouse.wheel(0, vh / 2); await page.waitForTimeout(400); }
  await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(2000);
  // Scroll-driven sites (pinned or sideways sections): keep fixed elements and join whole screens
  // taken at even steps of the scroll.
  if (SCROLL_STORY.test(page.url())) {
    const end = (await tall()) - vh, n = Math.min(10, Math.max(2, Math.ceil(end / vh) + 1));
    const frames = [];
    for (let i = 0; i < n; i++) {
      const to = Math.round(end * i / (n - 1));
      for (let y = await page.evaluate(() => scrollY); y < to; y += 200) { await page.mouse.wheel(0, Math.min(200, to - y)); await page.waitForTimeout(80); }
      await page.waitForTimeout(2500);
      frames.push((await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'));
    }
    const sheet = await page.context().browser().newPage();
    const out = await sheet.evaluate(async ({ frames, type }) => {
      const ims = await Promise.all(frames.map(async d => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + d; await i.decode(); return i; }));
      const c = Object.assign(document.createElement('canvas'), { width: ims[0].width, height: ims[0].height * ims.length });
      ims.forEach((im, k) => c.getContext('2d').drawImage(im, 0, k * im.height));
      return c.toDataURL(type, 0.75).split(',')[1];
    }, { frames, type: TYPE });
    await sheet.close();
    save(path, out);
    return;
  }
  const slices = [];
  let covered = 0;
  while (covered < Math.min(await tall(), max)) {
    const y = await page.evaluate(to => { scrollTo({ top: to, behavior: 'instant' }); return scrollY; }, covered);
    await page.mouse.wheel(0, 1); // wakes scroll listeners
    await page.waitForTimeout(1800);
    await page.evaluate(first => {
      // anything still hidden inside the screen is shown
      document.querySelectorAll('[data-w-id], [data-aos], .elementor-invisible, .wow, [style*="opacity: 0"]').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight || el.closest('nav, [aria-hidden="true"], [role="dialog"]')) return;
        el.style.setProperty('opacity', '1', 'important'); el.style.setProperty('visibility', 'visible', 'important'); el.style.setProperty('transform', 'none', 'important');
      });
      // headers, chat bubbles and cookie bars should appear once, not on every slice
      if (!first) document.querySelectorAll('body *').forEach(el => { const p = getComputedStyle(el).position; if (p === 'fixed' || p === 'sticky') el.style.setProperty('visibility', 'hidden', 'important'); });
    }, slices.length === 0);
    await page.waitForTimeout(600);
    const top = covered - y; // the last screen overlaps the one before it
    if (top >= vh) break;
    slices.push({ data: (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'), at: covered, top });
    covered = y + vh;
  }
  const scale = await page.evaluate(() => devicePixelRatio);
  const sheet = await page.context().browser().newPage();
  const out = await sheet.evaluate(async ({ slices, width, scale, total, type }) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(width * scale), height: Math.round(total * scale) });
    const g = c.getContext('2d');
    for (const s of slices) {
      const im = new Image(); im.src = 'data:image/jpeg;base64,' + s.data; await im.decode();
      const sy = Math.round(s.top * scale), h = Math.min(im.height - sy, c.height - Math.round(s.at * scale));
      g.drawImage(im, 0, sy, c.width, h, 0, Math.round(s.at * scale), c.width, h);
    }
    return c.toDataURL(type, 0.75).split(',')[1];
  }, { slices, width, scale, type: TYPE, total: Math.min(covered, max) });
  await sheet.close();
  save(path, out);
}

mkdirSync('shots', { recursive: true });
const done = existsSync('shots/done.json') ? JSON.parse(readFileSync('shots/done.json', 'utf8')) : [];
const browser = await chromium.launch();
for (const url of urls) {
  const name = file(url);
  const key = VISIBLE.test(url) ? `${name}:visible` : name; // retaken once with the new method
  if (done.includes(key) && !process.env.FORCE) continue;
  let ok = true;
  for (const [view, { options, max }] of Object.entries(views)) {
    if (view === 'desktop' && VISIBLE.test(url)) {
      try { await shootVisible(url, `shots/${name}-desktop.${EXT}`); console.log('saved', name, view); }
      catch (e) { ok = false; console.log('failed', name, view, e.message); }
      continue;
    }
    const page = await browser.newPage({ ...options });
    console.log('start', name, view, url);
    // some pages freeze the browser: give each one 2 minutes, then close it and move on
    const watchdog = setTimeout(() => page.close().catch(() => {}), 180000);
    try {
      const res = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      if (res && res.status() >= 400) throw new Error(`HTTP ${res.status()}`); // do not save error pages
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(8000); // preloaders and intro animations
      await shoot(page, `shots/${name}-${view}.${EXT}`, max);
      console.log('saved', name, view);
    } catch (e) {
      ok = false;
      console.log('failed', name, view, e.message);
    }
    clearTimeout(watchdog);
    await page.close().catch(() => {});
  }
  if (ok && !done.includes(key)) done.push(key);
  writeFileSync('shots/done.json', JSON.stringify(done, null, 2)); // keep progress if the job is stopped
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 10000))]);
if (process.env.FORCE) { // remove screenshots of links that no longer exist
  const keep = new Set(urls.flatMap(u => ['webp', 'jpg', 'png'].flatMap(x => [`${file(u)}-desktop.${x}`, `${file(u)}-mobile.${x}`])));
  for (const f of readdirSync('shots')) if (/-(desktop|mobile)\.(webp|jpg|png)$/.test(f) && !keep.has(f)) rmSync(`shots/${f}`);
}
writeFileSync('shots/done.json', JSON.stringify(done, null, 2));
process.exit(0); // a frozen page must not keep the job running
