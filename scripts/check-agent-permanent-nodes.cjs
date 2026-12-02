const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    const route = page.locator('#subagentPanel .agent-route');
    const assertNodes = async () => {
      assert.deepEqual(await route.locator('[data-route-agent]').evaluateAll(nodes => nodes.map(node => node.dataset.routeAgent)), ['central', 'data', 'composition', 'interface']);
      assert.equal(await route.locator('[data-route-agent]').evaluateAll(nodes => nodes.every(node => {
        const css = getComputedStyle(node);
        return !node.hidden && css.display !== 'none' && css.visibility === 'visible' && css.opacity === '1'
          && node.getBoundingClientRect().width > 0 && !gsap.getTweensOf(node).length;
      })), true, 'Every node stays visible without entrance/exit tweens');
      assert.equal(await route.locator('[data-route-agent]').evaluateAll(nodes => nodes.every(node => {
        const status = node.querySelector('.agent-pill-status');
        const state = node.dataset.state;
        const hasStatus = state === 'running' || state === 'done';
        const visible = element => getComputedStyle(element).visibility === 'visible' && getComputedStyle(element).display !== 'none';
        return visible(status) === hasStatus
          && [...status.querySelectorAll('.agent-route-dot')].every(dot => visible(dot) === (state === 'running'))
          && visible(status.querySelector('.agent-route-check')) === (state === 'done')
          && status.getBoundingClientRect().width > 0;
      })), true, 'Unused status icons are hidden, running dots and completion checks retain a stable slot');
      assert.equal(await page.evaluate(() => window.fixedAgentNodes.every(node => node.isConnected && document.querySelector(`#subagentPanel [data-route-agent="${node.dataset.routeAgent}"]`) === node)), true, 'Node DOM survives progress and conversation changes');
      await page.waitForFunction(() => document.querySelectorAll('#subagentPanel .agent-route-wire').length === 3);
      assert.equal(await route.locator('.agent-route-wire').evaluateAll(wires => wires.every(wire => {
        const d = wire.getAttribute('d');
        const child = document.querySelector(`#subagentPanel [data-route-agent="${wire.dataset.routeWire}"]`);
        const primary = document.querySelector('#subagentPanel .agent-route-primary');
        const start = wire.getPointAtLength(0), end = wire.getPointAtLength(wire.getTotalLength());
        const packet = wire.nextElementSibling;
        return d.includes(' C ') && !/[HVQ]/.test(d) && getComputedStyle(wire).strokeDasharray !== 'none'
          && packet.getAttribute('d') === d
          && Math.abs(start.x - primary.offsetLeft - primary.offsetWidth / 2) < 1
          && Math.abs(start.y - primary.offsetTop - primary.offsetHeight) < 1
          && Math.abs(end.x - child.offsetLeft - child.offsetWidth / 2) < 1
          && Math.abs(end.y - child.offsetTop) < 1;
      })), true, 'Dashed cubic curves and transmission paths share anchored endpoints in every state');
    };
    await page.evaluate(() => { window.fixedAgentNodes = [...document.querySelectorAll('#subagentPanel [data-route-agent]')]; });
    const update = (agents, id = 'permanent-test', mode = 'overview') => page.evaluate(({ agents, id, mode }) => {
      PVKSubagents.setConversation({ id, workbench: { open: true }, subagentWorkbench: { mode, opened: [] }, subagents: agents });
    }, { agents, id, mode });
    await update([]); await assertNodes();
    assert.equal(await route.locator('.agent-route-child[data-state="idle"]').count(), 3);
    const idleWidths = await route.locator('[data-route-agent]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
    await update([{ id: 'data', state: 'queued', messages: [] }]); await assertNodes();
    await update([{ id: 'data', state: 'running', messages: [] }]); await assertNodes();
    await page.waitForFunction(() => gsap.getTweensOf(document.querySelector('#subagentPanel .agent-route-packet[data-route-wire="data"]')).length > 0);
    await page.waitForFunction(() => gsap.getTweensOf(document.querySelector('#subagentPanel [data-route-agent="data"] .agent-route-dot')).length > 0);
    assert.equal(await route.locator('[data-route-agent="central"]').getAttribute('data-state'), 'running');
    assert.equal(await route.locator('.agent-route-child[data-state="idle"]').count(), 2);
    await update([{ id: 'data', state: 'done', messages: [] }]); await assertNodes();
    assert.equal(await route.locator('[data-route-agent="central"]').getAttribute('data-state'), 'queued', 'The existing coordinator state still reflects remaining idle calls');
    assert.equal(await route.locator('[data-route-agent="data"] .agent-route-check').isVisible(), true);
    assert.deepEqual(await route.locator('[data-route-agent]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width)), idleWidths, 'Status changes never resize capsules');
    await page.waitForFunction(() => !gsap.getTweensOf(document.querySelector('#subagentPanel [data-route-agent="data"] .agent-route-dot')).length);
    await update([{ id: 'composition', state: 'running', messages: [] }], 'second-session', 'expanded'); await assertNodes();
    assert.equal(await route.locator('[data-route-agent="data"]').getAttribute('data-state'), 'idle');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => [...document.querySelectorAll('#subagentPanel .agent-route-dot, #subagentPanel .agent-route-packet')].every(node => !gsap.getTweensOf(node).length));
    await assertNodes();
    await page.evaluate(() => PVKSubagents.setConversation({ id: 'knowledge-only', caseStudy: { id: 'knowledge', cursor: 0 }, subagentWorkbench: { mode: 'overview', opened: [] } }));
    await assertNodes();
    assert.equal(await route.locator('.agent-route-child[data-state="idle"]').count(), 3);
    assert.equal(await page.locator('#subagentPanel .subagent-message').count(), 0, 'Permanent nodes never fabricate messages');
    assert.deepEqual(errors, []);
    console.log('PASS: four permanent nodes and stable DOM through empty/partial/knowledge sessions, progress and disclosure; genuine running/completion motion and reduced-motion cleanup.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
