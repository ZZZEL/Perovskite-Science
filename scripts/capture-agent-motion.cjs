const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1948, height: 1253 }, reducedMotion: 'no-preference' });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/interface', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#composerAgentViewToggle');
    await page.waitForFunction(() => !document.querySelector('.view-conversation').getAnimations().some(a => a.playState === 'running'));
    await page.screenshot({ path: path.join(root, 'previews/agent-motion-start.png') });
    await page.evaluate(() => {
      document.querySelector('#composerAgentViewToggle').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      window.captureAnimations = [...document.querySelector('#composerAgentPanel').getAnimations({ subtree: true }), ...document.querySelector('#subagentPanel').getAnimations({ subtree: true })];
      captureAnimations.forEach(a => { a.pause(); a.currentTime = 0; });
    });
    for (const [label, fraction] of [['middle', .5], ['end', 1]]) {
      await page.evaluate(fraction => captureAnimations.forEach(a => { a.currentTime = Number(a.effect.getTiming().duration) * fraction; }), fraction);
      await page.screenshot({ path: path.join(root, `previews/agent-motion-${label}.png`) });
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
