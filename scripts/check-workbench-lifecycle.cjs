const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15, sessions: [
        { id: 'empty', title: '空对话', messages: [], layers: [], files: [] },
        { id: 'legacy', title: '旧收起状态', messages: [], layers: [], files: [],
          researchProcess: { composition: [{ id: 'c', constituents: ['Cs', 'FA'] }] },
          workbench: { tabs: ['composition'], availableTabs: ['composition'], closedTabs: [], open: false, autoOpenBlocked: true } },
        { id: 'agents', title: '智能体对话', messages: [], layers: [], files: [],
          researchProcess: { composition: [{ id: 'c', constituents: ['Cs', 'FA'] }] },
          subagents: [{ id: 'data', state: 'done', messages: [{ role: 'assistant', text: '已完成数据整理' }] }] }
      ] }));
    });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const shell = page.locator('#workbenchShell');
    const tabs = () => page.locator('.workbench-tab:not([hidden])').evaluateAll(nodes => nodes.map(node => node.dataset.workbenchTab));
    const composition = [{ id: 'c', constituents: ['Cs', 'FA'] }];
    const interfaces = [{ id: 'i', lower: 'NiOx', upper: 'PVK' }];
    const update = data => page.evaluate(data => PVKResearch.update(data), data);
    await page.goto(url + '#conversation/empty');
    assert.equal(await page.locator('#workbenchOpen, #workbenchCollapse, .workbench-toggle').count(), 0);
    assert.equal(await shell.isVisible(), true, 'An empty conversation shows the workbench by default');
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), true);
    const agent = page.locator('#subagentPanel');
    assert.equal(await agent.isVisible(), true, 'An empty conversation shows the demonstration with results');
    assert.equal(await agent.getAttribute('data-mode'), 'overview');
    assert.deepEqual(await agent.locator('.agent-route-node').evaluateAll(nodes => nodes.map(node => node.dataset.state)), ['idle', 'idle', 'idle', 'idle']);
    assert.equal(await page.evaluate(() => PVKSubagents.hasActivity(JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(session => session.id === 'empty'))), false, 'Default visibility does not fabricate activity');
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(session => session.id === 'empty').subagentWorkbench.opened), []);
    assert.equal(await agent.locator('.subagent-message').count(), 0);
    assert.deepEqual(await tabs(), []);
    const defaultRoles = ['金属电极', '电子传输层', '钙钛矿层', '空穴传输层', '透明电极'];
    assert.deepEqual(await page.locator('#workbenchEmpty .iw-layer-name').allTextContents(), defaultRoles, 'Default structure follows the requested top-to-bottom order');
    assert.equal(await page.locator('#workbenchEmpty button, #workbenchEmpty [data-iw-pick], #workbenchEmpty [data-iw-analyze-composition]').count(), 0, 'The schematic creates no interactive research targets');
    assert.deepEqual(await page.evaluate(() => PVKWorkbenchContext.get().layers), [], 'The schematic creates no material records');
    for (const [width, height] of [[1920, 900], [2560, 720], [3440, 560], [1920, 400]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const scene = document.querySelector('#workbenchEmpty .iw-scene').getBoundingClientRect();
        const diagram = document.querySelector('#workbenchEmpty .iw-diagram').getBoundingClientRect();
        return diagram.width > 0 && diagram.height > 0 && diagram.left >= scene.left && diagram.right <= scene.right + 1 && diagram.top >= scene.top && diagram.bottom <= scene.bottom + 1;
      });
      await page.waitForFunction(() => {
        const card = document.querySelector('#workbenchShell').getBoundingClientRect(), center = document.querySelector('.conversation-center').getBoundingClientRect();
        const agent = document.querySelector('#subagentPanel').getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(document.querySelector('.conversation-layout')).getPropertyValue('--space-1'));
        return Math.abs(agent.top - gap) < 1 && Math.abs(card.top - agent.bottom - gap) < 1
          && agent.height >= 130 && agent.height <= 260
          && Math.abs(agent.left - card.left) < 1 && Math.abs(agent.right - card.right) < 1
          && Math.abs(innerHeight - card.bottom - gap) < 1
          && Math.abs(innerWidth - card.right - gap) < 1 && Math.abs(card.left - center.right - gap) < 1;
      });
      assert.deepEqual(await page.locator('#workbenchEmpty .iw-layer-name').allTextContents(), defaultRoles);
    }
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.screenshot({ path: path.resolve(__dirname, '../previews/workbench-default-five-layers-1920.png') });
    const idleGraph = await agent.locator('.agent-route').boundingBox();
    await page.locator('#subagentViewToggle').press('Enter');
    assert.equal(await agent.getAttribute('data-mode'), 'expanded', 'An idle demonstration can expand');
    assert.equal(await agent.locator('.subagent-panel-empty').isVisible(), true);
    assert.equal(await agent.locator('.subagent-panel-empty').textContent(), '等待子智能体开始执行');
    const expandedGraph = await agent.locator('.agent-route').boundingBox();
    assert.equal(expandedGraph.width, idleGraph.width);
    assert.equal(expandedGraph.height, idleGraph.height);
    await page.reload();
    assert.equal(await agent.getAttribute('data-mode'), 'expanded', 'Idle expansion persists through reload');
    await page.locator('#subagentViewToggle').press('Escape');
    assert.equal(await agent.getAttribute('data-mode'), 'overview');
    await update({ composition });
    assert.equal(await shell.isVisible(), true, 'Available results show automatically');
    assert.deepEqual(await tabs(), ['composition']);
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), false, 'A real selected result replaces the schematic');
    await page.locator('#tab-composition').press('Delete');
    assert.equal(await shell.isVisible(), true, 'Closing the final tab retains the result card');
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), true);
    assert.equal(await page.locator('.conversation-main .cmd-input').evaluate(node => node === document.activeElement), true, 'Focus returns to the main composer');
    await update({ composition });
    assert.deepEqual(await tabs(), [], 'Progress does not reopen a closed tab');
    assert.equal(await shell.isVisible(), true);
    await page.reload();
    assert.equal(await shell.isVisible(), true, 'The empty workbench remains visible through reload');
    assert.equal(await agent.isVisible(), true, 'The idle demonstration remains paired through reload');
    assert.equal(await agent.getAttribute('data-mode'), 'overview');
    assert.deepEqual(await tabs(), [], 'Closed tabs persist through reload');
    await update({ composition, interfaces });
    assert.deepEqual(await tabs(), ['interface']);
    assert.equal(await shell.isVisible(), true, 'A new unclosed result opens without a disclosure control');
    await page.evaluate(() => PVKWorkbenchContext.setTab('composition'));
    assert.deepEqual(await tabs(), ['interface', 'composition']);
    await page.locator('#tab-interface').press('Delete');
    assert.equal(await shell.isVisible(), true, 'Closing one of several tabs keeps results visible');
    assert.equal(await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), 'composition');
    await page.goto(url + '#conversation/legacy');
    assert.equal(await shell.isVisible(), true, 'Old manually collapsed results migrate to visible');
    assert.deepEqual(await tabs(), ['composition']);
    for (const width of [1920, 2560, 3440]) {
      await page.setViewportSize({ width, height: 720 });
      assert.equal(await page.locator('#workbenchOpen, #workbenchCollapse').count(), 0);
      assert.equal(await shell.isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.goto(url + '#conversation/agents');
    await page.evaluate(() => document.querySelectorAll('.workbench-tab-item:not([hidden]) .workbench-tab-close').forEach(button => button.click()));
    assert.equal(await shell.isVisible(), true);
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), true);
    assert.equal(await agent.isVisible(), true, 'Closing results preserves the agent presentation');
    assert.equal(await page.locator('#subagentViewToggle').evaluate(node => node === document.activeElement), true);
    await page.locator('#subagentViewToggle').press('Enter');
    assert.equal(await agent.getAttribute('data-mode'), 'expanded');
    await page.locator('#subagentViewToggle').press('Escape');
    assert.equal(await agent.getAttribute('data-mode'), 'overview');
    await page.evaluate(() => PVKWorkbenchContext.setTab('composition'));
    assert.equal(await shell.isVisible(), true, 'The original result entry reopens a closed result');
    assert.deepEqual(errors, []);
    console.log('PASS: always visible result workbench, empty placeholder, no collapse controls, legacy migration, tab closure/reopening, focus, persistence and independent agent disclosure at 1920–3440px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
