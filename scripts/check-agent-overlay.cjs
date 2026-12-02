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
      const messages = Array.from({ length: 60 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'request', text: `消息 ${i}：保留原始智能体对话及滚动位置。`, sequence: i }));
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15, sessions: [
        { id: 'overlay-empty', title: '空会话', messages: [], layers: [], files: [] },
        { id: 'overlay-history', title: '长对话', messages: [], layers: [], files: [],
          subagents: [{ id: 'data', state: 'done', messages }],
          subagentWorkbench: { opened: ['data'], mode: 'overview' } },
        { id: 'overlay-legacy', title: '旧展开状态', messages: [], layers: [], files: [],
          subagentWorkbench: { opened: [], expanded: true, demonstrationWidth: 440 } }
      ] }));
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      saved.sessions.forEach(session => { session.workbench = { tabs: [], open: true, emptyOpen: true, autoOpenBlocked: false }; });
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved));
    });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const panel = page.locator('#subagentPanel');
    const toggle = page.locator('#composerAgentViewToggle');
    const wait = async () => {
      await page.waitForSelector('#composerAgentPanel', { state: 'attached' });
      await page.waitForFunction(() => !document.querySelector('[data-disclosure-transition]'));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    };
    const geometry = () => page.evaluate(() => {
      const rect = n => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
      const shell = document.querySelector('#workbenchShell');
      const overlay = document.querySelector('#subagentPanel');
      const layout = document.querySelector('.conversation-layout');
      return { shell: rect(shell), overlay: rect(overlay), layout: rect(layout), flow: rect(document.querySelector('.conversation-main')),
        shellInert: shell.inert, expanded: !overlay.hidden,
        old: document.querySelectorAll('.subagent-overview-dock, #subagentSplit, #subagentViewToggle').length,
        graphs: document.querySelectorAll('.conversation-layout .agent-route').length,
        fits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight };
    });
    const check = async () => {
      await wait();
      const g = await geometry();
      assert.equal(g.old, 0);
      assert.equal(g.graphs, 2);
      assert.ok(Math.abs(g.shell[1] - g.layout[1] - 4) < 1);
      assert.ok(Math.abs(g.shell[3] - g.layout[3] + 8) < 1);
      assert.ok(g.fits, JSON.stringify(g));
      assert.equal(g.shellInert, g.expanded);
      if (g.expanded) g.overlay.forEach((value, i) => assert.ok(Math.abs(value - g.shell[i]) < 1, 'Overlay covers workbench bounds'));
      if (g.expanded) {
        await page.waitForFunction(() => {
          const host = document.querySelector('#overlayAgentPanel');
          const root = host.querySelector('.agent-route-primary').getBoundingClientRect();
          const wires = [...host.querySelectorAll('.agent-route-wire')];
          return wires.length === 3 && wires.every(wire => {
            const child = host.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`).getBoundingClientRect();
            const m = wire.getScreenCTM();
            const a = wire.getPointAtLength(0).matrixTransform(m), b = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(m);
            return Math.max(Math.abs(a.x - root.right), Math.abs(a.y - root.top - root.height / 2), Math.abs(b.x - child.left), Math.abs(b.y - child.top - child.height / 2)) < 1.1;
          });
        });
        const demo = await page.evaluate(() => {
          const source = document.querySelector('#composerAgentPanel');
          const target = document.querySelector('#overlayAgentPanel');
          const box = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom }; };
          const nodes = host => [...host.querySelectorAll('.agent-route-node')].map(node => {
            const css = getComputedStyle(node), r = box(node);
            return { width: parseFloat(css.width), height: parseFloat(css.height), font: css.font, state: node.dataset.state };
          });
          const route = target.querySelector('.agent-route');
          const root = box(target.querySelector('.agent-route-primary'));
          const wireErrors = [...target.querySelectorAll('.agent-route-wire')].map(wire => {
            const child = box(target.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`));
            const matrix = wire.getScreenCTM();
            const start = wire.getPointAtLength(0).matrixTransform(matrix), end = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(matrix);
            return Math.max(Math.abs(start.x - root.x - root.width), Math.abs(start.y - root.y - root.height / 2), Math.abs(end.x - child.x), Math.abs(end.y - child.y - child.height / 2));
          });
          return { source: box(source), target: box(target), parent: box(target.parentElement), sourceNodes: nodes(source), targetNodes: nodes(target), wireErrors,
            scrollStart: box(document.querySelector('#subagentContent')).y, graphBottom: box(target).bottom,
            rings: route.querySelectorAll('.agent-route-spinner').length };
        });
        assert.equal(await page.locator('#composerAgentPanel').isVisible(), false, 'Only the expanded graph is visible');
        assert.ok(demo.target.height >= 118 && demo.target.height <= 226, 'Graph height adapts within its compact and generous limits');
        assert.deepEqual(demo.targetNodes, demo.sourceNodes, 'Node geometry, type and live state match');
        assert.ok(Math.abs(demo.target.width - demo.parent.width + 10) < 1, 'Demonstration fits inside the border and 4px inset');
        assert.equal(demo.target.x - demo.parent.x, 5, 'Left inset is 4px plus the outer border');
        assert.equal(demo.target.y - demo.parent.y, 5, 'Top inset is 4px plus the outer border');
        assert.equal(demo.scrollStart - demo.graphBottom, 4, 'Sections retain a 4px internal gap');
        assert.equal(await page.locator('.subagent-overlay-header').count(), 0);
        assert.deepEqual(await page.evaluate(() => {
          const outer = getComputedStyle(document.querySelector('#subagentPanel'));
          const body = getComputedStyle(document.querySelector('#subagentContent'));
          return [outer.borderTopWidth, outer.borderBottomWidth, body.borderTopWidth, body.borderBottomWidth, body.boxShadow];
        }), ['1px', '1px', '0px', '0px', 'none'], 'One enclosing surface extends behind both sections');
        assert.ok(demo.wireErrors.every(error => error < 1.1), 'Overlay wires follow resized nodes');
        assert.equal(demo.rings, 4, 'Reuse spinner status presentation');
      }
      return g;
    };
    await page.goto(url + '#conversation/overlay-empty', { waitUntil: 'domcontentloaded' });
    await check();
    assert.equal(await panel.isVisible(), false);
    assert.deepEqual(await page.locator('#composerAgentPanel .agent-route-node').evaluateAll(nodes => nodes.map(n => n.dataset.state)), ['idle', 'idle', 'idle', 'idle']);
    await toggle.press('Enter');
    await check();
    assert.equal(await panel.locator('.subagent-panel-empty').isVisible(), true);
    assert.equal(await panel.locator('.subagent-message').count(), 0);
    await page.locator('#subagentClose').press('Escape');
    await check();
    assert.equal(await toggle.evaluate(n => n === document.activeElement), true);
    await page.goto(url + '#conversation/overlay-history', { waitUntil: 'domcontentloaded' });
    await check();
    await page.evaluate(() => PVKResearch.update({ interfaces: [{ id: 'overlay-structure', lower: 'NiOx', upper: 'PVK' }], composition: [{ id: 'overlay-composition', constituents: ['Cs', 'FA'] }] }));
    await page.locator('#tab-composition').click();
    const selectedTab = await page.evaluate(() => PVKWorkbenchContext.get().tab);
    const before = await geometry();
    const flowScroll = await page.locator('.conversation-main > .chat-flow').evaluate(n => n.scrollTop);
    await page.evaluate(() => { window.__savedShell = document.querySelector('#workbenchShell'); window.__savedStream = document.querySelector('.subagent-stream'); window.__savedResult = document.querySelector('#panel-composition').firstElementChild; });
    await toggle.press('Enter');
    await check();
    assert.equal(await panel.locator('.subagent-message').count(), 60);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'subagentClose');
    assert.deepEqual((await geometry()).flow, before.flow, 'Opening does not resize the main conversation');
    assert.equal(await page.locator('.conversation-main > .chat-flow').evaluate(n => n.scrollTop), flowScroll, 'Opening does not scroll the main conversation');
    const scroll = page.locator('#subagent-conversation-all');
    await scroll.evaluate(n => { n.scrollTop = 120; });
    await page.waitForFunction(() => Math.abs(document.querySelector('#subagent-conversation-all').scrollTop - 120) < 1);
    await page.locator('#subagentClose').press('Enter');
    await check();
    assert.deepEqual((await geometry()).shell, before.shell);
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().tab), selectedTab, 'Closing preserves the selected result');
    assert.equal(await page.evaluate(() => window.__savedResult === document.querySelector('#panel-composition').firstElementChild), true, 'Closing preserves rendered workbench content');
    await toggle.press('Enter');
    await check();
    assert.equal(await page.evaluate(() => window.__savedShell === document.querySelector('#workbenchShell') && window.__savedStream === document.querySelector('.subagent-stream')), true);
    assert.ok(Math.abs(await scroll.evaluate(n => n.scrollTop) - 120) < 1, 'Reopening preserves transcript scroll');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await check();
    assert.equal(await panel.isVisible(), true, 'Reload restores expanded overlay');
    for (const [width, height] of [[1920, 400], [1920, 720], [1920, 1253], [2560, 900]]) {
      await page.setViewportSize({ width, height });
      await check();
      await page.locator('.wp-split').press('End');
      await check();
      await page.locator('.wp-split').press('Enter');
      await check();
    }
    await page.goto(url + '#conversation/overlay-legacy', { waitUntil: 'domcontentloaded' });
    await check();
    assert.equal(await panel.isVisible(), true, 'Legacy expansion maps to the overlay, not an extra column');
    await page.goto(url + '#conversation/overlay-empty', { waitUntil: 'domcontentloaded' });
    await check();
    assert.equal(await panel.isVisible(), false, 'Sessions retain independent disclosure');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const stable = await geometry();
    await toggle.click();
    await page.waitForFunction(() => Boolean(document.querySelector('[data-disclosure-transition]')));
    const moving = await geometry();
    assert.deepEqual(moving.shell, stable.shell, 'Workbench stays stationary during the fade');
    assert.deepEqual(moving.flow, stable.flow);
    assert.equal(moving.overlay[0], stable.shell[0], 'Transcript remains in place while the graph fades');
    await page.evaluate(() => document.querySelector('#composerAgentViewToggle').click());
    await page.evaluate(() => document.querySelector('#composerAgentViewToggle').click());
    await check();
    assert.equal(await panel.isVisible(), true, 'Rapid reversal reaches the last requested state');
    await page.locator('#subagentClose').click();
    await check();
    assert.equal(await panel.isVisible(), false);
    await toggle.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await check();
    assert.equal(await panel.evaluate(n => n.getAnimations().length), 0);
    await page.goto(url + '#home', { waitUntil: 'domcontentloaded' });
    assert.equal(await panel.isVisible(), false);
    assert.equal(await page.locator('#composerAgentPanel').isVisible(), false);
    assert.deepEqual(errors, []);
    console.log('PASS: shared compact graphs, full-height workbench, exact overlay bounds, empty/history/legacy sessions, scroll and DOM preservation, resize, reload, reversible stationary fade and reduced motion.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
