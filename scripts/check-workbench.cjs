const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, acceptDownloads: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const tab = (name) => page.locator(`[data-workbench-tab="${name}"]`).click();
  const active = () => page.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
  try {
    // Generic workbench updates belong to ordinary research chats, outside demo playback.
    await page.addInitScript(() => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 10, sessions: [
        { id: 'interface', title: '工作台测试', messages: [{ role: 'assistant', text: '工作台测试来源' }], layers: [], draft: '', files: [] },
        { id: 'composition', title: '空白工作台测试', messages: [], layers: [], draft: '', files: [] },
        { id: 'stability', title: '100°C 稳定性优化', demo: true, caseStudy: { id: 'stability', mode: 'live', cursor: 0 }, messages: [], layers: [], draft: '', files: [] }
      ] }));
    });
    await page.goto(url + '#conversation/interface');
    assert.deepEqual(await page.locator('.workbench-tab').allTextContents(), ['检索', '组分', '界面']);
    assert.equal(await page.locator('#workbenchPane .page-view-head, #workbenchPane h1, #workbenchPane .research-case-note').count(), 0);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    assert.equal(await page.locator('#panel-analysis, #panel-outputs, #layerList, #researchSchemeSelect').count(), 0);
    assert.equal(await page.locator('#researchSchemeLinks').count(), 0);
    assert.equal(await page.locator('.workbench-tab:not([hidden])').count(), 0);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    const before = await page.evaluate(() => localStorage.getItem('pvk.design-schemes.v1'));
    await page.evaluate(() => PVKWorkbenchContext.setLayers([{ id: 'test-layer', material: 'FTO', role: '透明电极' }]));
    assert.equal(await page.locator('.research-object').count(), 0);
    await page.evaluate(() => PVKResearch.update({
      analysis: [{ text: '旧摘要保留但禁止转成研究记录' }],
      composition: [{ id: 'task-composition', title: '本轮组分对象', target: '吸光层',
        constituents: ['Cs', 'FA'], recommendation: '仅用于测试的输入建议',
        analysisResult: { model_used: 'gaussian_process', features: ['Cs'], target: 'F_4' },
        candidates: [{ id: 'task-Cs8', name: 'Cs8', formula: 'FA₀.₉₂Cs₀.₀₈PbI₃', decision: '已确认纳入', verification: '待实验验证', source: { messageIndex: 0, label: '来源消息' } }],
        artifacts: [{ id: 'fixture-table', title: '测试夹具数据', filename: 'fixture-data.json', columns: ['x', 'y'], rows: [[0, 1], [1, 2]], chart: { xLabel: 'x', yLabel: 'y', points: [{x:0,y:1},{x:1,y:2}] } }],
        source: { messageIndex: 0, label: '来源消息' }, evidenceIds: ['task-evidence'] }],
      interfaces: [{ id: 'task-interface', title: '本轮界面对象', lower: 'NiOx', upper: '钙钛矿', inserts: ['SAM 候选'],
        candidates: [{ id: 'task-sam', name: 'MeO-DPPACz', decision: '待确认', verification: '待实验验证' }],
        fields: [{ name: '循环数', value: '待定', status: '待补充' }], source: { messageIndex: 0, label: '来源消息' }, evidenceIds: ['task-evidence'] }],
      evidence: [{ id: 'task-evidence', title: '本轮界面依据', doi: '10.1126/science.aef1620', type: '文献', query: 'SAM 与 NiOx 的匹配', source: '本轮资料 · 第 2 页', excerpt: '本次输入证据片段。', adopted: true }],
      outputs: [{ id: 'task-output', title: '本次交付候选', schemeId: 'PSC-001', status: '已交付' }]
    }));
    assert.equal(await page.evaluate(() => localStorage.getItem('pvk.design-schemes.v1')), before);
    await tab('composition');
    assert.match(await page.locator('#researchComposition').innerText(), /Cs · FA/);
    assert.doesNotMatch(await page.locator('#workbenchPane').textContent(), /旧摘要保留|组分稳定性分析|24.1%/);
    assert.equal(await page.locator('#researchComposition svg, #researchComposition table, #researchComposition button').count(), 0);
    await tab('interface');
    assert.equal(await page.locator('#researchInterface [data-research-action="locate-source"]').count(), 0);
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 2);
    assert.equal(await page.locator('#researchInterface [data-iw-candidate]').count(), 0);
    await page.locator('[data-iw-pick="layer-0"]').click();
    assert.match(await page.locator('#iwInspector').textContent(), /NiOx/);
    assert.equal(await page.locator('#researchInterface .device-layer').count(), 0);
    await tab('retrieval');
    await page.context().route('https://doi.org/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Paper page</title>' }));
    const [paperPage] = await Promise.all([page.waitForEvent('popup'), page.locator('[data-research-evidence="task-evidence"] .hit-go').click()]);
    await paperPage.waitForLoadState();
    assert.equal(paperPage.url(), 'https://doi.org/10.1126/science.aef1620');
    assert.equal(await paperPage.evaluate(() => window.opener === null), true);
    await paperPage.close();
    assert.equal(await active(), 'retrieval');
    assert.equal(await page.locator('#researchDetailDialog').count(), 0);
    assert.equal(await page.locator('[data-research-evidence="task-evidence"]').getAttribute('target'), '_blank');
    assert.equal(await page.locator('#researchEvidenceList .hit-item').count(), 1);
    assert.equal(await page.locator('#researchEvidenceList > .hit-item .hit-ico').count(), 0);
    assert.equal(await page.locator('#researchEvidenceList > .hit-item .hit-go svg').count(), 1);
    assert.equal(await page.locator('#researchEvidenceList .hit-l2').count(), 2);
    assert.equal(await page.locator('#researchRetrieval input, #researchRetrieval select, #researchRetrieval .research-evidence-uses').count(), 0);
    assert.equal(await page.locator('#researchEvidenceList .research-paper-doi').innerText(), 'DOI: 10.1126/science.aef1620');
    assert.equal(await page.locator('#researchEvidenceList .research-paper-journal').innerText(), 'Science');
    for (const name of ['composition', 'interface', 'retrieval']) {
      await tab(name); assert.equal(await page.locator('#researchSchemeLinks').count(), 0);
    }
    assert.equal(await page.locator('#workbenchPane [data-scheme-experiment], #workbenchPane .scheme-result, #workbenchPane .device-editor-shell').count(), 0);
    assert.equal(await page.locator('[data-research-action="open-global"], [data-research-action="save-output"]').count(), 0);
    await page.reload();
    await page.locator('[data-task="interface"]').click(); await tab('composition');
    assert.match(await page.locator('#researchComposition').innerText(), /Cs · FA/);
    await page.reload(); assert.equal(await active(), 'composition');
    assert.match(await page.locator('#researchComposition').innerText(), /Cs · FA/);
    await page.locator('[data-task="composition"]').click();
    assert.equal(await page.locator('.workbench-tab:not([hidden])').count(), 0);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    assert.equal(await page.locator('#researchSchemeLinks').count(), 0);
    await page.evaluate(() => PVKWorkbenchContext.setLayers([{ id: 'draft-layer', material: 'FTO', role: '透明电极', color: '#6f99bc' }]));
    assert.equal(await page.locator('[data-research-action="save-output"], [data-research-action="open-global"]').count(), 0);
    await page.reload();
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers[0].material), 'FTO');
    assert.equal(await page.evaluate(() => localStorage.getItem('pvk.design-schemes.v1')), before);
    const fixture = await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')));
    for (const [legacyTab, expected] of [['analysis', 'interface'], ['outputs', 'interface'], ['overview', 'interface'], ['retrieval', 'retrieval']]) {
      const migration = await browser.newContext(); const migrated = await migration.newPage();
      await migrated.addInitScript(({ fixture, tab }) => {
        fixture.sessions.forEach((session) => { session.tab = tab; session.workbenchVersion = 3; });
        localStorage.setItem('pvk.conversations.v1', JSON.stringify(fixture));
      }, { fixture, tab: legacyTab });
      await migrated.goto(url + '#conversation/interface');
      assert.equal(await migrated.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), expected);
      assert.equal(await migrated.evaluate(() => PVKWorkbenchContext.get().process.analysis[0].text), '旧摘要保留但禁止转成研究记录');
      assert.doesNotMatch(await migrated.locator('#workbenchPane').textContent(), /旧摘要保留/);
      await migration.close();
    }
    await page.goto(url + '#conversation/interface');
    await page.locator('#tab-composition').focus(); await page.keyboard.press('ArrowRight');
    assert.equal(await active(), 'interface');
    await page.keyboard.press('End'); assert.equal(await active(), 'interface');
    await page.keyboard.press('Home'); assert.equal(await active(), 'retrieval');
    await page.locator('[data-task="stability"]').click();
    for (let step = 0; step < 3; step++) await page.locator('#sendBtn').click();
    assert.equal(await page.locator('#researchComposition [data-research-candidate]').count(), 0);
    assert.equal(await page.locator('#researchInterface.research-object').count(), 1);
    assert.equal(await page.locator('#researchInterface #iwObjectSelect option').count(), 4);
    await page.locator('#iwObjectSelect').selectOption('case-device');
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 9);
    assert.equal(await page.locator('#researchComposition img').count(), 2);
    assert.match(await page.locator('#researchInterface .iw-layer').allTextContents().then((rows) => rows.join(' ')), /Al₂O₃/);
    assert.equal(await page.locator('#workbenchPane .research-result-chart svg').count(), 0);
    assert.equal(await page.locator('#workbenchPane .page-view-head, #workbenchPane h1, #workbenchPane .research-case-note').count(), 0);
    await tab('composition');
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const name of ['composition', 'interface', 'retrieval']) {
        await tab(name);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow: ${name} at ${width}`);
        assert.equal(await page.locator('#researchSchemeLinks').count(), 0);
        if (width === 1440) await page.locator('#workbenchShell').screenshot({ path: path.resolve(__dirname, `../previews/workbench-${name}.png`), animations: 'disabled' });
      }
      if (width === 375) { await tab('interface'); await page.locator('#workbenchShell').screenshot({ path: path.resolve(__dirname, '../previews/workbench-mobile.png'), animations: 'disabled' }); }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: domain objects, no reply summaries, source navigation, evidence links, compact actual composition fields, separate decision/validation states, removed global scheme entry, legacy storage preservation, isolation, persistence, migration, keyboard and responsive layout.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
