const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const readDownload = require('./read-test-download.cjs');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  const cursor = () => page.evaluate(() => PVKWorkbenchContext.get().caseStudy?.cursor);
  const openAgent = async (id) => {
    const mention = page.locator(`#chatStream [data-open-agent="${id}"]`).first();
    await mention.evaluate((el) => { el.closest('.proc-card').querySelectorAll('details').forEach((details) => { details.open = true; }); });
    await mention.click();
  };
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('#startCompleteCase').click();
    assert.match(await page.locator('#homeInput').innerText(), /100 °C/);
    await page.locator('#homeSendBtn').click();
    const id = await page.evaluate(() => PVKWorkbenchContext.get().id);
    assert.equal(await cursor(), 1);
    assert.equal(await page.locator('#chatStream .case-file [data-device-file]').count(), 3);
    await page.locator('#chatStream .case-file [data-device-file="perovskite_devices.xlsx"]').locator('..').click({ position: { x: 5, y: 5 } });
    assert.match(await page.locator('.resource-preview-panel.active .kb-preview-text').innerText(), /Cs,MA,Other,F_4/);
    const [csvDownload] = await Promise.all([page.waitForEvent('download'), page.locator('.resource-preview-panel.active [data-kb-action="download"]').click()]);
    assert.equal(csvDownload.suggestedFilename(), 'perovskite_devices.xlsx');
    assert.equal(readDownload(await csvDownload.path(), csvDownload.suggestedFilename()).trim().split('\n').length, 16);
    assert.equal(await page.locator('.resource-preview-panel.active').count(), 1);
    assert.equal(await page.locator('#researchEvidenceList .hit-item').count(), 4);
    assert.equal(await page.locator('#researchComposition img').count(), 0);
    await page.locator('.recipe-option').first().hover();
    await page.locator('[data-adopt-recipe]:not(:disabled)').first().click();
    await page.locator('#tab-interface').click();
    await page.locator('[data-iw-analyze-composition]').click();
    assert.equal(await page.locator('#researchComposition img').count(), 2);
    assert.equal(await page.locator('#researchComposition img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0)), true);
    assert.match(await page.locator('#researchComposition').textContent(), /高斯过程回归/);
    assert.doesNotMatch(await page.locator('#researchComposition').textContent(), /推荐配比/);
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers.length), 7);
    assert.equal(await page.locator('#deviceDemoDelivery').count(), 0);
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().caseStudy.schemeId || null), null);
    await page.locator('[data-workbench-tab="retrieval"]').click();
    assert.equal(await page.locator('[data-research-evidence="case-paper"]').getAttribute('href'), 'https://doi.org/10.1126/science.aef1620');
    assert.equal(await page.locator('[data-research-evidence="case-paper"]').getAttribute('target'), '_blank');
    assert.equal(await page.locator('#researchDetailDialog').count(), 0);
    for (const [agent, count] of [['data', 2], ['composition', 4], ['interface', 4]]) {
      await openAgent(agent);
      assert.equal(await page.locator(`.subagent-message[data-subagent="${agent}"]`).count(), count);
    }
    await page.locator('.subagent-conversation:visible').press('Escape');
    await page.reload();
    assert.equal(await cursor(), 1);
    assert.equal(await page.locator('#chatStream .case-file [data-device-file]').count(), 3);
    for (let step = 2; step <= 3; step++) {
      await page.locator('#sendBtn').click();
      assert.equal(await cursor(), step);
      assert.match(await page.locator('[data-device-report]').last().innerText(), /v1/);
      if (step === 2) {
        assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().caseStudy.schemeId || null), null);
        assert.equal(await page.locator('#researchSchemeLinks, #schemeLibraryNav').count(), 0);
        await page.locator('[data-device-report]').last().click();
        await page.frameLocator('.device-demo-preview-panel.active iframe').locator('h1').waitFor();
        await page.frameLocator('.device-demo-preview-panel.active iframe').getByRole('heading', { name: '三位子智能体的协作对话', exact: true }).waitFor();
        await page.locator('[data-workbench-tab="interface"]').click();
      }
    }
    // Include the explicit recipe adoption and its generated-structure reply.
    assert.equal(await page.locator('#chatStream .is-user').count(), 5);
    assert.equal(await page.locator('#chatStream .is-ai').count(), 5);
    assert.equal(await page.locator('[aria-label="研究计划"]').count(), 0);
    assert.equal(await page.locator('[aria-label="执行过程"]').first().locator('.pstep.is-done').count(), 5);
    for (const agent of ['data', 'composition', 'interface']) {
      await openAgent(agent);
      assert.equal(await page.locator(`.subagent-message[data-subagent="${agent}"]`).count(), agent === 'data' ? 4 : 6);
    }
    await page.locator('.subagent-conversation:visible').press('Escape');
    assert.match(await page.locator('[data-device-report]').last().innerText(), /v1/);
    await page.locator('[data-device-report]').last().click();
    await page.frameLocator('.device-demo-preview-panel.active iframe').locator('h1').waitFor();
    const checkReportSurface = async () => {
      const frame = page.locator('.device-demo-preview-panel.active iframe');
      assert.equal(await frame.evaluate((el) => {
        const pane = document.querySelector('#workbenchPane');
        const a = el.getBoundingClientRect(), b = pane.getBoundingClientRect();
        const header = el.parentElement.querySelector('.report-preview-header').getBoundingClientRect();
        return Math.abs(a.left - b.left) < 1 && Math.abs(a.top - header.bottom) < 1 && Math.abs(header.top - b.top) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height + header.height - b.height) < 1 && getComputedStyle(el).borderTopWidth === '0px' && pane.scrollHeight === pane.clientHeight;
      }), true, 'The report fills the pane below its header without an outer frame or nested scrollbar');
      const documentLayout = await page.frameLocator('.device-demo-preview-panel.active iframe').locator('body').evaluate((body) => {
        const css = getComputedStyle(body), heading = body.querySelector('h1').getBoundingClientRect();
        return css.marginTop === '0px' && css.marginLeft === '0px' && Math.abs(heading.top - parseFloat(css.paddingTop)) < 1 && body.scrollWidth <= innerWidth;
      });
      assert.equal(documentLayout, true, 'The embedded report uses one content inset without standalone page margins');
      assert.equal(await frame.getAttribute('sandbox'), '', 'Embedded reports retain their sandbox');
    };
    await checkReportSurface();
    await page.screenshot({ path: path.join(root, 'previews/device-design-report-flat.png') });
    const reportHeader = page.locator('.device-demo-preview-panel.active .report-preview-header');
    assert.match(await reportHeader.locator('.report-preview-name').innerText(), /v1/);
    assert.match(await reportHeader.locator('.report-preview-format').innerText(), /^PDF · /);
    const [reportDownload] = await Promise.all([page.waitForEvent('download'), reportHeader.locator('[data-report-download]').click()]);
    assert.match(reportDownload.suggestedFilename(), /v1.*\.pdf$/);
    assert.match(readDownload(await reportDownload.path(), reportDownload.suggestedFilename()), /后续研究建议/);
    assert.equal(await page.locator('#workbenchCollapse').innerText(), '');
    assert.equal(await page.locator('#workbenchCollapse svg').count(), 1);
    assert.equal(await page.locator('#workbenchCollapse').getAttribute('aria-label'), '收起工作台');
    await page.locator('#workbenchCollapse').click();
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    await page.locator('#workbenchOpen').click();
    assert.equal(await page.locator('.workbench-tab.active').innerText(), '报告 v1');
    const report = await page.frameLocator('.device-demo-preview-panel.active iframe').locator('html').innerHTML();
    for (const expected of ['数据智能体', '组分智能体', '界面智能体', 'RAG 依据', '后续研究建议', 'FA₀.₉₂Cs₀.₀₈PbI₃', '−1.032', '第 2 轮', 'data:image/png;base64,']) assert.ok(report.includes(expected), expected);
    assert.equal((report.match(/data:image\/png;base64,/g) || []).length, 2);
    await page.reload();
    assert.equal(await cursor(), 3);
    assert.equal(await page.locator('.device-demo-message-artifacts [data-device-report]').count(), 1);
    assert.equal(await page.locator('[data-workbench-tab="report-2"]').count(), 1, 'Preview tab survives reload');
    assert.equal(await page.locator('[data-device-report]').last().locator('..').locator('.kb-mf-size').innerText(), 'PDF');
    await page.locator('[data-device-report]').first().focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.workbench-tab.active').innerText(), '报告 v1');
    await page.reload();
    assert.equal(await page.locator('.workbench-tab.active').innerText(), '报告 v1', 'Reload retains the selected version');
    await page.locator('[data-device-report]').last().click({ position: { x: 5, y: 5 } });
    assert.equal(await page.locator('.workbench-tab.active').innerText(), '报告 v1');
    assert.equal(await page.locator('[data-workbench-tab="report-2"]').count(), 1, 'Opening twice reuses the version tab');
    await page.locator('.workbench-tab.active').press('Home');
    assert.equal(await page.locator('.workbench-tab.active').innerText(), '检索');
    await page.locator('[data-workbench-tab="interface"]').click();
    await page.screenshot({ path: path.join(root, 'previews/device-design-demo.png') });
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.locator('[data-device-report]').last().click();
      await page.frameLocator('.device-demo-preview-panel.active iframe').locator('h1').waitFor();
      await checkReportSurface();
      assert.equal(await page.locator('.device-demo-preview-panel.active').evaluate((el) => { const rect = el.getBoundingClientRect(); return rect.left >= 0 && rect.right <= innerWidth && el.scrollWidth <= el.clientWidth; }), true);
      await page.locator('[data-workbench-tab="interface"]').click();
    }
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('#deviceDemoDelivery').count(), 0);
    assert.equal(await page.locator('[data-device-report], [data-report-preview]').count(), 0);
    await page.locator(`[data-task="${id}"]`).click();
    assert.equal(await cursor(), 3);
    assert.match(await page.locator('[data-device-report]').last().innerText(), /v1/);
    const legacy = await page.evaluate(() => {
      const session = PVKDemoCases.seed('stability', 'legacy-live');
      const first = PVKDeviceDemo.previousSteps[0];
      session.caseStudy.version = 3;
      Object.assign(session, { files: [], draft: PVKDeviceDemo.previousSteps[1].user,
        messages: [{ role: 'user', step: 1, text: first.user }, { role: 'assistant', step: 1, stage: first.title, text: '保留我编辑过的 AI 记录' }, { role: 'user', text: '保留自定义研究备注' }] });
      session.caseStudy.cursor = 1;
      const custom = JSON.parse(JSON.stringify(session)); custom.id = 'legacy-custom'; custom.draft = '保留我的自定义草稿';
      return { version: 1, demoCatalogVersion: 8, sessions: [session, custom] };
    });
    const migrationContext = await browser.newContext({ reducedMotion: 'reduce' });
    const migration = await migrationContext.newPage();
    migration.on('pageerror', (error) => errors.push(error.message));
    await migration.addInitScript((stored) => localStorage.setItem('pvk.conversations.v1', JSON.stringify(stored)), legacy);
    await migration.goto(url + '#conversation/legacy-live');
    assert.equal(await migration.evaluate(() => PVKWorkbenchContext.get().caseStudy.cursor), 3);
    assert.equal(await migration.locator('.task-link').count(), 3);
    const backup = await migration.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.backup.v10')));
    assert.equal(backup.sessions.length, 2);
    assert.match(JSON.stringify(backup), /保留我编辑过的 AI 记录/);
    assert.match(JSON.stringify(backup), /保留自定义研究备注/);
    assert.match(JSON.stringify(backup), /保留我的自定义草稿/);
    assert.equal(await migration.locator('#chatInput').innerText(), '');
    await migrationContext.close();
    assert.deepEqual(errors, []);
    console.log('PASS: three meaningful user turns, autonomous compound execution, inspectable/downloadable fixtures, RAG citations, real charts, eight plan nodes and 16 tool nodes, three agents with follow-up collaboration, seven layers, versioned portable reports, reload, isolation and 1920/2560 layouts.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
