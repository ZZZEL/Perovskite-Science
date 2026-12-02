const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      const session = (id, subagents = []) => ({ id, title: id, messages: [], layers: [], files: [], subagents });
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 10, sessions: [
        session('tabs'), session('agents', [{ id: 'data', state: 'done', messages: [{ role: 'assistant', text: '数据完成' }] }])
      ] }));
    });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    await page.goto(url + '#conversation/tabs');
    const process = { evidence: [{ id: 'e', title: '检索结果' }], interfaces: [{ id: 'i', lower: 'NiOx', upper: 'PVK' }], composition: [{ id: 'c', constituents: ['Cs', 'FA'] }] };
    const update = () => page.evaluate(data => PVKResearch.update(data), process);
    const tabs = () => page.locator('.workbench-tab:not([hidden])').evaluateAll(items => items.map(el => el.dataset.workbenchTab));
    const active = () => page.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
    const close = async id => {
      const button = page.locator(`[data-workbench-close="${id}"]`);
      await button.locator('..').hover(); await button.click();
    };
    await update();
    assert.deepEqual(await tabs(), ['retrieval', 'interface', 'composition']);
    assert.equal(await page.locator('.workbench-tab-item:not([hidden]) .workbench-tab-close').count(), 3);
    assert.equal(await page.locator('button button').count(), 0);
    await page.locator('#tab-interface').click();
    await close('retrieval'); assert.equal(await active(), 'interface');
    await update(); assert.deepEqual(await tabs(), ['interface', 'composition']);
    await page.reload();
    await page.locator('#tab-interface').waitFor();
    assert.deepEqual(await tabs(), ['interface', 'composition']);
    await page.evaluate(() => PVKWorkbenchContext.setTab('retrieval'));
    assert.equal(await active(), 'retrieval');
    await page.locator('#tab-interface').click(); await page.keyboard.press('Delete');
    assert.equal(await active(), 'composition', 'Active closure selects right neighbor');
    await close('composition'); assert.equal(await active(), 'retrieval', 'Last closure selects left neighbor');
    await close('retrieval');
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    assert.equal(await page.locator('#workbenchOpen').evaluate(el => el === document.activeElement), true);
    await update(); assert.deepEqual(await tabs(), []);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    await page.evaluate(() => PVKWorkbenchContext.setTab('retrieval'));
    assert.equal(await page.locator('#workbenchShell').isVisible(), true);
    assert.deepEqual(await tabs(), ['retrieval']);
    await page.locator('[data-task="agents"]').click(); await update();
    await page.locator('#subagentToggle').click();
    await page.locator('#subagentViewToggle').click();
    await page.locator('#subagentSplit').press('Home');
    for (const id of ['retrieval', 'interface', 'composition']) await close(id);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'Closing the last result collapses only results');
    assert.equal(await page.locator('#subagentPanel').isVisible(), true);
    assert.equal(await page.locator('.subagent-message').count(), 1);
    await page.evaluate(() => PVKWorkbenchContext.setTab('interface'));
    assert.equal(await page.locator('#subagentSplit').getAttribute('aria-valuenow'), '256', 'Reopening results preserves the independent agent width');
    await page.locator('[data-task="tabs"]').click(); assert.deepEqual(await tabs(), ['retrieval']);

    // Use the original file cards and generated report cards in a separate demo context.
    const demo = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
    const closePreview = async (id) => {
      const button = demo.locator(`[data-workbench-close="${id}"]`);
      await button.locator('..').hover(); await button.click();
    };
    demo.on('pageerror', error => errors.push(error.message));
    await demo.goto(url + '#conversation/stability');
    await demo.locator('#kbMineList[aria-busy="false"]').waitFor({ state: 'attached' });
    const file = demo.locator('#chatStream .case-file [data-device-file="perovskite_devices.xlsx"]');
    await file.click();
    const fileId = await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
    await closePreview(fileId);
    assert.equal(await demo.locator('[data-resource-preview-session]').count(), 0);
    assert.equal(await demo.locator('.workbench-tab-item').evaluateAll(items => items.every(item => item.querySelector('.workbench-tab'))), true);
    await file.click(); assert.equal(await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), fileId);
    await demo.reload(); assert.equal(await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), fileId);
    // Close and reopen an actual generated report from its original card.
    const report = demo.locator('#chatStream [data-device-report]').last();
    assert.ok(await report.count(), 'Completed demo exposes its report card');
    {
      await report.click();
      const reportId = await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
      assert.match(reportId, /^report-/);
      await closePreview(reportId);
      assert.equal(await demo.locator(`[data-report-preview="${reportId}"]`).count(), 0);
      await report.click(); assert.equal(await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), reportId);
    }
    await demo.locator('[data-task="knowledge"]').click();
    const output = demo.locator('[data-output-preview="output-2-stability-reading-checklist"]');
    await output.click();
    const outputId = await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
    await closePreview(outputId);
    assert.equal(await demo.locator(`[data-report-preview="${outputId}"]`).count(), 0);
    await output.click();
    assert.equal(await demo.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), outputId);
    await demo.screenshot({ path: path.resolve(__dirname, '../previews/workbench-closable-tabs-desktop.png'), animations: 'disabled' });
    for (const width of [1440, 768, 375]) {
      await demo.setViewportSize({ width, height: 960 });
      await demo.locator('.workbench-tab.active').focus();
      await demo.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await demo.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await demo.locator('.workbench-tabs').evaluate(bar => {
        const tab = bar.querySelector('.tab.active'), css = getComputedStyle(tab);
        const label = tab.querySelector('.workbench-tab-label'), icon = tab.querySelector('.workbench-tab-icon'), close = tab.nextElementSibling;
        return getComputedStyle(bar.querySelector('.tabbar-slider')).display === 'none' && parseFloat(css.borderRadius) > 0
          && getComputedStyle(label).textAlign === 'left'
          && Math.abs(icon.getBoundingClientRect().left - tab.getBoundingClientRect().left - parseFloat(css.paddingLeft)) < 1
          && Math.abs(label.getBoundingClientRect().left - icon.getBoundingClientRect().right - parseFloat(css.columnGap)) < 1
          && label.getBoundingClientRect().right <= close.getBoundingClientRect().left + 1;
      }), true, 'Rounded document labels replace the underline and preserve close-button space');
    }
    await demo.screenshot({ path: path.resolve(__dirname, '../previews/workbench-closable-tabs.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: closable document labels, neighbor selection, keyboard/focus, progress/reload isolation, explicit reopening, agent-only layout, previews, wrapper cleanup and responsive label geometry.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
