const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 550 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/interface');
    await page.locator('#tab-interface').click();
    const result = page.locator('#workbenchShell');
    const agent = page.locator('#subagentPanel');
    const handle = page.locator('.wp-split');
    const waitWidth = expected => page.waitForFunction(expected => Math.abs(document.querySelector('#workbenchShell').getBoundingClientRect().width - expected) < 1, expected);
    const checkLayout = async () => {
      await page.waitForFunction(() => {
        const layout = document.querySelector('.conversation-layout').getBoundingClientRect();
        const card = document.querySelector('#workbenchShell').getBoundingClientRect();
        const agent = document.querySelector('#subagentPanel').getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(document.querySelector('.conversation-layout')).getPropertyValue('--space-1'));
        const availableHeight = Math.max(0, layout.height - gap * 3);
        const preferred = Math.min(260, Math.max(144, availableHeight * .2));
        const expected = Math.min(availableHeight, Math.max(130, Math.min(preferred, availableHeight - 380)));
        return Math.abs(layout.height - innerHeight) < 1 && Math.abs(card.bottom - innerHeight + gap) < 1
          && Math.abs(agent.height - expected) < 1 && Math.abs(card.top - agent.bottom - gap) < 1;
      });
      const measured = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const route = rect('#subagentPanel .agent-route');
        const structure = rect('#panel-interface');
        const details = document.querySelector('.iw-details');
        const scene = rect('#researchInterface .iw-scene');
        const diagram = rect('#researchInterface .iw-diagram');
        const nodes = [...document.querySelectorAll('#subagentPanel .agent-route-node')];
        const inspector = rect('.iw-inspector');
        const action = rect('.iw-inspector-actions');
        const result = rect('#workbenchShell'), agent = rect('#subagentPanel');
        return {
          graphComplete: nodes.every(node => { const r = node.getBoundingClientRect(); return r.top >= route.top && r.bottom <= route.bottom + 1 && r.left >= route.left && r.right <= route.right + 1; }),
          diagramComplete: diagram.top >= scene.top && diagram.bottom <= scene.bottom + 1 && diagram.left >= scene.left && diagram.right <= scene.right + 1,
          detailsComplete: details.scrollHeight <= details.clientHeight + 1 && inspector.bottom <= structure.bottom + 1 && action.bottom <= structure.bottom + 1,
          sideBySide: scene.right <= details.getBoundingClientRect().left && getComputedStyle(document.querySelector('.iw-layout')).gridTemplateColumns.split(' ').length === 2,
          aligned: agent.left === result.left && agent.right === result.right,
          pageFits: document.documentElement.scrollWidth <= innerWidth,
          ratio: scene.width / details.getBoundingClientRect().width,
          width: result.width, agentHeight: agent.height, resultHeight: result.height
        };
      });
      for (const key of ['graphComplete', 'diagramComplete', 'detailsComplete', 'sideBySide', 'aligned', 'pageFits']) assert.equal(measured[key], true, key + ': ' + JSON.stringify(measured));
      assert.ok(Math.abs(measured.ratio - 13 / 12) < .01);
      return measured;
    };
    for (const [width, height] of [[1280, 550], [1280, 640], [1440, 720], [1441, 720], [1764, 1270], [1920, 900], [2560, 720], [3440, 1100]]) {
      await page.setViewportSize({ width, height });
      await handle.press('Enter');
      await waitWidth(width <= 1440 ? 600 : 640);
      await checkLayout();
      await handle.press('Home');
      await waitWidth(width <= 1440 ? 560 : Math.max(600, Number(await handle.getAttribute('aria-valuemin'))));
      await handle.press('ArrowRight');
      assert.ok(await result.evaluate(node => node.getBoundingClientRect().width) >= (width <= 1440 ? 560 : 600));
      await checkLayout();
      if (width === 1280 || width === 1764) await page.screenshot({ path: path.resolve(__dirname, `../previews/workbench-scales-${width}-${height}.png`), animations: 'disabled' });
    }
    await page.setViewportSize({ width: 1280, height: 550 });
    await handle.press('Home');
    await waitWidth(560);
    for (const index of [0, 1, 2, 3, 4, 5, 6]) {
      await page.locator(`[data-iw-pick="layer-${index}"]`).press('Enter');
      await checkLayout();
    }
    const before = await agent.locator('.agent-route').boundingBox();
    await page.locator('#subagentViewToggle').press('Enter');
    assert.equal(await agent.getAttribute('data-mode'), 'expanded');
    assert.ok(await result.evaluate(node => node.getBoundingClientRect().width) >= 560);
    assert.ok(await agent.evaluate(node => node.getBoundingClientRect().width) >= 400);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Small-screen expansion compacts the sidebar before fitting columns');
    const after = await agent.locator('.agent-route').boundingBox();
    assert.equal(after.width, before.width);
    assert.equal(after.height, before.height);
    await page.locator('#subagentSplit').press('Home');
    assert.ok(await agent.evaluate(node => node.getBoundingClientRect().width) >= 400);
    await handle.press('Home');
    assert.ok(await result.evaluate(node => node.getBoundingClientRect().width) >= 560);
    await page.locator('#subagentViewToggle').press('Escape');
    // Restored undersized preferences are fitted without silently rewriting them.
    await page.evaluate(() => localStorage.setItem('pvk.workbench.width.v1', '420'));
    await page.reload();
    await waitWidth(560);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.workbench.width.v1'))), 420);
    await page.evaluate(() => localStorage.setItem('pvk.workbench.width.v1', '580'));
    await page.reload();
    await waitWidth(580);
    for (const width of [1441, 1440, 1920, 1280]) {
      await page.setViewportSize({ width, height: 550 });
      await waitWidth(width > 1440 ? 600 : 580);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.workbench.width.v1'))), 580);
    }
    // Pointer resizing obeys the same floor as Home and restored preferences.
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + box.width / 2, 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, 300, { steps: 4 });
    await page.mouse.up();
    await waitWidth(560);
    await handle.dblclick();
    await waitWidth(600);
    assert.deepEqual(errors, []);
    console.log('PASS: small/large defaults and hard width floors, complete stacked graphs, side-by-side material details, seven layer selections, disclosure geometry, pointer/keyboard resizing, legacy widths and breakpoint round trips.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
