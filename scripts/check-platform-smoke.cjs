const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const base = process.env.PVK_TEST_URL || 'http://127.0.0.1:8843';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const errors = [], missing = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(base)) missing.push(response.status() + ' ' + response.url()); });
    for (const route of ['/index.html#home', '/experiments.html#workbench', '/experiments.html#experiments', '/experiments.html#experiments/new']) {
      await page.goto(base + route);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [1280, 1366, 1440, 1441, 1920, 2560]) for (const height of [580, 900]) {
        await page.setViewportSize({ width, height });
        const state = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, tier: getComputedStyle(document.documentElement).getPropertyValue('--viewport-tier').trim() }));
        assert.equal(state.overflow, false, route + ' overflow at ' + width + 'x' + height);
        assert.equal(state.tier, width <= 1440 ? 'small' : 'large');
      }
    }
    await page.goto(base + '/experiments.html#workbench');
    await page.waitForFunction(() => document.querySelector('.xp-lab-model canvas'), null, { timeout: 120000 });
    await page.waitForFunction(() => !document.querySelector('.xp-lab-model [data-lab-model-status]') || document.querySelector('.xp-lab-model [data-lab-model-status]').hidden, null, { timeout: 120000 });
    assert.deepEqual(errors, [], 'Browser exceptions');
    assert.deepEqual(missing, [], 'Missing local resources');
    console.log('PASS: research home, experiment workbench/list/creation, six widths, two heights, and live interior model.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
