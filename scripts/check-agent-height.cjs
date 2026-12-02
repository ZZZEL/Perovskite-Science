const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    let page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.join(root, 'index.html')).href;
    await page.addInitScript(() => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1') || 'null');
      if (!saved) localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15,
        sessions: [{ id: 'height-empty', title: '高度验收空会话', messages: [], layers: [], files: [] }] }));
    });
    const wiresFollowNodes = () => {
      const host = document.querySelector('#subagentPanel');
      const primary = host.querySelector('.agent-route-primary').getBoundingClientRect();
      const wires = [...host.querySelectorAll('.agent-route-wire')];
      return wires.length === 3 && wires.every(wire => {
        const child = host.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`).getBoundingClientRect();
        const matrix = wire.getScreenCTM();
        if (!matrix) return false;
        const start = wire.getPointAtLength(0).matrixTransform(matrix);
        const end = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(matrix);
        return Math.abs(start.x - (primary.left + primary.width / 2)) < 1.1 && Math.abs(start.y - primary.bottom) < 1.1
          && Math.abs(end.x - (child.left + child.width / 2)) < 1.1 && Math.abs(end.y - child.top) < 1.1;
      });
    };
    const settle = async () => {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.waitForFunction(wiresFollowNodes);
    };
    const read = () => page.evaluate(() => {
      const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height }; };
      const nodes = [...document.querySelectorAll('#subagentPanel .agent-route-node')];
      const route = rect('#subagentPanel .agent-route');
      const routeElement = document.querySelector('#subagentPanel .agent-route');
      const nodeRects = nodes.map(node => node.getBoundingClientRect());
      const top = Math.min(...nodeRects.map(r => r.top)), bottom = Math.max(...nodeRects.map(r => r.bottom));
      const canvas = rect('#subagentPanel .agent-route-canvas');
      const children = nodeRects.slice(1);
      const gaps = children.slice(1).map((r, index) => r.left - children[index].right);
      return { agent: rect('#subagentPanel'), result: rect('#workbenchShell'), route,
        layout: rect('.conversation-layout'), graphCentered: Math.abs((top + bottom) / 2 - (route.top + route.bottom) / 2) < 1,
        graphFits: nodeRects.every(r => r.top >= route.top && r.bottom <= route.bottom + 1 && r.left >= route.left && r.right <= route.right + 1),
        graphFitsScrollArea: nodeRects.every(r => r.top >= route.top && r.bottom <= route.bottom + 1
          && r.left >= route.left - routeElement.scrollLeft && r.right <= route.left - routeElement.scrollLeft + routeElement.scrollWidth + 1),
        capsule: nodes.map((node, index) => {
          const css = getComputedStyle(node), icon = node.querySelector('.agent-pill-symbol').getBoundingClientRect();
          return [nodeRects[index].width, nodeRects[index].height, css.fontFamily, css.fontSize, css.fontWeight,
            css.lineHeight, css.padding, icon.width, icon.height];
        }),
        capsuleStructure: nodes.every(node => {
          const bounds = node.getBoundingClientRect();
          const symbol = node.querySelector('.agent-pill-symbol').getBoundingClientRect();
          const status = node.querySelector('.agent-pill-status').getBoundingClientRect();
          const name = node.querySelector('.agent-pill-name');
          const nameBounds = name.getBoundingClientRect(), nameCSS = getComputedStyle(name);
          const icon = node.querySelector('.ui-icon').getBoundingClientRect();
          const lineHeight = parseFloat(nameCSS.lineHeight);
          const near = (a, b) => Math.abs(a - b) < 0.1;
          const textRange = document.createRange();
          textRange.selectNodeContents(node.querySelector('.agent-route-name-full'));
          const text = textRange.getBoundingClientRect();
          return near(bounds.height, 40) && near(symbol.width, 40) && near(status.width, 40)
            && near(symbol.height, 40) && near(status.height, 40)
            && near(symbol.left, bounds.left) && near(status.right, bounds.right)
            && near(nameBounds.left, symbol.right) && near(nameBounds.right, status.left)
            && nameCSS.textAlign === 'left' && nameCSS.paddingLeft === '0px' && nameCSS.paddingRight === '0px'
            && near(text.left, nameBounds.left) && text.right <= nameBounds.right + 0.1
            && near(icon.width, lineHeight) && near(icon.height, lineHeight)
            && near(nameBounds.height, lineHeight) && near(nameBounds.top + lineHeight / 2, bounds.top + 20)
            && near(icon.left + lineHeight / 2, bounds.left + 20) && near(icon.top + lineHeight / 2, bounds.top + 20);
        }),
        identities: nodes.map(node => node.dataset.routeAgent),
        packets: document.querySelectorAll('#subagentPanel .agent-route-packet').length,
        tierGap: children[0].top - nodeRects[0].bottom,
        graphHeight: bottom - top,
        outerGaps: [top - route.top, route.bottom - bottom],
        siblingGaps: gaps,
        childSpan: children[2].right - children[0].left,
        balanced: Math.abs((nodeRects[0].left + nodeRects[0].right) / 2 - (canvas.left + canvas.right) / 2) < 1
          && Math.abs(children[0].left - canvas.left - (canvas.right - children[2].right)) < 1
          && Math.abs(gaps[0] - gaps[1]) < 1,
        pageFits: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
        mode: document.querySelector('#subagentPanel').dataset.mode,
        placeholder: !document.querySelector('#workbenchEmpty').hidden };
    });
    const closeTo = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1, `${label}: ${actual} vs ${expected}`);
    // Values cover the short-window floor, result comfort transition, normal
    // growth and upper cap, with live resizing back to a short window.
    const samples = [[400, 130], [480, 130], [522, 130], [530, 138], [536, 144],
      [720, 144], [732, 144], [900, 177.6], [1080, 213.6], [1253, 248.2], [1312, 260], [1440, 260], [1800, 260], [530, 138]];
    fs.mkdirSync(path.join(root, 'previews'), { recursive: true });
    for (const route of ['empty', 'conversation/interface']) {
      if (route !== 'empty') {
        await page.close();
        page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
        page.on('pageerror', error => errors.push(error.message));
      }
      await page.goto(url + '#' + (route === 'empty' ? 'conversation/height-empty' : route), { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#subagentPanel');
      await settle();
      await page.evaluate(() => window.PVKSubagents.close());
      assert.equal(await page.locator('#workbenchEmpty').isVisible(), route === 'empty', 'Exercise both empty and real result states');
      let baselineCapsule;
      for (const [height, expected] of samples) {
        await page.setViewportSize({ width: 1920, height });
        await page.waitForFunction(expected => Math.abs(document.querySelector('#subagentPanel').getBoundingClientRect().height - expected) < 1, expected);
        await settle();
        const before = await read();
        assert.equal(before.mode, 'overview');
        closeTo(before.layout.height, height, 'Layout follows viewport height');
        closeTo(before.agent.height, expected, 'Proportional demonstration');
        closeTo(before.result.height, height - 12 - expected, 'Results fill remaining height');
        closeTo(before.agent.top, 4, 'Top inset');
        closeTo(before.result.top - before.agent.bottom, 4, 'Card gap');
        closeTo(height - before.result.bottom, 4, 'Bottom inset');
        assert.ok(before.graphFits && before.graphCentered && before.pageFits, `Bounded, centered graph and page at ${height}px`);
        assert.ok(before.balanced, 'Root centered and children evenly distributed');
        assert.ok(before.capsuleStructure, 'Equal semicircle slots, centered icon, left-aligned text and complete name');
        assert.deepEqual(before.identities, ['central', 'data', 'composition', 'interface']);
        assert.equal(before.packets, 3, 'Preserve transmission paths');
        closeTo(before.tierGap, Math.min(48, expected - 106), 'Tier spacing grows only within 24–48px');
        assert.ok(before.graphHeight <= 128.5, 'Keep the graph group cohesive at every panel height');
        closeTo(before.outerGaps[0], before.outerGaps[1], 'Surplus height becomes balanced outer whitespace');
        if (expected > 154) assert.ok(before.outerGaps[0] > 12, 'Taller panels add outer whitespace after the group reaches its cap');
        assert.ok(before.siblingGaps.every(gap => gap >= 7.5), 'Keep minimum sibling separation');
        if (height >= 522) assert.ok(before.result.height >= 379.5, 'Preserve result comfort height when it fits');
        baselineCapsule ||= before.capsule;
        assert.deepEqual(before.capsule, baselineCapsule, 'Increasing card height does not scale capsules or fonts');
        if ([480, 900, 1253, 1440].includes(height)) {
          if (route.endsWith('/interface')) await page.screenshot({ path: path.join(root, `previews/agent-height-${height}.png`), animations: 'disabled' });
          await page.locator('#subagentViewToggle').press('Enter');
          await settle();
          const expanded = await read();
          assert.equal(expanded.mode, 'expanded');
          closeTo(expanded.agent.height, height - 8, 'Expanded column fills height');
          closeTo(expanded.route.height, before.route.height, 'Disclosure preserves graph height');
          closeTo(expanded.tierGap, before.tierGap, 'Disclosure preserves tier spacing');
          assert.deepEqual(expanded.capsule, baselineCapsule, 'Disclosure preserves every capsule, icon and font role');
          assert.ok(expanded.capsuleStructure, 'Expanded capsules use the same three-part structure');
          assert.ok(expanded.graphFits && expanded.graphCentered && expanded.pageFits);
          await page.locator('#subagentViewToggle').press('Escape');
          await settle();
          closeTo((await read()).agent.height, before.agent.height, 'Return to overview restores height');
        }
        console.log(`PASS: ${route}, 1920x${height}: agent ${before.agent.height.toFixed(1)}, results ${before.result.height.toFixed(1)}`);
      }
      // Width breakpoints affect type roles, not the height allocation.
      for (const width of [1440, 1441, 1920, 2560, 1920]) {
        await page.setViewportSize({ width, height: 1080 });
        await page.waitForFunction(() => Math.abs(document.querySelector('#subagentPanel').getBoundingClientRect().height - 213.6) < 1);
        await settle();
        const resized = await read();
        closeTo(resized.agent.height, 213.6, 'Height rule shared across width scales');
        assert.ok(resized.capsuleStructure, 'Both typography scales preserve capsule structure');
        assert.equal(resized.capsule[0][3], width > 1440 ? '14px' : '12px', 'Label follows current approved font size');
      }
      // Exercise real keyboard resizing. More room changes node distribution,
      // while the same four capsules and the three curves retain their sizes.
      for (const expanded of [false, true]) {
        if (expanded) await page.locator('#subagentViewToggle').press('Enter');
        await settle();
        const handle = page.locator(expanded ? '#subagentSplit' : '.wp-split');
        await handle.press('Home');
        await settle();
        const narrow = await read();
        await handle.press('End');
        await settle();
        const wide = await read();
        assert.ok(wide.route.width > narrow.route.width + 50, 'Exercise a meaningful panel width change');
        assert.ok(wide.childSpan > narrow.childSpan + 20, 'Children spread across the wider canvas');
        assert.ok(wide.siblingGaps[0] > narrow.siblingGaps[0], 'Extra width expands spacing');
        assert.deepEqual(wide.capsule, narrow.capsule, 'Width changes preserve every capsule, icon and font role');
        closeTo(wide.tierGap, narrow.tierGap, 'Width changes preserve tier spacing');
        assert.ok(narrow.graphFitsScrollArea && wide.graphFits && narrow.balanced && wide.balanced);
        if (!narrow.graphFits) {
          await handle.press('Home');
          await settle();
          await page.evaluate(() => { const route = document.querySelector('#subagentPanel .agent-route'); route.scrollLeft = route.scrollWidth; });
          await settle();
          assert.ok(await page.evaluate(() => {
            const route = document.querySelector('#subagentPanel .agent-route').getBoundingClientRect();
            const last = document.querySelector('#subagentPanel [data-route-agent="interface"]').getBoundingClientRect();
            return last.left >= route.left && last.right <= route.right;
          }), 'Narrow-column scroll fallback exposes the complete final capsule');
          await page.evaluate(() => { document.querySelector('#subagentPanel .agent-route').scrollLeft = 0; });
          await settle();
        }
        await handle.press('Home');
        await settle();
        closeTo((await read()).childSpan, narrow.childSpan, 'Narrowing compacts the layout again');
        await handle.press('Enter');
        await settle();
        if (expanded) await page.locator('#subagentViewToggle').press('Escape');
        await settle();
      }
    }
    // Exercise the real route renderer with each execution state. The probe
    // inherits the same panel selectors without changing conversation data.
    const states = await page.evaluate(async () => {
      const panel = document.createElement('div');
      panel.className = 'subagent-panel';
      panel.style.cssText = 'position:fixed;left:0;top:0;width:600px;z-index:1000';
      const host = document.createElement('div');
      host.className = 'agent-route';
      host.style.height = '154px';
      panel.append(host); document.body.append(panel);
      const route = window.PVKAgentRoute.create(host), results = [];
      const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      try {
        for (const state of ['idle', 'queued', 'running', 'done']) {
          route.update({ sessionKey: 'capsule-states', agents: ['data', 'composition', 'interface'].map(id => ({ id, state })) });
          await frame();
          results.push([...host.querySelectorAll('.agent-route-node')].map(node => {
            const box = node.getBoundingClientRect(), status = node.querySelector('.agent-pill-status');
            const slot = status.getBoundingClientRect(), svg = status.querySelector('svg');
            const dots = [...status.querySelectorAll('.agent-route-dot')].map(dot => dot.getBoundingClientRect());
            const icon = svg.getBoundingClientRect();
            return { state: node.dataset.state, width: box.width, height: box.height,
              hidden: getComputedStyle(status).visibility === 'hidden',
              statusSize: [slot.width, slot.height],
              graphicSize: state === 'done' ? [icon.width, icon.height] : state === 'running' ? [dots[2].right - dots[0].left, dots[0].height] : null,
              lineHeight: parseFloat(getComputedStyle(node).lineHeight),
              centered: state !== 'done' || Math.abs(icon.left + icon.width / 2 - (slot.left + slot.width / 2)) < 0.1
                && Math.abs(icon.top + icon.height / 2 - (box.top + box.height / 2)) < 0.1,
              stroke: getComputedStyle(svg).strokeWidth };
          }));
        }
      } finally { route.destroy(); panel.remove(); }
      return results;
    });
    const baselineSizes = states[0].map(node => [node.width, node.height]);
    states.forEach(nodes => {
      assert.deepEqual(nodes.map(node => [node.width, node.height]), baselineSizes, 'Execution never changes capsule dimensions');
      nodes.forEach(node => {
        assert.deepEqual(node.statusSize, [40, 40]);
        assert.equal(node.hidden, ['idle', 'queued'].includes(node.state));
        assert.ok(node.centered, 'Status icon is centered in the right semicircle');
        if (node.state === 'running') assert.deepEqual(node.graphicSize, [node.lineHeight, node.lineHeight / 5], 'Dots span the label line height');
        if (node.state === 'done') {
          assert.deepEqual(node.graphicSize, [node.lineHeight, node.lineHeight], 'Both icons match the label line height');
          assert.equal(node.stroke, '1.75px', 'Shared icon stroke');
        }
      });
    });
    assert.deepEqual(errors, []);
    console.log('PASS: proportional panel height, cohesive centered graph with capped tier spacing, unchanged capsules/icons/type, anchored curves, empty/real results, disclosure and live resize; no page errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
