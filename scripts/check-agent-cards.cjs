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
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    const panel = page.locator('#subagentPanel');
    const dock = page.locator('.subagent-overview-dock');
    const waitForAgentWidth = () => page.waitForFunction(() => {
      const panel = document.querySelector('#subagentPanel');
      return Math.abs(panel.getBoundingClientRect().width - Number(document.querySelector('#subagentSplit').getAttribute('aria-valuenow'))) < 1;
    });
    const dragSeparator = async (handle, pane) => {
      await page.mouse.move(100, 10);
      await page.evaluate(() => document.activeElement?.blur());
      assert.equal(await handle.evaluate(node => getComputedStyle(node, '::after').opacity), '0', 'Idle resize guides are hidden');
      const before = await pane.evaluate(node => node.getBoundingClientRect().width);
      const box = await handle.boundingBox();
      assert.equal(await handle.evaluate(node => {
        const css = getComputedStyle(node);
        return css.backgroundColor === 'rgba(0, 0, 0, 0)' && parseFloat(css.opacity) > 0
          && (!parseFloat(css.borderRightWidth) || css.borderRightColor === 'rgba(0, 0, 0, 0)')
          && css.cursor === 'col-resize' && getComputedStyle(node, '::before').content !== 'none';
      }), true, 'Invisible separators retain their resize cursor and enlarged pointer target');
      await page.mouse.move(box.x + box.width / 2, box.y + 150);
      await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector), '::after').opacity === '1', await handle.getAttribute('id') === 'subagentSplit' ? '#subagentSplit' : '.wp-split');
      assert.equal(await handle.evaluate(node => getComputedStyle(node, '::after').opacity), '1', 'Hover exposes the centered resize guide');
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 - 24, box.y + 150, { steps: 5 });
      assert.equal(await handle.evaluate(node => node.classList.contains('is-dragging') && getComputedStyle(node, '::after').opacity === '1'), true, 'The guide stays visible when dragging away from its track');
      await page.mouse.up();
      assert.equal(await handle.evaluate(node => node.classList.contains('is-dragging')), false);
      assert.ok(Math.abs(await pane.evaluate(node => node.getBoundingClientRect().width) - before - 24) < 1, 'Dragging the invisible separator still changes the pane width');
      await handle.press('Enter');
      assert.equal(await handle.evaluate(node => getComputedStyle(node, '::after').opacity), '1', 'Keyboard focus exposes the same guide');
    };
    assert.equal(await dock.isVisible(), true, 'Agent activity opens the overview directly');
    assert.equal(await page.locator('#subagentToggle, .agent-avatar-stack').count(), 0, 'The collapsed button/avatar state is removed');
    assert.equal(await panel.locator('.subagent-toolbar button').count(), 1, 'One button switches between overview and full expansion');
    const resultWidth = await page.locator('#workbenchShell').evaluate(node => node.getBoundingClientRect().width);
    const waitForWires = () => page.waitForFunction(() => {
      const route = document.querySelector('#subagentPanel .agent-route');
      const primary = route.querySelector('.agent-route-primary');
      const wires = [...route.querySelectorAll('.agent-route-wire')];
      return wires.length === 3 && wires.every(wire => {
        const child = route.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`);
        const start = wire.getPointAtLength(0), end = wire.getPointAtLength(wire.getTotalLength());
        return Math.abs(start.x - primary.offsetLeft - primary.offsetWidth / 2) < 1
          && Math.abs(start.y - primary.offsetTop - primary.offsetHeight) < 1
          && Math.abs(end.x - child.offsetLeft - child.offsetWidth / 2) < 1
          && Math.abs(end.y - child.offsetTop) < 1;
      });
    });
    const checkCapsules = async (height = 40) => {
      await waitForWires();
      assert.equal(await panel.evaluate((panel, height) => {
        const children = [...panel.querySelectorAll('.agent-route-child')];
        const first = children[0].getBoundingClientRect();
        const branches = panel.querySelector('.agent-route-branches').getBoundingClientRect();
        const nodes = [...panel.querySelectorAll('.agent-route-node')];
        const reference = nodes[0].getBoundingClientRect();
        const referenceCSS = getComputedStyle(nodes[0]);
        return nodes.every(node => {
          const box = node.getBoundingClientRect();
          const icon = node.querySelector('.agent-pill-symbol').getBoundingClientRect();
          const name = node.querySelector('.agent-pill-name');
          const label = name.getBoundingClientRect();
          const status = node.querySelector('.agent-pill-status').getBoundingClientRect();
          const centers = [icon, label, status].map(rect => rect.top + rect.height / 2);
          const css = getComputedStyle(node);
          return box.height === height && box.width === reference.width && box.width < 160 && icon.width === 20
            && css.padding === referenceCSS.padding && css.font === referenceCSS.font && css.gap === referenceCSS.gap
            && css.borderRadius === referenceCSS.borderRadius && status.width === 12 && status.height === 12
            && icon.right <= label.left && label.right <= status.left
            && Math.max(...centers) - Math.min(...centers) < 1
            && name.scrollWidth <= name.clientWidth
            && getComputedStyle(node).flexDirection === 'row'
            && getComputedStyle(node.querySelector('.agent-pill-status')).position === 'static'
            && parseFloat(getComputedStyle(node).borderRadius) >= box.height / 2;
        }) && first.left >= branches.left
          && children.at(-1).getBoundingClientRect().right <= branches.right + 1
          && children.every(node => Math.abs(node.getBoundingClientRect().top - first.top) < 1)
          && panel.querySelectorAll('.agent-route-canvas button, .agent-route-canvas [tabindex]').length === 0;
      }, height), true, 'All four capsules share bounded width, height, typography, padding, gaps and icon/status geometry');
    };
    const graphGeometry = () => panel.evaluate(panel => {
      const graph = panel.querySelector('.agent-route').getBoundingClientRect();
      const canvas = panel.querySelector('.agent-route-canvas').getBoundingClientRect();
      return { width: graph.width, height: graph.height, canvasWidth: canvas.width, canvasHeight: canvas.height,
        nodes: [...panel.querySelectorAll('.agent-route-node')].map(node => {
          const rect = node.getBoundingClientRect();
          return { x: rect.x - canvas.x, y: rect.y - canvas.y, width: rect.width, height: rect.height };
        }) };
    });
    const checkStack = async () => {
      await page.waitForFunction(() => Math.abs(document.querySelector('#subagentPanel').getBoundingClientRect().height - 144) < 1);
      await checkCapsules();
      assert.equal(await dock.locator(':scope > #subagentPanel').count(), 1);
      assert.equal(await page.locator('.conversation-info-rail').count(), 0, 'Overview stays above results at every supported width');
      assert.equal(await panel.evaluate(panel => {
        const card = panel.getBoundingClientRect();
        const shell = document.querySelector('#workbenchShell');
        const result = shell.getBoundingClientRect();
        const column = panel.closest('.workbench-column').getBoundingClientRect();
        const center = document.querySelector('.conversation-center').getBoundingClientRect();
        const inset = parseFloat(getComputedStyle(panel).getPropertyValue('--space-1'));
        const gap = parseFloat(getComputedStyle(panel).getPropertyValue('--space-1'));
        const reading = document.querySelector('.view-conversation .chat-flow .chat-col').getBoundingClientRect();
        const input = document.querySelector('.view-conversation .composer .chat-col').getBoundingClientRect();
        const framed = node => {
          const css = getComputedStyle(node);
          return parseFloat(css.borderRadius) > 0 && css.borderTopWidth === '1px'
            && css.overflow === 'hidden' && css.boxShadow !== 'none';
        };
        const checks = { width: card.width === result.width && card.left === result.left,
          top: Math.abs(card.top - column.top - inset) < 1, gap: Math.abs(result.top - card.bottom - gap) < 1,
          bottom: Math.abs(innerHeight - result.bottom - inset) < 1,
          height: card.height >= 130 && card.height <= 144 && (innerHeight < 548 || result.height >= 380),
          left: Math.abs(card.left - center.right - gap) < 1, right: Math.abs(innerWidth - card.right - inset) < 1,
          framing: result.height > 0 && framed(panel) && framed(shell), reading: reading.left === input.left && reading.right === input.right,
          header: shell.contains(document.querySelector('.workbench-header')) };
        if (Object.values(checks).some(value => !value)) throw new Error(JSON.stringify({ checks, card: card.toJSON(), result: result.toJSON(), viewport: [innerWidth, innerHeight] }));
        return true;
      }), true, 'The complete graph has bounded height and results fill the remainder, with uniform 4px spacing');
    };
    for (const [width, height] of [[1920, 720], [2560, 900], [3440, 1100], [1920, 560]]) {
      await page.setViewportSize({ width, height });
      await checkStack();
      assert.equal(await panel.evaluate(node => {
        const box = node.getBoundingClientRect();
        const controls = node.querySelector('.subagent-toolbar').getBoundingClientRect();
        const route = node.querySelector('.agent-route').getBoundingClientRect();
        return controls.top >= box.top && controls.bottom <= route.bottom
          && controls.right <= box.right && route.height < innerHeight * 0.6;
      }), true, 'The overview card keeps its controls within the graph');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (width === 1920 && height === 720) await page.screenshot({ path: path.resolve(__dirname, '../previews/workbench-stacked-cards-1920.png'), animations: 'disabled' });
      const overviewGraph = await graphGeometry();
      await page.locator('#subagentViewToggle').press('Enter');
      assert.deepEqual(await graphGeometry(), overviewGraph, 'Expansion preserves the exact graph viewport, canvas and four capsule positions');
      await page.locator('#subagentViewToggle').press('Escape');
      assert.deepEqual(await graphGeometry(), overviewGraph, 'Returning preserves that same presentation');
    }
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await panel.getAttribute('data-mode'), 'overview');
    await checkStack();
    assert.equal(await page.locator('#workbenchShell').evaluate(node => node.getBoundingClientRect().width), resultWidth, 'Card framing preserves the result width through reload');
    await dragSeparator(page.locator('.wp-split'), page.locator('#workbenchShell'));
    const selected = await page.locator('.workbench-tab.active').getAttribute('id');
    await page.evaluate(() => { window.savedAgentNode = document.querySelector('.agent-route-primary'); window.savedAgentStream = document.querySelector('.subagent-stream'); });
    await page.locator('#subagentViewToggle').click();
    await waitForWires();
    assert.equal(await panel.getAttribute('data-mode'), 'expanded');
    assert.equal(await panel.evaluate(node => {
      const agent = node.getBoundingClientRect();
      const center = document.querySelector('.conversation-center').getBoundingClientRect();
      const result = document.querySelector('#workbenchShell').getBoundingClientRect();
      return Math.abs(agent.left - center.right - 4) < 1 && Math.abs(result.left - agent.right - 4) < 1
        && Math.abs(agent.top - result.top) < 1 && Math.abs(agent.bottom - result.bottom) < 1;
    }), true, 'Expanded columns keep the same spacing and aligned card insets');
    assert.equal(await panel.locator('.agent-route-primary').evaluate(node => node.getBoundingClientRect().height), 40, 'The default narrow independent column remains compact');
    await dragSeparator(page.locator('#subagentSplit'), panel);
    await page.locator('#subagentSplit').press('End');
    await waitForAgentWidth();
    await checkCapsules(40);
    const resizedGraph = await graphGeometry();
    await page.locator('#subagentViewToggle').press('Escape');
    await checkStack();
    assert.equal(await page.locator('#workbenchShell').evaluate(node => node.getBoundingClientRect().width), resultWidth, 'Returning from a resized agent column preserves the independent result width');
    await page.locator('#subagentViewToggle').press('Enter');
    await waitForAgentWidth();
    assert.deepEqual(await graphGeometry(), resizedGraph, 'Its resized dimensions also survive reopening');
    await page.locator('#subagentViewToggle').press('Escape');
    await page.setViewportSize({ width: 2560, height: 900 });
    await checkStack();
    await page.locator('.wp-split').press('ArrowLeft');
    await checkStack();
    await page.locator('#subagentViewToggle').press('Enter');
    await waitForAgentWidth();
    assert.deepEqual(await graphGeometry(), resizedGraph, 'Result resizing in overview retains the independent expanded width');
    await page.locator('#subagentViewToggle').press('Escape');
    await page.locator('.wp-split').press('Enter');
    await page.setViewportSize({ width: 1920, height: 900 });
    await checkStack();
    await page.locator('#subagentViewToggle').press('Enter');
    await waitForAgentWidth();
    assert.equal(await dock.isVisible(), false, 'Full expansion retains the independent agent column');
    assert.equal(await page.locator('.subagent-detail').isVisible(), true);
    await panel.screenshot({ path: path.resolve(__dirname, '../previews/agents-cards-expanded-1920.png'), animations: 'disabled' });
    await page.locator('#subagentSplit').press('Enter');
    await waitForWires();
    assert.equal(await panel.locator('.agent-route-primary').evaluate(node => node.getBoundingClientRect().height), 40);
    await page.locator('#subagentViewToggle').click();
    await checkStack();
    assert.equal(await page.locator('.workbench-tab.active').getAttribute('id'), selected);
    assert.equal(await page.evaluate(() => savedAgentNode === document.querySelector('.agent-route-primary') && savedAgentStream === document.querySelector('.subagent-stream')), true, 'Mode and width changes preserve the live graph and transcript DOM');
    assert.equal(await page.locator('.subagent-message-meta .agent-pill--small').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).flexDirection === 'row' && !node.querySelector('.agent-pill-status'))), true, 'Message identity capsules remain unchanged');
    await page.locator('#subagentViewToggle').press('Enter');
    await page.locator('#subagentViewToggle').press('Escape');
    assert.equal(await panel.getAttribute('data-mode'), 'overview', 'Escape returns full expansion to the overview');
    assert.equal(await panel.isVisible(), true);
    assert.equal(await page.locator('#subagentViewToggle').evaluate(node => node === document.activeElement), true, 'Focus remains on the view switch');
    await page.locator('#subagentViewToggle').press('Escape');
    assert.equal(await panel.isVisible(), true, 'Escape never hides the overview');
    await checkStack();
    await page.locator('.wp-split').press('End');
    await checkStack();
    await page.locator('.wp-split').press('Enter');
    await checkStack();
    assert.equal(await page.locator('#workbenchCollapse, #workbenchOpen').count(), 0, 'Results have no collapse/reopen controls');
    const resultTabs = await page.locator('.workbench-tab:not([hidden])').evaluateAll(nodes => nodes.map(node => node.dataset.workbenchTab));
    await page.evaluate(() => document.querySelectorAll('.workbench-tab-item:not([hidden]) .workbench-tab-close').forEach(button => button.click()));
    assert.equal(await page.locator('#workbenchShell').isVisible(), true);
    assert.equal(await page.locator('#workbenchEmpty').isVisible(), true);
    assert.equal(await dock.isVisible(), true, 'The agent card remains above the empty result card');
    await checkStack();
    await page.evaluate(tabs => tabs.forEach(tab => PVKWorkbenchContext.setTab(tab)), resultTabs);
    await checkStack();
    await page.evaluate(() => {
      window.twoModeSession = { id: 'legacy-collapsed-agents', workbench: { open: true }, subagentWorkbench: { mode: 'collapsed', expanded: true, opened: [] }, subagents: [{ id: 'data', state: 'running', messages: [{ role: 'request', text: '检查旧状态迁移' }] }] };
      PVKSubagents.setConversation(twoModeSession);
    });
    assert.equal(await panel.getAttribute('data-mode'), 'overview', 'Legacy collapsed mode becomes overview despite stale expanded=true');
    assert.equal(await page.evaluate(() => twoModeSession.subagentWorkbench.mode === 'overview' && !twoModeSession.subagentWorkbench.expanded), true);
    await page.locator('#subagentViewToggle').click();
    await page.evaluate(() => { twoModeSession.subagents[0].state = 'done'; PVKSubagents.setConversation(twoModeSession); });
    assert.equal(await panel.getAttribute('data-mode'), 'expanded', 'Progress preserves the chosen expanded mode');
    await page.evaluate(() => PVKSubagents.close());
    assert.equal(await panel.getAttribute('data-mode'), 'overview', 'Legacy close actions return to overview');
    await page.evaluate(() => {
      twoModeSession.id = 'legacy-expanded-agents';
      delete twoModeSession.subagentWorkbench.mode;
      twoModeSession.subagentWorkbench.expanded = true;
      PVKSubagents.setConversation(twoModeSession);
    });
    assert.equal(await panel.getAttribute('data-mode'), 'expanded', 'Legacy expanded=true remains expanded when no explicit mode exists');
    await page.evaluate(() => {
      window.pendingAgentSession = { id: 'pending-agents', workbench: { open: true }, subagentWorkbench: { opened: [] }, subagents: [{ id: 'data', state: 'queued', messages: [] }] };
      PVKSubagents.setConversation(pendingAgentSession);
    });
    assert.equal(await panel.isVisible(), true, 'The demonstration stays visible before queued calls execute');
    assert.equal(await page.evaluate(() => PVKSubagents.hasActivity(pendingAgentSession)), false, 'Queued calls alone still do not count as actual activity');
    await checkStack();
    assert.equal(await page.locator('#subagentToggle').count(), 0);
    await page.evaluate(() => { pendingAgentSession.subagents[0].state = 'running'; PVKSubagents.setConversation(pendingAgentSession); });
    assert.equal(await panel.isVisible(), true);
    assert.equal(await panel.getAttribute('data-mode'), 'overview', 'First execution shows the overview directly');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await checkStack();
    await page.locator('#subagentViewToggle').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await panel.getAttribute('data-mode'), 'expanded', 'Full expansion persists after reload');
    await page.locator('#subagentViewToggle').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    console.log('PASS: two agent modes, legacy migration, progressive visibility, Escape/focus, persistence, bounded-height paired cards at 1920–3440px, invisible resizing and preserved graph/messages.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
