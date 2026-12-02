const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const readDownload = require('./read-test-download.cjs');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  const state = () => page.evaluate(() => PVKWorkbenchContext.get());
  const download = async (selector) => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()]);
    return { name: file.suggestedFilename(), text: readDownload(await file.path(), file.suggestedFilename()) };
  };
  const preview = async (key) => {
    await page.locator(`[data-output-preview="${key}"]`).click();
    assert.equal(await page.locator(`#tab-report-${key}`).getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator(`#panel-report-${key}`).isVisible(), true);
    return download(`[data-output-download="${key}"]`);
  };
  try {
    await page.goto(url);
    assert.deepEqual(await page.locator('.task-link').evaluateAll((links) => links.map((link) => link.dataset.task)), ['stability', 'interface', 'knowledge']);
    await page.screenshot({ path: path.join(root, 'previews/demo-catalog-home.png') });
    assert.equal(await page.evaluate(() => typeof window.PVKDesignLibrary), 'undefined');
    assert.equal(await page.locator('#schemeLibraryNav, #researchSchemeLinks').count(), 0);
    for (const [id, turns, tasks] of [['stability', 3, 8], ['interface', 3, 6], ['knowledge', 2, 4]]) {
      await page.locator(`[data-task="${id}"]`).click();
      assert.equal((await state()).caseStudy.cursor, turns);
      assert.equal(await page.locator('#chatStream .is-user').count(), turns + (id === 'stability' ? 1 : 0));
      assert.equal(await page.locator('#chatStream .is-ai').count(), turns + (id === 'stability' ? 1 : 0));
      assert.equal(await page.locator('[aria-label="研究计划"] .pstep.is-done').count(), tasks);
      assert.equal(await page.locator('[aria-label="研究计划"] .psub-node.is-done').count(), tasks * 2);
      assert.equal(await page.locator('#chatStream [aria-busy="true"]').count(), 0);
      assert.equal(await page.locator('#researchEvidenceList .hit-item').count(), { stability: 4, interface: 3, knowledge: 2 }[id]);
      assert.equal(await page.locator('#researchRetrieval > :not(#researchEvidenceList)').count(), 0, 'Retrieval contains only search results');
      assert.equal(await page.locator('#researchInterface .iw-data-card, #researchInterface .research-artifact').count(), 0, 'Interface contains only the structure output');
      assert.equal(await page.locator('[data-report-preview]').count(), 0, 'Documents need a card click before creating a tab');
      assert.equal(await page.locator('#chatInput').innerText(), '');
    }
    assert.equal(await page.locator('#agentToggle').isVisible(), false);
    const tableFile = await preview('output-2-f4-worked-examples');
    assert.match(tableFile.text, /373.15/);
    assert.equal(tableFile.text.trim().split('\n').length, 3);
    const values = await page.evaluate(() => PVKDemoCases.get('knowledge').workbench(2).deliverables.find((item) => item.id === 'f4-worked-examples').rows);
    for (const row of values) assert.ok(Math.abs(row[5] - row[1] * row[2] * Math.exp(-3000 * (1 / row[4] - 1 / 298)) / 1e6) < 0.000001);
    const checklist = await preview('output-2-stability-reading-checklist');
    assert.match(checklist.text, /不能.*T80|T80.*不能/);
    assert.match(checklist.text, /教学示例/);
    await page.screenshot({ path: path.join(root, 'previews/demo-knowledge.png') });
    const outputTabs = await page.locator('[role="tab"][data-report-preview]').count();
    await page.locator('[data-output-preview="output-2-stability-reading-checklist"]').click();
    assert.equal(await page.locator('[role="tab"][data-report-preview]').count(), outputTabs, 'Repeated clicks reuse a preview tab');
    await page.reload();
    assert.equal(await page.locator('#tab-report-output-2-stability-reading-checklist').getAttribute('aria-selected'), 'true');
    await page.locator('[data-task="interface"]').click();
    assert.equal(await page.locator('[data-report-preview]').count(), 0, 'Preview tabs stay with their conversation');
    assert.doesNotMatch(await page.locator('#researchInterface').textContent(), /验证计划|研究决策|实验反馈|已有数据|复测矩阵/);
    const matrix = await preview('output-3-sam-followup-matrix');
    assert.equal(matrix.text.trim().split('\n').length, 4);
    assert.match(matrix.text, /MeO-4PADBC/);
    for (const [agent, count] of [['data', 4], ['interface', 6]]) {
      const mention = page.locator(`#chatStream [data-open-subagent="${agent}"]`).first();
      await mention.evaluate((el) => { el.closest('details').open = true; });
      await mention.click();
      assert.equal(await page.locator(`.subagent-message[data-subagent="${agent}"]`).count(), count);
    }
    await page.locator('.subagent-conversation:visible').press('Escape');
    await page.locator('[data-device-file="SAM.xlsx"]').click();
    assert.equal(await page.locator('.resource-preview-panel.active').count(), 1);
    const samFile = await download('.resource-preview-panel.active [data-kb-action="download"]');
    assert.equal(samFile.text.trim().split('\n').length, 21);
    assert.match(samFile.text, /0.0769517762922266/);
    await page.screenshot({ path: path.join(root, 'previews/demo-interface.png') });
    await page.locator('[data-task="stability"]').click();
    await page.locator('[data-device-report]').last().click();
    await page.frameLocator('.device-demo-preview-panel.active iframe').locator('h1').waitFor();
    assert.match(await page.locator('.device-demo-preview-panel.active .report-preview-format').innerText(), /^PDF/);
    assert.match(await page.frameLocator('.device-demo-preview-panel.active iframe').locator('html').innerHTML(), /data:image\/png;base64/);
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.screenshot({ path: path.join(root, `previews/conversation-one-research-${width}.png`) });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    // Replay both revised cards as independent live conversations.
    for (const [id, turns] of [['interface', 3], ['knowledge', 2]]) {
      await page.locator('.brand-mark').click();
      await page.locator(`[data-home-example="${id}"]`).click();
      const before = await page.locator('.task-link').count();
      assert.equal(await page.locator('.view.active').getAttribute('data-view-panel'), 'home');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.locator('#homeSendBtn').click();
      assert.equal((await state()).caseStudy.cursor, 1);
      assert.equal(await page.locator('.task-link').count(), before + 1);
      await page.waitForFunction(() => (PVKConversationFlow.progress(PVKWorkbenchContext.get().id)?.completed || 0) >= 2);
      assert.equal(await page.locator('#researchEvidenceList .hit-item').count(), id === 'knowledge' ? 2 : 3);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (let step = 2; step <= turns; step++) await page.locator('#sendBtn').click();
      assert.equal((await state()).caseStudy.cursor, turns);
      await page.reload();
      assert.equal((await state()).caseStudy.cursor, turns);
      assert.equal(await page.evaluate(() => localStorage.getItem('pvk.design-schemes.v1')), null, 'Research does not create archives');
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(root, `previews/demo-${id}-${width}.png`) });
      }
    }
    const old = await page.evaluate(() => ({ chats: JSON.parse(localStorage.getItem('pvk.conversations.v1')), schemes: JSON.parse(localStorage.getItem('pvk.design-schemes.v1')) }));
    old.chats.demoCatalogVersion = 9;
    old.schemes = { version: 1, schemes: [{ id: 'OLD-001', name: '已有记录一' }, { id: 'OLD-002', name: '旧样品记录' }] };
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const migration = await context.newPage(); migration.on('pageerror', (error) => errors.push(error.message));
    await migration.addInitScript((saved) => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved.chats));
      localStorage.setItem('pvk.design-schemes.v1', JSON.stringify(saved.schemes));
      localStorage.setItem('pvk.design-scheme-demo-cases', '1');
    }, old);
    await migration.goto(url);
    assert.equal(await migration.locator('.task-link').count(), 3);
    assert.deepEqual(await migration.evaluate(() => JSON.parse(localStorage.getItem('pvk.design-schemes.v1'))), old.schemes);
    assert.equal(await migration.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.backup.v10')).sessions.length), 5);
    assert.equal(await migration.evaluate(() => localStorage.getItem('pvk.design-schemes.backup.v2')), null);
    await migration.reload();
    assert.equal(await migration.locator('.task-link').count(), 3);
    assert.deepEqual(await migration.evaluate(() => JSON.parse(localStorage.getItem('pvk.design-schemes.v1'))), old.schemes);
    await context.close();
    assert.deepEqual(errors, []);
    console.log('PASS: exactly three initial histories without a global archive; autonomous cases 2/3, agents, evidence, attachments, computed examples, downloadable deliverables/reports, migration backups, reload, isolation and responsive layouts.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
