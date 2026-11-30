// One-gesture paging between both persistent homepage versions.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    for (const route of ['', '#intro', '#home-v2', '#home']) {
      await page.goto(url + route, { waitUntil: 'domcontentloaded' });
      const original = !route || route === '#home';
      await page.waitForFunction(original => !!document.querySelector(original ? '.view-home #homeForm' : '#intro-home-v2 #homeForm'), original);
      assert.equal(await page.locator('.intro-stage').count(), 1);
      assert.equal(await page.locator('#intro-collaboration, #intro-research').count(), 0);
      assert.equal(await page.locator('.home-intro-replay, .intro-skip, [data-intro-enter]').count(), 0, 'Homepage switching has no clickable links');
      assert.equal(await page.locator('#discoveryIntro').isVisible(), true);
      assert.equal(new URL(page.url()).hash, original ? '#home' : '#home-v2');
      assert.ok(Math.abs(await page.evaluate(() => scrollY) - (original ? 900 : 0)) < 1);
    }
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, -60);
    await page.waitForFunction(() => scrollY === 0 && document.querySelector('#intro-home-v2 #homeForm'));
    await page.locator('#homeInput').fill('上下滚动测试草稿');
    await page.locator('#researchFiles').setInputFiles({ name: '滚动测试.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') });
    await page.waitForFunction(() => document.querySelector('#homeFiles [data-remove-home-file]'));
    const sidebarBefore = await page.locator('#sidebar').boundingBox();
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(600, 400);
      await page.mouse.wheel(0, 60);
      await page.waitForFunction(() => Math.abs(scrollY - 900) < 1 && document.querySelector('.view-home #homeForm'));
      assert.equal(await page.locator('#discoveryIntro').isVisible(), true, 'Both versions remain mounted for upward paging');
      await page.evaluate(() => [30, 20, 10].forEach(deltaY => document.querySelector('.view-home').dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }))));
      assert.ok(Math.abs(await page.evaluate(() => scrollY) - 900) < 1, 'Momentum does not leave a partial page');
      assert.equal(new URL(page.url()).hash, '#home');
      assert.equal(await page.locator('#homeInput').innerText(), '上下滚动测试草稿');
      assert.equal(await page.locator('#homeFiles [data-remove-home-file]').count(), 1);
      assert.equal(await page.locator('.view-home [data-home-example]').count(), 3);
      assert.deepEqual(await page.locator('#sidebar').boundingBox(), sidebarBefore, 'Sidebar stays stationary while both pages scroll');
      await page.mouse.wheel(0, -60);
      await page.waitForFunction(() => scrollY === 0 && document.querySelector('#intro-home-v2 #homeForm'));
      assert.equal(await page.locator('#homeInput').innerText(), '上下滚动测试草稿');
      assert.equal(await page.locator('#homeFiles [data-remove-home-file]').count(), 1);
      assert.equal(await page.locator('#intro-home-v2 [data-home-example]').count(), 3);
      assert.equal(await page.locator('#homeForm').count(), 1);
      assert.equal(await page.locator('.case-grid').count(), 1);
    }
    await page.locator('#homeInput').hover();
    await page.mouse.wheel(0, 60);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Scrolling the composer does not turn the homepage');
    await page.locator('#homeV2Title').focus();
    await page.keyboard.press('PageDown');
    await page.waitForFunction(() => Math.abs(scrollY - 900) < 1);
    await page.locator('.view-home .hero-title').evaluate(node => { node.tabIndex = -1; node.focus({ preventScroll: true }); });
    await page.keyboard.press('PageUp');
    await page.waitForFunction(() => scrollY === 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForTimeout(200);
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 60);
    await page.waitForFunction(() => scrollY > 0 && scrollY < 900, null, { polling: 'raf' });
    await page.waitForFunction(() => Math.abs(scrollY - 900) < 1);
    await page.mouse.wheel(0, -60);
    await page.waitForFunction(() => scrollY === 0);
    assert.equal(await page.locator('#intro-home-v2 #homeForm').count(), 1, 'Animated upward paging restores V2 controls');
    await page.setViewportSize({ width: 1920, height: 720 });
    await page.waitForFunction(() => scrollY === 0);
    await page.mouse.move(600, 300);
    await page.mouse.wheel(0, 60);
    await page.waitForFunction(() => Math.abs(scrollY - 720) < 1);
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.waitForFunction(() => Math.abs(scrollY - 900) < 1);
    await page.mouse.wheel(0, -60);
    await page.waitForFunction(() => scrollY === 0);
    await page.locator('#sidebar [data-view="knowledge"]').click();
    assert.equal(await page.locator('#discoveryIntro').isVisible(), false);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Application routes exit homepage comparison');
    await page.goto(url + '#home', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Math.abs(scrollY - 900) < 1);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Math.abs(scrollY - 900) < 1 && document.querySelector('.view-home #homeForm')).catch(async error => { console.log('Reload diagnostics', await page.evaluate(() => ({ y: scrollY, hash: location.hash, state: history.scrollRestoration, top: document.querySelector('.view-container').getBoundingClientRect().top, form: document.querySelector('#homeForm').parentElement.className }))); throw error; });
    assert.deepEqual(errors, []);
    console.log('PASS: one-gesture bidirectional paging, exact viewport stops, inertia, smooth/reduced motion, keyboard, resize, sidebar and shared drafts/files/cases.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
