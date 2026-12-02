const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.join(root, 'index.html')).href;
    const settle = async () => {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.waitForFunction(() => !document.querySelector('.subagent-transfer'));
      await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight);
      await page.waitForFunction(() => ['composerAgentPanel'].every(id => {
        const host = document.getElementById(id); if (host.hidden) return true; const root = host.querySelector('.agent-route-primary').getBoundingClientRect();
        const wires = [...host.querySelectorAll('.agent-route-wire')];
        return wires.length === 3 && wires.every(wire => {
          const child = host.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`).getBoundingClientRect();
          const matrix = wire.getScreenCTM();
          if (!matrix) return false;
          const start = wire.getPointAtLength(0).matrixTransform(matrix), end = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(matrix);
          if (id === 'composerAgentPanel') return Math.abs(start.x - root.right) < 1.1 && Math.abs(start.y - root.top - root.height / 2) < 1.1
            && Math.abs(end.x - child.left) < 1.1 && Math.abs(end.y - child.top - child.height / 2) < 1.1;
          return Math.abs(start.x - root.left - root.width / 2) < 1.1 && Math.abs(start.y - root.bottom) < 1.1
            && Math.abs(end.x - child.left - child.width / 2) < 1.1 && Math.abs(end.y - child.top) < 1.1;
        });
      }));
    };
    const check = async () => {
      await settle();
      const result = await page.evaluate(() => {
        const rect = node => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
        const panel = document.getElementById('composerAgentPanel'), box = panel.nextElementSibling;
        const overlay = document.getElementById('subagentPanel'), shell = document.getElementById('workbenchShell');
        const surface = node => {
          const css = getComputedStyle(node);
          return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
            'borderTop', 'borderBottom', 'borderLeft', 'borderRight', 'backgroundColor', 'boxShadow'].map(key => css[key]);
        };
        const nodes = host => [...host.querySelectorAll('.agent-route-node')].map(node => {
          const css = getComputedStyle(node), r = rect(node), icon = rect(node.querySelector('.ui-icon'));
          const label = rect(node.querySelector('.agent-pill-name'));
          const status = rect(node.querySelector('.agent-pill-status'));
          const statusIcon = node.querySelector(node.dataset.state === 'running' ? '.agent-route-spinner' : '.agent-route-check');
          const statusRect = statusIcon ? rect(statusIcon) : null;
          return { id: node.dataset.routeAgent, state: node.dataset.state, width: r.width, height: r.height, font: css.font, icon: icon.width,
            lineHeight: parseFloat(css.lineHeight), iconHeight: icon.height,
            iconCenterX: icon.left + icon.width / 2 - r.left, statusCenterX: r.right - status.left - status.width / 2,
            iconCenterY: icon.top + icon.height / 2 - r.top, labelCenterY: label.top + label.height / 2 - r.top,
            labelInsetY: label.top - r.top, iconTextGap: label.left - icon.right,
            fontSize: parseFloat(css.fontSize), statusIcon: statusRect && { width: parseFloat(getComputedStyle(statusIcon).width), height: parseFloat(getComputedStyle(statusIcon).height),
              centerY: statusRect.top + statusRect.height / 2 - r.top },
            textAlign: getComputedStyle(node.querySelector('.agent-pill-name')).textAlign };
        });
        const flow = document.querySelector('.conversation-main > .chat-flow');
        const composer = panel.closest('.composer');
        const graphElement = panel.querySelector('.agent-route');
        const graph = rect(graphElement);
        const primary = rect(panel.querySelector('.agent-route-primary'));
        const children = [...panel.querySelectorAll('.agent-route-child')].map(rect);
        return { panel: rect(panel), box: rect(box), copy: nodes(panel),
          graph, primary, children, graphScrollWidth: graphElement.scrollWidth, graphScrollLeft: graphElement.scrollLeft,
          graphPadding: [getComputedStyle(graphElement).paddingLeft, getComputedStyle(graphElement).paddingRight].map(parseFloat),
          inputPadding: [getComputedStyle(box).paddingLeft, getComputedStyle(box).paddingRight].map(parseFloat),
          toggle: rect(panel.querySelector('.subagent-view-toggle')), inputButton: rect(box.querySelector('.cmd-send')),
          surface: surface(panel), originalSurface: surface(shell),
          shell: rect(shell), layout: rect(document.querySelector('.conversation-layout')), overlay: rect(overlay), overlayHidden: overlay.hidden, overlayInert: overlay.inert, shellInert: shell.inert,
          oldUI: document.querySelectorAll('.subagent-overview-dock, #subagentSplit, #subagentViewToggle').length,
          inputCorners: [getComputedStyle(box).borderTopLeftRadius, getComputedStyle(box).borderTopRightRadius],
          expanded: document.getElementById('composerAgentViewToggle').getAttribute('aria-expanded') === 'true',
          label: box.className, scrollPad: parseFloat(flow.style.paddingBottom), composerHeight: composer.offsetHeight,
          pageFits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
          pageSize: [document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight],
          duplicateIds: [...document.querySelectorAll('[id]')].map(n => n.id).filter((id, i, ids) => ids.indexOf(id) !== i) };
      });
      if (result.expanded) {
        assert.equal(await page.locator('#composerAgentPanel').isVisible(), false, 'Hide composer graph while overlay is expanded');
        assert.equal(await page.locator('#overlayAgentPanel').isVisible(), true);
        for (const dimension of ['left', 'top', 'width', 'height']) assert.ok(Math.abs(result.overlay[dimension] - result.shell[dimension]) < 1);
        return result;
      }
      assert.equal(result.label, 'cmdbox', 'Insert directly above input shell');
      for (const edge of ['left', 'right', 'width']) assert.ok(Math.abs(result.panel[edge] - result.box[edge]) < 1, `Input and demo share ${edge}`);
      assert.ok(Math.abs(result.box.top - result.panel.bottom - 4) < 1, 'Use the same 4px gap as the right-hand cards');
      assert.deepEqual(result.surface, result.originalSurface, 'Both demonstration cards share full corners, four borders, background and shadow');
      assert.ok(result.inputCorners.every(radius => parseFloat(radius) > 0), 'Input retains its own complete corners');
      for (const node of result.copy.filter(node => ['running', 'done'].includes(node.state))) {
        assert.equal(node.statusIcon.width, node.fontSize, 'Status icons follow font size instead of line height');
        assert.equal(node.statusIcon.height, node.fontSize);
        assert.ok(Math.abs(node.statusIcon.centerY - node.height / 2) < 0.1);
      }
      for (const [nodes, height] of [[result.copy, 28]]) for (const node of nodes) {
        assert.equal(node.height, height, 'Only composer capsules use compact height');
        assert.equal(node.lineHeight, 20);
        assert.equal(node.icon, node.lineHeight);
        assert.equal(node.iconHeight, node.lineHeight);
        assert.equal(node.labelInsetY, (height - 20) / 2, 'Balanced vertical whitespace follows the line box');
        assert.equal(node.iconTextGap, (height - 20) / 2, 'Icon-to-text gap follows junction geometry');
        for (const center of ['iconCenterX', 'statusCenterX', 'iconCenterY', 'labelCenterY']) assert.ok(Math.abs(node[center] - height / 2) < 0.1, `${center} follows capsule radius/vertical center`);
        assert.equal(node.textAlign, 'left');
      }
      assert.equal(result.graph.height, 116, 'Compact graph uses 28px capsules and 8px gaps/insets');
      assert.equal(result.panel.height, 118, 'Compact card includes its two 1px borders');
      for (const dimension of ['width', 'height']) {
        assert.equal(result.toggle[dimension], result.inputButton[dimension], 'Disclosure control matches input buttons');
        assert.equal(result.toggle[dimension], 28);
      }
      assert.equal(result.graph.left + result.graphPadding[0] - result.panel.left, result.inputPadding[0], 'Left content inset includes the card border and aligns with input');
      assert.equal(result.panel.right - result.graph.right + result.graphPadding[1], result.inputPadding[1], 'Right content inset aligns with input');
      assert.equal(result.panel.right - result.toggle.right, result.inputPadding[1], 'Disclosure right edge aligns with input toolbar');
      assert.equal(result.children[0].top - result.graph.top, 8, 'Top inset stays 8px');
      assert.equal(result.graph.bottom - result.children[2].bottom, 8, 'Bottom inset stays 8px');
      for (let i = 1; i < result.children.length; i++) assert.equal(result.children[i].top - result.children[i - 1].bottom, 8, 'Child gaps stay 8px');
      assert.ok(result.primary.right < result.children[0].left, 'Parent sits to the left of the three children');
      assert.ok(result.children.every(child => Math.abs(child.left - result.children[0].left) < 1), 'Children share one vertical column');
      assert.ok(Math.abs(result.primary.top - result.children[1].top) < 1, 'Parent aligns with the middle child');
      assert.ok(result.children.every(child => child.left >= result.graph.left - result.graphScrollLeft
        && child.right <= result.graph.left - result.graphScrollLeft + result.graphScrollWidth + 1
        && child.top >= result.graph.top && child.bottom <= result.graph.bottom + 1), 'Graph fits its scroll area without shrinking capsules');
      if (result.graph.width >= 340) assert.ok(result.children.every(child => child.right <= result.graph.right + 1), 'Normal-width graph needs no horizontal scrolling');
      assert.equal(result.oldUI, 0, 'Remove the upper-right graph and its former split/control from the DOM');
      assert.equal(result.shell.height, result.layout.height - 8, 'Workbench fills height minus 4px top/bottom insets');
      assert.equal(result.shell.top, result.layout.top + 4);
      assert.equal(result.overlayHidden, !result.expanded);
      assert.equal(result.shellInert, result.expanded, 'Covered workbench cannot receive input');
      assert.equal(result.overlayInert, !result.expanded);
      if (result.expanded) for (const dimension of ['left', 'top', 'width', 'height']) assert.ok(Math.abs(result.overlay[dimension] - result.shell[dimension]) < 1, 'Overlay exactly covers workbench ' + dimension);
      assert.ok(result.scrollPad >= result.composerHeight, 'Flow padding includes the complete composer and demo');
      assert.ok(result.pageFits, `No page overflow: ${JSON.stringify(result)}`);
      assert.deepEqual(result.duplicateIds, [], 'Unique IDs for both presentations');
      return result;
    };
    for (const route of ['conversation/interface', 'conversation/stability', 'conversation/knowledge']) {
      await page.goto(`${url}#${route}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#composerAgentPanel');
      await page.evaluate(() => window.PVKSubagents.close());
      if (await page.locator('#workbenchReopen').isVisible()) {
        await page.locator('#workbenchReopen').click();
      }
      await check();
      await page.evaluate(() => { window.__agentDetail = document.getElementById('subagentDetail'); });
      await page.locator('#composerAgentViewToggle').press('Enter');
      await check();
      assert.equal(await page.locator('#composerAgentViewToggle').getAttribute('aria-expanded'), 'true');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'subagentClose');
      assert.ok(await page.evaluate(() => window.__agentDetail === document.getElementById('subagentDetail')), 'Reuse the original transcript DOM');
      await page.locator('#subagentClose').press('Escape');
      await check();
      await page.locator('#composerAgentViewToggle').press('Enter');
      await check();
      await page.locator('#subagentClose').press('Enter');
      await check();
      console.log(`PASS: ${route}, input geometry, full-height workbench, overlay coverage and keyboard`);
    }
    for (const [width, height] of [[1920, 480], [1920, 1253], [2560, 900]]) {
      await page.setViewportSize({ width, height });
      await check();
      await page.locator('.wp-split').press('End');
      await check();
      await page.locator('.wp-split').press('Enter');
      await check();
      console.log(`PASS: ${width}x${height}, result resize and composer clearance`);
    }
    const editor = page.locator('.conversation-main .cmd-input');
    await editor.fill('第一行\n第二行\n第三行\n第四行');
    await check();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await check();
    assert.ok((await editor.innerText()).includes('第四行'), 'Draft and multiline input survive reload');
    // The sole graph consumes real call updates, including partial execution.
    await page.evaluate(() => {
      window.PVKSubagents.setConversation({ id: 'composer-probe', subagents: [
        { id: 'data', state: 'running', messages: [] },
        { id: 'composition', state: 'done', messages: [] },
        { id: 'interface', state: 'queued', messages: [] }
      ], workbench: { open: true }, subagentWorkbench: { opened: [], mode: 'overview' } });
    });
    const live = await check();
    assert.deepEqual(live.copy.map(node => node.state), ['running', 'running', 'done', 'queued']);
    await page.goto(`${url}#conversation/interface`, { waitUntil: 'domcontentloaded' });
    await page.setViewportSize({ width: 1920, height: 900 });
    await check();
    fs.mkdirSync(path.join(root, 'previews'), { recursive: true });
    await page.screenshot({ path: path.join(root, 'previews/composer-agent.png'), animations: 'disabled' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('#composerAgentViewToggle').click();
    await check();
    await page.locator('#subagentClose').click();
    await check();
    await page.evaluate(() => window.PVKSubagents.setConversation({
      id: 'composer-motion', subagents: [{ id: 'data', state: 'running', messages: [] }],
      workbench: { open: true }, subagentWorkbench: { opened: [], mode: 'overview' }
    }));
    await check();
    await page.waitForFunction(() => ['composerAgentPanel'].every(id => {
      const host = document.getElementById(id);
      const packet = host.querySelector('.agent-route-packet[data-route-wire="data"]');
      const status = host.querySelector('[data-route-agent="data"] .agent-pill-status');
      const spinner = status.querySelector('.agent-route-spinner');
      const statusAnimating = spinner ? getComputedStyle(spinner).animationPlayState === 'running' && spinner.getAnimations().length > 0
        : window.gsap.getTweensOf(status.querySelector('.agent-route-dot')).length > 0;
      return window.gsap.getTweensOf(packet).length && statusAnimating;
    }));
    assert.equal(await page.locator('#composerAgentPanel .agent-route-dot').count(), 0, 'Composer running states replace dots with rings');
    const ring = page.locator('#composerAgentPanel [data-route-agent="data"] .agent-route-spinner');
    const rotation = await ring.evaluate(node => getComputedStyle(node).transform);
    await page.waitForTimeout(100);
    assert.notEqual(await ring.evaluate(node => getComputedStyle(node).transform), rotation, 'Loading ring visibly rotates');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#composerAgentPanel [data-route-agent="data"] .agent-route-spinner')).animationName === 'none');
    await check();
    await page.goto(`${url}#home`, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#composerAgentPanel').isVisible(), false, 'No conversation demo on homepage');
    assert.deepEqual(errors, []);
    console.log('PASS: input demo reuse, draft, resize, lifecycle, live calls, connectors; no page errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
