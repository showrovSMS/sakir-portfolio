// Screenshots every project / case study link found in index.html into ./shots
// Only new links are captured. To retake everything: FORCE=1 node capture.mjs
import { chromium, devices } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const data = html.slice(html.indexOf('const lk='), html.indexOf('function casesHTML'));
const { P, CS, links, file } = new Function(data + 'return {P,CS,links,file}')();
const urls = [...new Set([...P.flatMap(links), ...CS.map(c => c[8])].filter(Boolean))];

const views = {
  desktop: { options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 0.6 }, max: 10000 },
  mobile: { options: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }, max: 8000 },
};

mkdirSync('shots', { recursive: true });
const done = existsSync('shots/done.json') ? JSON.parse(readFileSync('shots/done.json', 'utf8')) : [];
const browser = await chromium.launch();
for (const url of urls) {
  const name = file(url);
  if (done.includes(name) && !process.env.FORCE) continue;
  let ok = true;
  for (const [view, { options, max }] of Object.entries(views)) {
    const page = await browser.newPage({ ...options });
    console.log('start', name, view, url);
    // some pages freeze the browser: give each one 2 minutes, then close it and move on
    const watchdog = setTimeout(() => page.close().catch(() => {}), 180000);
    try {
      const res = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      if (res && res.status() >= 400) throw new Error(`HTTP ${res.status()}`); // do not save error pages
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(8000); // preloaders and intro animations
      // scroll to the real bottom (it can grow while lazy content loads) so every section renders
      for (let y = 0; y < max && y < await page.evaluate(() => document.documentElement.scrollHeight); y += 400) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(700); // give scroll reveals time to finish
      }
      await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; }));
      await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(2000);
      // show anything a scroll animation left hidden, then finish running transitions
      await page.evaluate(() => {
        document.querySelectorAll('[data-w-id], [data-aos], .elementor-invisible, .wow').forEach(el => {
          if (getComputedStyle(el).opacity === '0' || getComputedStyle(el).visibility === 'hidden') {
            el.style.setProperty('opacity', '1', 'important'); el.style.setProperty('visibility', 'visible', 'important'); el.style.setProperty('transform', 'none', 'important');
          }
        });
        document.getAnimations().forEach(a => { try { a.finish(); } catch {} });
      });
      await page.waitForTimeout(1500);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const width = options.viewport.width;
      await page.screenshot({ path: `shots/${name}-${view}.jpg`, type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(height, max) } });
      console.log('saved', name, view);
    } catch (e) {
      ok = false;
      console.log('failed', name, view, e.message);
    }
    clearTimeout(watchdog);
    await page.close().catch(() => {});
  }
  if (ok && !done.includes(name)) done.push(name);
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 10000))]);
if (process.env.FORCE) { // remove screenshots of links that no longer exist
  const keep = new Set(urls.flatMap(u => [`${file(u)}-desktop.jpg`, `${file(u)}-mobile.jpg`]));
  for (const f of readdirSync('shots')) if (f.endsWith('.jpg') && !keep.has(f)) rmSync(`shots/${f}`);
}
writeFileSync('shots/done.json', JSON.stringify(done, null, 2));
process.exit(0); // a frozen page must not keep the job running
