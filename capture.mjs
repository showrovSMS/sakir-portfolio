// Takes desktop + mobile hero screenshots into ./shots
// Run in this folder:  npm i playwright && npx playwright install chromium && node capture.mjs
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const sites = {
  medvirtual: 'https://www.medvirtual.ai/',
  nova: 'https://ai-chatbot-nine-mocha-34.vercel.app/demo',
  rlsiteworx: 'https://www.rlsiteworx.com/',
  storerepublic: 'https://storerepublic.com/',
  // tidefold: 'https://tidefold-five.vercel.app/',  // already included; uncomment to retake
};
const views = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, defaultBrowserType: undefined },
};

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
for (const [name, url] of Object.entries(sites)) {
  for (const [view, options] of Object.entries(views)) {
    const page = await browser.newPage(options);
    try {
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(8000); // let loaders and intro animations finish
      await page.screenshot({ path: `shots/${name}-${view}.jpg`, type: 'jpeg', quality: 82 });
      console.log('saved', name, view);
    } catch (e) {
      console.log('failed', name, view, e.message);
    }
    await page.close();
  }
}
await browser.close();
