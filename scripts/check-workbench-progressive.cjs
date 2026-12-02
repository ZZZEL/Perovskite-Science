const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 580 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      const session = (id, subagents = []) => ({ id, title: id, messages: [], layers: [], draft: '', files: [], subagents });
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 10, sessions: [
        session('idle-only', [{ id: 'data', state: 'queued', messages: [] }]),
        session('agent-first', [{ id: 'data', state: 'running', messages: [{ role: 'request', text: '正在核对数据' }] }]),
        session('agent-first-collapsed', [{ id: 'composition', state: 'done', messages: [{ role: 'assistant', text: '组分分析完成' }] }])
      ] }));
    });
    const root = path.resolve(__dirname, '..');
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/idle-only');
    const shell = page.locator('#workbenchShell');
    const openFull = async () => {
      await page.locator('#subagentToggle').click();
      await page.locator('#subagentViewToggle').click();
    };
    const navigate = async id => {
      const task = page.locator(`[data-task="${id}"]`);
      if (!await task.isVisible()) await page.locator('#sidebarToggle').click();
      await task.click();
    };
    const mode = value => assertMode(value);
    async function assertMode(value) {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await shell.getAttribute('data-sections'), 'results');
      assert.equal(await shell.isVisible(), value !== 'agents');
      assert.equal(await page.locator('.workbench-results').isVisible(), value !== 'agents');
      assert.equal(await page.locator('#subagentContent').isVisible(), value !== 'results');
      assert.equal(await page.locator('.workbench-row-split').isVisible(), value !== 'results');
      const heights = await shell.evaluate(el => {
        const top = el.querySelector('.workbench-results'), bottom = document.querySelector('#subagentPanel');
        return { total: el.clientWidth, upper: top.getBoundingClientRect().width, lower: bottom.getBoundingClientRect().width };
      });
      if (value !== 'agents') assert.ok(Math.abs(heights.upper - heights.total) < 1, 'Results always retain their own full workbench width');
      if (value !== 'results') assert.ok(heights.lower > 0, 'Available agents retain their own visible column');
      assert.equal(await page.locator('#workbenchCollapse').isVisible(), value !== 'agents');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    assert.equal(await shell.isVisible(), false, 'Queued nodes alone never open the workbench');
    assert.equal(await page.locator('#subagentToggle').isVisible(), false);
    await page.locator('[data-task="agent-first"]').click();
    assert.equal(await shell.isVisible(), false, 'A real call defaults to the compact agent disclosure');
    assert.equal(await page.locator('#subagentToggle').isVisible(), true);
    assert.equal(await page.locator('#subagentToggle .agent-stack-avatar').count(), 1);
    await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
    assert.equal(await shell.isVisible(), false, 'Agent-only progress does not force expansion');
    await openFull();
    await mode('agents');
    await page.locator('#subagentToggle').click();
    assert.equal(await shell.isVisible(), false, 'The agent disclosure collapses an agent-only workbench');
    await openFull();
    assert.equal(await shell.isVisible(), false, 'Agent expansion does not open the result workbench');
    await mode('agents');
    assert.equal(await page.locator('.subagent-conversation:visible').getAttribute('data-active-agent'), 'data');
    assert.equal(await page.locator('#subagentPanel > .subagent-toolbar #subagentToggle').count(), 1);
    for (const [width, height] of [[1440, 960], [1280, 480], [375, 667]]) {
      await page.setViewportSize({ width, height });
      await mode('agents');
      await page.locator('#subagentToggle').click();
      await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
      assert.equal(await shell.isVisible(), false);
      await openFull(); await mode('agents');
    }
    await page.screenshot({ path: path.join(root, 'previews/workbench-agents-only.png'), animations: 'disabled' });
    await page.evaluate(() => PVKResearch.update({ evidence: [{ id: 'returned-1', title: '首条检索结果', doi: '10.1/test' }] }));
    await mode('split');
    assert.equal(await page.locator('.workbench-header #workbenchCollapse').count(), 1);
    assert.equal(await page.locator('.subagent-conversation:visible').getAttribute('data-active-agent'), 'data', 'New results preserve automatic execution emphasis');
    assert.equal(await page.locator('#tab-retrieval').getAttribute('aria-selected'), 'true');
    await page.evaluate(() => PVKWorkbenchContext.setProcess({ evidence: [
      { id: 'returned-1', title: '首条检索结果' }, { id: 'returned-2', title: '新增检索结果' }
    ] }));
    assert.equal(await page.locator('#researchEvidenceList .hit-item').count(), 2, 'Incoming data updates immediately');
    await page.locator('.workbench-row-split').press('Home');
    const minimumAgentWidth = await page.locator('.workbench-row-split').getAttribute('aria-valuenow');
    await page.locator('#workbenchCollapse').click();
    await page.locator('#workbenchOpen').click();
    assert.equal(await page.locator('.workbench-row-split').getAttribute('aria-valuenow'), minimumAgentWidth);
    await page.reload(); await mode('split');
    assert.equal(await page.locator('.workbench-row-split').getAttribute('aria-valuenow'), minimumAgentWidth);
    assert.equal(await page.locator('.subagent-conversation:visible').getAttribute('data-active-agent'), 'data');
    await navigate('agent-first-collapsed');
    assert.equal(await shell.isVisible(), false, 'A different conversation starts with its own collapsed section');
    await openFull(); await mode('agents');
    assert.equal(await page.locator('.subagent-conversation:visible').getAttribute('data-active-agent'), 'composition');
    await page.evaluate(() => PVKResearch.update({ evidence: [{ id: 'before-collapse', title: '已有检索结果' }] }));
    await page.locator('#workbenchCollapse').click();
    await page.evaluate(() => PVKResearch.update({ composition: [{ id: 'analysis', constituents: ['Cs', 'FA'] }] }));
    assert.equal(await shell.isVisible(), false, 'The second section cannot override manual collapse');
    await page.reload();
    assert.equal(await shell.isVisible(), false, 'Collapse persists across reload');
    await page.locator('#workbenchOpen').click(); await mode('split');
    await navigate('idle-only');
    assert.equal(await shell.isVisible(), false, 'State is isolated between conversations');
    await page.evaluate(() => PVKResearch.update({ evidence: [{ id: 'upper-first', title: '先返回的检索结果' }] }));
    await mode('results');
    await page.setViewportSize({ width: 1280, height: 580 });
    await page.screenshot({ path: path.join(root, 'previews/workbench-results-only.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: queued-call gate, independent progressive agent/results visibility, live incoming evidence, execution emphasis, manual result collapse, per-conversation state and agent pixel-width persistence.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
