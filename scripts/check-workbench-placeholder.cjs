const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (!localStorage.getItem('pvk.conversations.v1')) localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15,
        sessions: [{ id: 'placeholder-shell', title: '空工作台', messages: [], layers: [], files: [] },
          { id: 'other-empty', title: '另一空会话', messages: [], layers: [], files: [] }] }));
    });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(session => session.id === 'placeholder-shell'));
    const update = data => page.evaluate(data => PVKResearch.update(data), data);
    const geometry = () => page.evaluate(() => {
      const root = document.querySelector('#workbenchResults');
      const selectors = ['#workbenchShell', '.workbench-header', '#workbenchPane'];
      return Object.fromEntries(selectors.map(selector => {
        const el = selector === '#workbenchShell' ? root.parentElement : root.querySelector(selector);
        const rect = el.getBoundingClientRect(), css = getComputedStyle(el);
        return [selector, { bounds: [rect.x, rect.y, rect.width, rect.height], padding: css.padding,
          border: css.border, radius: css.borderRadius, font: css.font }];
      }));
    });
    const settled = () => page.waitForFunction(() => {
      if (document.querySelector('.view-conversation').getAnimations().some(animation => animation.playState === 'running')) return false;
      const column = document.querySelector('.workbench-column');
      const bounds = column.getBoundingClientRect();
      const shell = document.querySelector('#workbenchShell').getBoundingClientRect();
      return shell.width >= 560 && Math.abs(shell.bottom - (bounds.bottom - parseFloat(getComputedStyle(column).paddingBottom))) < 1;
    });
    const empty = async () => {
      await page.locator('#workbenchShell').waitFor();
      assert.equal(await page.locator('.iw-placeholder, .iw-placeholder-layer').count(), 0);
      assert.equal(await page.locator('[data-workbench-placeholder]:visible').count(), 2);
      assert.equal(await page.locator('.workbench-tab.active').count(), 1);
      assert.equal(await page.locator('#workbenchEmpty.active').count(), 1);
      assert.equal(await page.locator('#tab-interface').getAttribute('aria-controls'), 'workbenchEmpty');
      assert.match(await page.locator('#workbenchPane').innerText(), /^暂无(器件结构|组分分析)$/);
      assert.equal(await page.locator('[data-workbench-close="interface"]').isVisible(), false);
      const saved = await state();
      assert.deepEqual(saved.workbench.tabs, [], 'An empty workbench has no result tabs');
      assert.equal(saved.tab, null, 'An empty workbench has no selected result');
      assert.deepEqual(saved.layers, []);
    };
    const checkMaskBoundary = async () => {
      assert.equal(await page.evaluate(() => {
        const column = document.querySelector('.composer.is-dock > .chat-col');
        return getComputedStyle(column, '::before').width === getComputedStyle(column).width;
      }), true, 'The gap mask is bounded by its input column, even without ancestor clipping');
      // A tinted empty pane exposes a white composer mask even without results.
      const tint = await page.addStyleTag({ content: '#workbenchPane { background: var(--info-bg); }' });
      const workbench = page.locator('#workbenchShell');
      const visibleMask = await workbench.screenshot({ animations: 'disabled' });
      const hideMask = await page.addStyleTag({ content: '.composer.is-dock > .chat-col::before { visibility: hidden !important; }' });
      const hiddenMask = await workbench.screenshot({ animations: 'disabled' });
      await hideMask.evaluate(node => node.remove());
      await tint.evaluate(node => node.remove());
      assert.ok(visibleMask.equals(hiddenMask), 'Composer gap mask must not paint over the workbench');
    };
    await page.goto(url + '#conversation/placeholder-shell');
    assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'Empty sessions default closed');
    await page.locator('#workbenchReopen').click();
    await empty(); await settled();
    await page.evaluate(() => { window.sameStructureTab = document.querySelector('#tab-interface'); });
    const emptyGeometry = await geometry();
    const interfaces = [{ id: 'structure', layers: [{ material: 'FTO', kind: 'substrate' }, { material: '钙钛矿', role: '吸光层' }, { material: 'Au', role: '金属电极' }] }];
    await update({ interfaces });
    await page.locator('#panel-interface.active').waitFor(); await settled();
    assert.deepEqual(await geometry(), emptyGeometry, 'Empty and real structures retain the same workbench shell geometry');
    assert.equal(await page.evaluate(() => sameStructureTab === document.querySelector('#tab-interface')), true, 'Reuse the original tab node');
    assert.equal(await page.locator('#tab-interface').getAttribute('aria-controls'), 'panel-interface');
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 3, 'Only actual layers are rendered');
    assert.equal(await page.locator('[data-workbench-close="interface"]').isVisible(), true);
    await page.locator('#tab-interface').focus(); await page.keyboard.press('Delete');
    await empty(); await settled();
    assert.deepEqual(await geometry(), emptyGeometry, 'Closing the final result preserves the complete shell');
    await page.reload(); await empty(); await settled();
    assert.deepEqual(await geometry(), emptyGeometry, 'The empty shell survives reload');
    await page.goto(url + '#conversation/other-empty');
    await page.locator('#workbenchReopen').waitFor();
    assert.equal(await page.locator('.workbench-tab:visible, #workbenchEmpty:visible, .iw-placeholder-layer').count(), 0);
    await page.goto(url + '#conversation/placeholder-shell');
    await empty();
    await page.evaluate(() => PVKWorkbenchContext.setTab('interface'));
    await page.locator('#panel-interface.active').waitFor();
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), false);
    await update({ interfaces, composition: [{ id: 'composition', constituents: ['Cs', 'FA'] }] });
    await page.locator('#tab-composition').click();
    await page.locator('#tab-interface').focus(); await page.keyboard.press('Delete');
    assert.equal(await page.locator('#tab-interface').isVisible(), false);
    assert.equal(await page.locator('#tab-composition').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#workbenchEmpty:visible, .iw-placeholder-layer').count(), 0);
    await page.locator('#tab-composition').focus(); await page.keyboard.press('Delete');
    await empty();
    for (const [width, height] of [[2187, 1253], [1920, 720], [2560, 900], [1920, 400]]) {
      await page.setViewportSize({ width, height }); await settled();
      await empty();
      await checkMaskBoundary();
    }
    await page.setViewportSize({ width: 1920, height: 900 }); await settled();
    await page.screenshot({ path: path.resolve(__dirname, '../previews/workbench-empty.png') });
    assert.deepEqual(errors, []);
    console.log('PASS: empty presentation tabs without result records; real layers, closing/reopening, composition-only results, reload and conversation isolation at 1920px+.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
