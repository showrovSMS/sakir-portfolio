// Desktop screenshots for Tidefold and the chatbot demo, in a visible browser so WebGL uses your GPU.
// Put next to index.html, then: node capture-fix.mjs   (keep the browser window in front)
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const data = html.slice(html.indexOf('const lk='), html.indexOf('function casesHTML'));
const { file } = new Function(data + 'return {file}')();
const urls = ['https://tidefold-five.vercel.app/', 'https://ai-chatbot-nine-mocha-34.vercel.app/demo'];
const W = 1440, H = 900;

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ headless: false, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
for (const url of urls) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(10000); // preloader and intro
    await page.mouse.move(W / 2, H / 2);
    const frames = [];
    let lastY = -1, last = '';
    while (frames.length < 30) {
      const y = await page.evaluate(() => Math.round(scrollY));
      const shot = (await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64');
      if (shot === last || (y > 0 && y === lastY)) break; // reached the end
      frames.push(shot); last = shot; lastY = y;
      for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, H / 9); await page.waitForTimeout(120); }
      await page.waitForTimeout(3000); // let section animations finish
    }
    const sheet = await browser.newPage();
    const out = await sheet.evaluate(async ({ frames, W, H }) => {
      const c = Object.assign(document.createElement('canvas'), { width: 864, height: 540 * frames.length });
      const g = c.getContext('2d');
      for (let i = 0; i < frames.length; i++) {
        const im = new Image(); im.src = 'data:image/jpeg;base64,' + frames[i]; await im.decode();
        g.drawImage(im, 0, i * 540, 864, 540);
      }
      return c.toDataURL('image/jpeg', 0.8).split(',')[1];
    }, { frames, W, H });
    await sheet.close();
    writeFileSync(`shots/${file(url)}-desktop.jpg`, Buffer.from(out, 'base64'));
    console.log('saved', file(url), frames.length, 'screens');
  } catch (e) { console.log('failed', url, e.message); }
  await page.close();
}
await browser.close();
