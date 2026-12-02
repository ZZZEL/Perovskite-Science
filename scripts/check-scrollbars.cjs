const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 580 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    await page.goto(url + '#conversation/stability');
    const shape = locator => locator.evaluate(e => {
      const style = pseudo => getComputedStyle(e, pseudo);
      return [style('::-webkit-scrollbar').width, style('::-webkit-scrollbar').height,
        style('::-webkit-scrollbar').display, style('::-webkit-scrollbar-track').backgroundColor,
        style('::-webkit-scrollbar-thumb').borderRadius, getComputedStyle(e).scrollbarWidth];
    });
    const sidebar = page.locator('.sess-list');
    const reference = await shape(sidebar);
    assert.deepEqual(reference, ['6px', '6px', 'block', 'rgba(0, 0, 0, 0)', '4px', 'auto']);
    for (const selector of ['.chat-flow', '.subagent-conversation:visible', '.workbench-pane', '.workbench-navigation', '.case-files']) {
      for (const region of await page.locator(selector).all()) assert.deepEqual(await shape(region), reference, selector);
    }
    for (const width of [1280, 1024, 375]) {
      await page.setViewportSize({ width, height: 580 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.locator('.conversation-main').evaluate(main => {
        const content = main.querySelector('.chat-flow > .chat-col').getBoundingClientRect();
        const input = main.querySelector('.composer .cmdbox').getBoundingClientRect();
        return Math.abs(content.left - input.left) < 1 && Math.abs(content.right - input.right) < 1
          && document.documentElement.scrollWidth <= innerWidth;
      }), true, `${width}px: real scrollbar keeps input aligned and avoids overflow`);
    }
    await page.setViewportSize({ width: 1280, height: 580 });
    const flow = page.locator('.conversation-main > .chat-flow');
    const thumb = locator => locator.evaluate(e => getComputedStyle(e, '::-webkit-scrollbar-thumb').backgroundColor);
    await flow.evaluate(e => { e.scrollTop = 0; });
    await page.waitForTimeout(800);
    assert.equal(await thumb(flow), 'rgba(0, 0, 0, 0)');
    const box = await flow.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 120);
    await page.mouse.wheel(0, 200);
    await page.waitForFunction(() => document.querySelector('.chat-flow').scrollTop > 0);
    const activeColor = await sidebar.evaluate(e => {
      const probe = document.createElement('span'); probe.style.color = 'var(--sidebar-title-fg)';
      e.append(probe); const color = getComputedStyle(probe).color; probe.remove(); return color;
    });
    assert.equal(await thumb(flow), activeColor);
    // A later scroll extends visibility. Other regions have independent idle timers.
    await sidebar.evaluate(e => {
      for (let i = 0; i < 35; i++) e.append(e.firstElementChild.cloneNode(true));
      e.scrollTop = 70;
    });
    await page.waitForFunction(() => document.querySelector('.sess-list').classList.contains('is-scrolling'));
    await page.waitForTimeout(450);
    await flow.evaluate(e => { e.scrollTop += 100; });
    await page.waitForTimeout(350);
    assert.equal(await thumb(sidebar), 'rgba(0, 0, 0, 0)');
    assert.notEqual(await thumb(flow), 'rgba(0, 0, 0, 0)');
    await page.waitForTimeout(450);
    assert.equal(await thumb(flow), 'rgba(0, 0, 0, 0)');
    const files = page.locator('.case-files:visible');
    let horizontal = false;
    for (const strip of await files.all()) {
      if (!await strip.evaluate(e => e.scrollWidth > e.clientWidth + 1)) continue;
      await strip.evaluate(e => { e.scrollLeft = 0; });
      await strip.evaluate(e => { e.scrollLeft = 40; });
      await page.waitForFunction(e => e.classList.contains('is-scrolling'), await strip.elementHandle());
      assert.notEqual(await thumb(strip), 'rgba(0, 0, 0, 0)');
      horizontal = true; break;
    }
    assert.equal(horizontal, true, 'Real message attachments scroll horizontally');
    // Newly mounted dialogs use the same behavior without component registration.
    await page.evaluate(() => {
      const dialog = document.createElement('dialog'); dialog.id = 'scrollbar-check-dialog';
      dialog.innerHTML = '<div id="scrollbar-check-body" tabindex="0" style="overflow:auto;width:240px;height:100px"><div style="height:800px">预览内容</div></div>';
      document.body.append(dialog); dialog.showModal();
    });
    const preview = page.locator('#scrollbar-check-body');
    assert.deepEqual(await shape(preview), reference);
    await preview.focus(); await page.keyboard.press('PageDown');
    await page.waitForFunction(() => document.querySelector('#scrollbar-check-body').scrollTop > 0);
    assert.notEqual(await thumb(preview), 'rgba(0, 0, 0, 0)');
    await page.evaluate(() => document.querySelector('#scrollbar-check-dialog').remove());
    await page.goto(url + '#resources');
    assert.deepEqual(await shape(page.locator('html')), reference);
    await page.mouse.move(700, 300); await page.mouse.wheel(0, 180);
    await page.waitForFunction(() => document.scrollingElement.scrollTop > 0 && document.scrollingElement.classList.contains('is-scrolling'));
    await page.waitForTimeout(800);
    assert.equal(await thumb(page.locator('html')), 'rgba(0, 0, 0, 0)');
    assert.deepEqual(errors, []);
    console.log('PASS: shared 6px scrollbar geometry, real wheel/keyboard and horizontal scrolling, independent 700ms idle behavior, dynamic dialogs and document scrolling.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
