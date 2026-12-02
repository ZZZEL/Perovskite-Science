const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const desktop = !!process.env.PVK_DESKTOP_ONLY;
    const page = await browser.newPage({ viewport: { width: desktop ? 1920 : 1788, height: 1253 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    const strip = page.locator('#chatStream .case-files').first();
    const position = () => strip.evaluate((el) => el.scrollLeft);
    const atEnd = () => strip.evaluate((el) => el.scrollLeft >= el.scrollWidth - el.clientWidth - 1);
    const hoverStrip = async () => { await strip.scrollIntoViewIfNeeded(); await strip.hover(); };
    const wheel = async (x, y) => { await page.mouse.wheel(x, y); await page.waitForTimeout(150); };
    for (const width of (desktop ? [1920, 2560] : [1788, 768, 375])) {
      await page.setViewportSize({ width, height: 1253 });
      await hoverStrip();
      await strip.evaluate((el) => { el.scrollLeft = 0; });
      const dimensions = await strip.evaluate((el) => ({ width: el.clientWidth, total: el.scrollWidth, clipped: [...el.children].some((card) => card.getBoundingClientRect().bottom > el.getBoundingClientRect().top + el.clientHeight - parseFloat(getComputedStyle(el).paddingBottom) + 1), scrollbar: getComputedStyle(el).scrollbarWidth }));
      assert.ok(dimensions.total > dimensions.width, `${width}: fixture overflows horizontally`);
      assert.equal(dimensions.clipped, false, `${width}: cards fit above the scrollbar`);
      assert.equal(dimensions.scrollbar, 'auto', 'Use the shared native-scrollbar contract');
      await wheel(0, 120);
      assert.ok(await position() > 0, `${width}: vertical mouse wheel browses files`);
      for (let i = 0; i < 10 && !await atEnd(); i++) await wheel(0, 240);
      assert.equal(await atEnd(), true, `${width}: all files reachable without preview`);
      assert.equal(await strip.evaluate((el) => {
        const last = el.lastElementChild.getBoundingClientRect(), box = el.getBoundingClientRect();
        return last.left >= box.left - 1 && last.right <= box.right + 1;
      }), true, `${width}: entire final file is visible`);
      await wheel(0, -120);
      assert.equal(await atEnd(), false, `${width}: reverse wheel works`);
      await strip.focus();
      await page.keyboard.press('End');
      assert.equal(await atEnd(), true);
      await page.keyboard.press('Home');
      assert.equal(await position(), 0);
      await page.keyboard.press('ArrowRight');
      assert.ok(await position() > 0);
      await page.keyboard.press('ArrowLeft');
      assert.equal(await position(), 0);
      await hoverStrip();
      await wheel(120, 0);
      assert.ok(await position() > 0, `${width}: native horizontal wheel still works`);
      assert.equal(await page.locator('dialog[open]').count(), 0, 'Browsing does not open a preview');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}: no page overflow`);
    }
    await page.setViewportSize({ width: desktop ? 1920 : 1788, height: 1253 });
    await hoverStrip();
    await strip.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    const flow = page.locator('.conversation-main > .chat-flow');
    const before = await flow.evaluate((el) => el.scrollTop);
    await wheel(0, 180);
    assert.ok(await flow.evaluate((el) => el.scrollTop) > before, 'At the last file, wheel returns to conversation scrolling');
    await hoverStrip();
    const handled = await strip.evaluate((el) => {
      const fire = (options) => !el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 2, ...options }));
      el.scrollLeft = 0;
      const start = fire({ deltaY: -120 });
      const zoom = fire({ ctrlKey: true });
      const line = fire({ deltaMode: 1 });
      const movedByLine = el.scrollLeft > 0;
      el.scrollLeft = 0;
      const page = fire({ deltaMode: 2 });
      el.scrollLeft = 0;
      [...el.children].slice(1).forEach((card) => card.remove());
      const single = fire({ deltaY: 120 });
      return { start, zoom, line, movedByLine, page, single };
    });
    assert.deepEqual(handled, { start: false, zoom: false, line: true, movedByLine: true, page: true, single: false });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await hoverStrip();
    await wheel(0, 1000);
    assert.equal(await atEnd(), true, 'Re-rendered strips retain scroll support');
    await page.locator('#workbenchCollapse').click();
    await hoverStrip();
    await strip.focus();
    await page.keyboard.press('Home');
    await wheel(0, 1000);
    assert.equal(await atEnd(), true, 'Scrolling survives workbench resizing');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/message-files-scroll.png') });
    assert.deepEqual(errors, []);
    console.log(`PASS: attachments support mouse wheel, native horizontal wheel, keyboard, edge handoff, nonoverflow/zoom handling and reload at ${desktop ? '1920/2560' : '375/768/1788'} widths without opening previews.`);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
