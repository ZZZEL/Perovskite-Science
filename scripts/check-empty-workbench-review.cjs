const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const server = createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 2187, height: 1253 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (!localStorage.getItem('pvk.conversations.v1')) localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15, sessions: [
        { id: 'review-empty', title: '正文与空工作台检查', layers: [], files: [], messages: [{ role: 'assistant', text: '中心智能体整理结果，数据智能体核对来源。组分智能体与界面智能体协同分析。\n\n**保留原有强调。** [查看来源](https://example.com)' }] }
      ] }));
    });
    const url = `http://127.0.0.1:${server.address().port}/index.html#conversation/review-empty`;
    const settle = async () => {
      await page.waitForFunction(() => !document.querySelector('.subagent-transfer'));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    };
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(s => s.id === 'review-empty'));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    console.log('Loaded review fixture');
    await settle();
    assert.equal(await page.locator('#chatStream .ans-text .agent-pill').count(), 0);
    assert.match(await page.locator('#chatStream .ans-text').innerText(), /中心智能体.*数据智能体/);
    assert.equal(await page.locator('#chatStream .ans-text :is(strong, b)').innerText(), '保留原有强调。');
    assert.equal(await page.locator('#overlayAgentPanel .agent-pill').count(), 4, 'Workbench diagram identities remain capsules');
    await page.locator('.sess-row').filter({ has: page.locator('[data-task="review-empty"]') }).locator('.task-options').click();
    const menu = await page.locator('#taskActionsMenu .pl-mi').evaluateAll(nodes => nodes.map(node => {
      const css = getComputedStyle(node); return { size: css.fontSize, weight: css.fontWeight, color: css.color };
    }));
    assert.ok(menu.every(item => item.size === '14px' && item.weight === '400'), JSON.stringify(menu));
    assert.notEqual(menu[0].color, menu[1].color, 'Deletion retains its semantic color');
    await page.screenshot({ path: path.join(root, 'previews/review-menu-2187.png') });
    await page.keyboard.press('Escape');
    const empty = async () => {
      assert.equal(await page.locator('#workbenchShell').isVisible(), true);
      assert.deepEqual(await page.locator('.workbench-tab:visible').allTextContents(), ['智能体']);
      assert.equal(await page.locator('.workbench-tab-close:visible').count(), 0);
      assert.equal(await page.locator('#subagentPanel').isVisible(), true);
      assert.equal(await page.locator('#workbenchEmpty').isVisible(), false);
      assert.deepEqual((await state()).workbench.tabs, []);
      assert.equal((await state()).tab, 'agents');
    };
    await empty();
    await page.locator('#workbenchAgentToggle').press('Delete'); await empty();
    await page.locator('#workbenchAgentToggle').press('ArrowRight'); await empty();
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(); await empty();
    for (const [width, height] of [[2187, 1253], [1920, 900], [1920, 480]]) {
      await page.setViewportSize({ width, height }); await settle(); await empty();
    }
    await page.evaluate(() => PVKResearch.update({ interfaces: [{ id: 'actual-device', layers: [{ material: 'FTO', kind: 'substrate' }, { material: 'Au', role: '金属电极' }] }] }));
    await page.locator('#tab-interface').click();
    await page.locator('#panel-interface.active').waitFor(); await settle();
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), false);
    assert.equal(await page.locator('#tab-interface').getAttribute('aria-controls'), 'panel-interface');
    assert.equal(await page.locator('[data-workbench-close="interface"]').isVisible(), true);
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 2);
    await page.locator('#tab-interface').hover();
    await page.locator('[data-workbench-close="interface"]').click(); await settle();
    assert.equal(await page.locator('#subagentPanel').isVisible(), true);
    await empty();
    await page.locator('#workbenchCollapse').click(); await settle();
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    await page.locator('#workbenchReopen').click(); await settle();
    assert.equal(await page.locator('#subagentPanel').isVisible(), true);
    await page.keyboard.press('Escape'); await settle();
    assert.equal(await page.locator('#workbenchShell').isVisible(), true);
    assert.equal(await page.locator('#subagentPanel').isVisible(), false);
    assert.deepEqual(errors, []);
    console.log('PASS: plain prose identities, caption menu, agent-only empty workbench/keyboard/persistence, adaptive height, real results and disclosure.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
