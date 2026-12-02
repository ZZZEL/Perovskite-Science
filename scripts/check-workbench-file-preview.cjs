const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 960 }, reducedMotion: 'reduce', acceptDownloads: true });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/stability');
    await page.locator('#kbMineList[aria-busy="false"]').waitFor({ state: 'attached' });
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const checkPreview = async () => {
      await settle();
      const geometry = await page.locator('[data-workbench-panel].active').evaluate(panel => {
        const pane = panel.parentElement, header = pane.previousElementSibling;
        const body = panel.querySelector('.resource-preview-body, .device-demo-report-preview');
        const p = panel.getBoundingClientRect(), h = header.getBoundingClientRect(), b = body.getBoundingClientRect(), r = pane.getBoundingClientRect();
        const inset = parseFloat(getComputedStyle(pane).paddingTop);
        const tabs = pane.parentElement.querySelector('.workbench-header').getBoundingClientRect();
        return { headerHeight: h.height, expectedHeight: 41,
          toolbarSeparated: header.matches('.report-preview-header') && !panel.querySelector('.report-preview-header') && Math.abs(h.top - tabs.bottom) < 1 && Math.abs(h.bottom - r.top) < 1,
          headerChildren: header.children.length, title: header.firstElementChild.className,
          buttonCount: header.querySelectorAll('button').length, label: header.querySelector('button').textContent.trim(),
          icon: !!header.querySelector('button svg[aria-hidden="true"]'),
          fillsPane: Math.abs(p.top - r.top - inset) < 1 && Math.abs(p.bottom - r.bottom + inset) < 1 && Math.abs(p.width - r.width + inset * 2) < 1,
          fillsBody: Math.abs(b.top - p.top) < 1 && Math.abs(b.bottom - p.bottom) < 1 && Math.abs(b.width - p.width) < 1,
          paneOverflow: pane.scrollHeight > pane.clientHeight + 1, pageOverflow: document.documentElement.scrollWidth > innerWidth };
      });
      assert.equal(geometry.headerHeight, geometry.expectedHeight, 'Filename bar has a bounded shared height');
      assert.equal(geometry.headerChildren, 2);
      assert.equal(geometry.title, 'report-preview-name');
      assert.equal(geometry.buttonCount, 1);
      assert.equal(geometry.label, '下载');
      for (const key of ['toolbarSeparated', 'icon', 'fillsPane', 'fillsBody']) assert.equal(geometry[key], true, key);
      assert.equal(geometry.paneOverflow, false); assert.equal(geometry.pageOverflow, false);
    };
    const download = async name => {
      const pending = page.waitForEvent('download');
      await page.locator('.workbench-results > .report-preview-header button').click();
      assert.equal((await pending).suggestedFilename(), name);
    };
    for (const name of ['science_aef1620_sm_excerpts.pdf', 'perovskite_devices.xlsx', '稳定性测试要求.docx']) {
      await page.locator('#chatStream [data-device-file]').filter({ hasText: name }).first().evaluate(button => button.click());
      await checkPreview(); await download(name);
    }
    await page.locator('.workbench-results > .report-preview-header .report-preview-name').evaluate(el => { el.textContent = '超长文件名称'.repeat(40) + '.docx'; });
    await checkPreview();
    assert.equal(await page.locator('.workbench-results > .report-preview-header').evaluate(header => {
      const title = header.firstElementChild, button = header.querySelector('button');
      return title.scrollWidth > title.clientWidth && title.getBoundingClientRect().right <= button.getBoundingClientRect().left && button.getBoundingClientRect().right <= header.getBoundingClientRect().right;
    }), true, 'Long filenames truncate before the download control');
    await page.locator('.resource-preview-panel.active .resource-preview-body').evaluate(body => { body.querySelector('pre').textContent = '长文档正文\n'.repeat(300); body.scrollTop = body.scrollHeight; });
    await checkPreview();
    assert.equal(await page.locator('.resource-preview-panel.active .resource-preview-body').evaluate(body => body.scrollTop > 0), true, 'Long documents scroll inside the body while keeping the header fixed');
    await page.locator('#chatStream [data-device-file]').evaluateAll(buttons => buttons.forEach(button => button.click()));
    const navigation = page.locator('.workbench-navigation');
    await settle();
    assert.equal(await navigation.evaluate(el => el.scrollWidth > el.clientWidth), true);
    const activeVisible = () => navigation.evaluate(el => {
      const tab = el.querySelector('.workbench-tab.active').closest('.workbench-tab-item').getBoundingClientRect(), r = el.getBoundingClientRect();
      return tab.left >= r.left - 1 && tab.right <= r.left + el.clientWidth + 1;
    });
    assert.equal(await activeVisible(), true, 'Opening the last file reveals its entire tab and close control');
    await navigation.hover();
    const before = await navigation.evaluate(el => el.scrollLeft);
    await page.mouse.wheel(0, -320);
    await page.waitForFunction(left => document.querySelector('.workbench-navigation').scrollLeft < left, before);
    const manualPosition = await navigation.evaluate(el => el.scrollLeft);
    await page.evaluate(() => { PVKWorkbenchShell.refresh(); PVKSubagents.syncView(); }); await settle();
    assert.equal(await navigation.evaluate(el => el.scrollLeft), manualPosition, 'Routine updates preserve manual tab scrolling');
    await page.mouse.wheel(-240, 0);
    await page.waitForFunction(left => document.querySelector('.workbench-navigation').scrollLeft < left, manualPosition);
    await page.locator('.workbench-tab.active').focus(); await page.keyboard.press('Home'); await settle();
    assert.equal(await activeVisible(), true);
    await page.keyboard.press('End'); await settle(); assert.equal(await activeVisible(), true);
    await page.keyboard.press('Delete'); await settle(); assert.equal(await activeVisible(), true, 'Closing the selected file reveals its neighbor');
    for (const viewport of [{ width: 1920, height: 600 }, { width: 2560, height: 1320 }]) {
      await page.setViewportSize(viewport); await checkPreview(); assert.equal(await activeVisible(), true);
    }
    await page.setViewportSize({ width: 1920, height: 960 });
    await page.reload(); await checkPreview(); assert.equal(await activeVisible(), true);
    await page.screenshot({ path: path.join(root, 'previews/workbench-file-preview-1920.png'), animations: 'disabled' });
    await page.locator('[data-task="knowledge"]').click();
    for (const [key, name] of [['output-2-stability-reading-checklist', '稳定性文献阅读清单.docx'], ['output-2-f4-worked-examples', 'F4教学示例核算表.xlsx']]) {
      await page.locator(`[data-output-preview="${key}"]`).evaluate(button => button.click());
      await checkPreview(); await download(name);
    }
    // Use the existing completed-history fixture to exercise the delivered report.
    await page.locator('[data-task="stability"]').click();
    await page.evaluate(() => {
      const session = PVKWorkbenchContext.get(), history = PVKDemoCases.history('stability');
      Object.assign(session, { caseStudy: history.caseStudy, recipeSelection: history.recipeSelection, layerCompositionRuns: history.layerCompositionRuns, messages: history.messages });
      PVKWorkbenchContext.refreshWorkbench(); PVKWorkbenchContext.openReportPreview(2);
    });
    await page.locator('.device-demo-report-preview').waitFor();
    await checkPreview(); await download('器件设计报告-v1.pdf');
    await page.locator('[data-task="interface"]').click();
    assert.equal(await page.locator('.workbench-results > .report-preview-header').count(), 0, 'Structure selection has no stale file toolbar');
    const memo = page.locator('[data-output-preview]').filter({ hasText: 'SAM筛选纪要-v2.docx' });
    await memo.evaluate(button => button.click());
    await checkPreview(); await download('SAM筛选纪要-v2.docx');
    const memoTitle = await page.locator('.report-preview-name').textContent();
    await page.locator('#tab-interface').click();
    assert.equal(await page.locator('.workbench-results > .report-preview-header').count(), 0);
    await memo.evaluate(button => button.click()); await checkPreview();
    assert.equal(await page.locator('.report-preview-name').textContent(), memoTitle, 'Reopening restores the matching toolbar');
    await page.screenshot({ path: path.join(root, 'previews/workbench-preview-header-interface-1920.png'), animations: 'disabled' });
    await page.locator('.workbench-tab.active').focus(); await page.keyboard.press('Delete');
    assert.equal(await page.locator('.workbench-results > .report-preview-header').count(), 0, 'Closing the preview removes its toolbar');
    assert.deepEqual(errors, []);
    console.log('PASS: bounded filename bars, name/download-only headers, full preview fill, file/output/report downloads, wheel/keyboard tab scrolling, update/reload persistence and adaptive heights at 1920–2560px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
