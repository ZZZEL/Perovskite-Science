const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const archive = {
    'pvk.design-schemes.v1': JSON.stringify({ version: 1, schemes: [{ id: 'USER-ARCHIVE', name: '用户已有档案', layers: [], researchRecords: [{ id: 'user-result', value: 19.8 }] }] }),
    'pvk.design-schemes.backup.v2': '用户原有备份，保持原样'
  };
  const snapshot = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((key) => key.startsWith('pvk.design-schemes')).map((key) => [key, localStorage.getItem(key)])));
  try {
    await page.goto(url + '#home');
    assert.deepEqual(await snapshot(), {}, 'A fresh browser must not create an archive');
    await page.evaluate((values) => Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value)), archive);
    for (const route of ['#schemes', '#scheme/USER-ARCHIVE', '#scheme/DEMO-PSC-001']) {
      await page.goto(url + route);
      await page.waitForFunction(() => location.hash === '#home');
      assert.equal(await page.locator('.view.active').getAttribute('data-view-panel'), 'home');
      assert.equal(await page.locator('#schemeLibraryNav, #researchSchemeLinks, .scheme-global-view, #schemeExperimentDialog').count(), 0);
      assert.equal(await page.evaluate(() => typeof window.PVKDesignLibrary), 'undefined');
      assert.deepEqual(await snapshot(), archive);
    }
    await page.goto(url + '#conversation/stability');
    await page.locator('#tab-interface').click();
    assert.ok(await page.locator('#researchInterface .iw-layer').count() > 0, 'Device structure remains available in the interface workbench');
    assert.equal(await page.locator('[data-research-action="save-output"], [data-research-action="open-global"]').count(), 0);
    await page.locator('#tab-retrieval').click();
    assert.ok(await page.locator('#researchEvidenceList .hit-item').count() > 0);
    assert.equal(await page.locator('#researchEvidenceList a.hit-item').first().getAttribute('href'), 'https://doi.org/10.1126/science.aef1620');
    assert.equal(await page.locator('#researchDetailDialog').count(), 0);
    await page.reload();
    assert.deepEqual(await snapshot(), archive, 'Research navigation and reload must preserve archive bytes');
    assert.equal(await page.evaluate(() => [...document.scripts].some((script) => /scheme-(?:detail|demo-cases|experiments)\.js/.test(script.src))), false);
    assert.deepEqual(errors, []);
    console.log('PASS: removed global archive, legacy route fallback, preserved storage, interface structure and research evidence.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
