const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const server = createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 2187, height: 1253 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = `http://127.0.0.1:${server.address().port}/index.html`;
    await page.goto(url + '#resources', { waitUntil: 'domcontentloaded' });
    console.log('Loaded isolated resource page');
    await page.waitForFunction(() => document.querySelector('#kbMineList').getAttribute('aria-busy') === 'false');
    // Isolated fixture: one real timestamp and one unknown historical timestamp.
    await page.addInitScript(() => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      saved.sessions.find(s => s.id === 'knowledge').updatedAt = '2026-11-30T01:25:00.000Z';
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#kbMineList').getAttribute('aria-busy') === 'false');
    assert.equal(await page.locator('#sessionSearchBtn').getAttribute('aria-label'), '搜索');
    assert.equal(await page.locator('[data-resource-session="knowledge"] time').getAttribute('datetime'), '2026-11-30T01:25:00.000Z');
    assert.equal(await page.locator('[data-resource-session="stability"] .kb-session-time').innerText(), '时间未记录');
    assert.ok(await page.locator('.kb-session > .ui-section-head').evaluateAll(heads => heads.every(head => {
      const time = head.querySelector('.kb-session-time').getBoundingClientRect(), title = head.querySelector('h2').getBoundingClientRect(), row = head.getBoundingClientRect();
      return Math.abs(time.right - row.right) < 1 && time.left > title.right && Math.abs(time.top + time.height / 2 - title.top - title.height / 2) < 1;
    })), 'Time aligns right on the heading row');
    await page.screenshot({ path: path.join(root, 'previews/review-resources-2187.png') });
    await page.locator('#sessionSearchBtn').click();
    const fonts = await page.evaluate(() => ['#sessionSearchInput', '.session-search-result .hit-title'].map(selector => {
      const css = getComputedStyle(document.querySelector(selector)); return [css.fontFamily, css.fontSize, css.lineHeight, css.fontWeight];
    }));
    assert.deepEqual(fonts[0], fonts[1]);
    await page.screenshot({ path: path.join(root, 'previews/review-search-2187.png') });
    await page.keyboard.press('Escape');
    const heights = [];
    for (const [width, height] of [[2187, 1253], [1920, 900], [1920, 480]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url + '#conversation/interface', { waitUntil: 'domcontentloaded' });
      if (await page.locator('#subagentClose').isVisible()) await page.locator('#subagentClose').click();
      await page.waitForFunction(() => document.querySelector('#composerAgentPanel').offsetHeight === 118);
      const gap = await page.locator('#composerAgentPanel').evaluate(host => host.querySelector('.agent-route-child').getBoundingClientRect().left - host.querySelector('.agent-route-primary').getBoundingClientRect().right);
      assert.ok(gap > 48 && gap <= 160, 'Ample horizontal space expands the connectors');
      await page.locator('#composerAgentViewToggle').click();
      await page.waitForFunction(() => !document.querySelector('.subagent-transfer'));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const geometry = await page.locator('#overlayAgentPanel').evaluate(host => {
        const r = host.getBoundingClientRect(), transcript = document.querySelector('#subagentContent').getBoundingClientRect();
        const nodes = [...host.querySelectorAll('.agent-route-node')].map(n => n.getBoundingClientRect());
        const wires = [...host.querySelectorAll('.agent-route-wire')].map(w => {
          const m = w.getScreenCTM(), start = w.getPointAtLength(0).matrixTransform(m), end = w.getPointAtLength(w.getTotalLength()).matrixTransform(m);
          const child = host.querySelector(`[data-route-agent="${w.dataset.routeWire}"]`).getBoundingClientRect();
          return Math.max(Math.abs(start.x - nodes[0].right), Math.abs(start.y - nodes[0].top - 14), Math.abs(end.x - child.left), Math.abs(end.y - child.top - 14));
        });
        const top = nodes[1].top - r.top, bottom = r.bottom - nodes[3].bottom;
        const groupHeight = nodes[3].bottom - nodes[1].top;
        return { height: r.height, transcript: transcript.height, nodes: nodes.map(n => [n.width, n.height]), wires, top, bottom, groupHeight };
      });
      assert.ok(geometry.nodes.every(([w, h]) => w === 150 && h === 28));
      assert.ok(geometry.wires.every(error => error < 1.1));
      assert.ok(geometry.transcript > geometry.height);
      assert.ok(geometry.groupHeight <= 132.1, 'Node group stays compact inside the taller card');
      assert.ok(Math.abs(geometry.top - geometry.bottom) < 1, 'Surplus height is balanced above and below the group');
      if (height > 1000) assert.ok(geometry.top >= 40, 'Tall cards provide clear outer whitespace');
      heights.push(geometry.height);
      if (width === 2187) await page.screenshot({ path: path.join(root, 'previews/review-agents-2187.png') });
      console.log(`${width}x${height}: horizontal gap ${gap}px; expanded graph ${geometry.height}px; transcript ${geometry.transcript}px`);
    }
    assert.ok(heights[0] > heights[1] && heights[1] > heights[2] && heights[2] === 118);
    assert.deepEqual(errors, []);
    console.log('PASS: search typography, real/unknown timestamps, aligned metadata, adaptive routes and stable capsules.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
