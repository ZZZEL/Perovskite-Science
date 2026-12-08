const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const retired = ['assets/home-v2.js', 'assets/home-v2.css', 'assets/discovery-intro.js', 'assets/discovery-intro.css'];
const server = createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type', ({ '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async () => {
  retired.forEach(file => assert.equal(fs.existsSync(path.join(root, file)), false, file));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [], missing = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    const base = `http://127.0.0.1:${server.address().port}/index.html`;
    for (const width of [1280, 1366, 1440, 1441, 1920, 2560]) {
      for (const height of [580, 900]) {
        await page.setViewportSize({ width, height });
        await page.goto(base);
        await page.locator('.view-home.active #homeInput').waitFor();
        const state = await page.evaluate(() => ({
          forms: document.querySelectorAll('#homeForm').length,
          cases: document.querySelectorAll('.view-home [data-home-example]').length,
          tier: PVKViewport.classify(innerWidth),
          overflow: document.documentElement.scrollWidth > innerWidth,
          paging: document.documentElement.classList.contains('home-paging'),
          oldPage: !!document.querySelector('#discoveryIntro, #intro-home-v2'),
          oldApi: typeof window.PVKIntro !== 'undefined' || typeof window.PVKHomeV2 !== 'undefined'
        }));
        assert.deepEqual(state, { forms: 1, cases: 3, tier: width <= 1440 ? 'small' : 'large', overflow: false, paging: false, oldPage: false, oldApi: false });
      }
    }
    for (const hash of ['#home-v2', '#intro', '#home']) {
      await page.goto(base + hash);
      await page.locator('.view-home.active #homeInput').waitFor();
      assert.equal(new URL(page.url()).hash, '#home');
    }
    await page.locator('#homeInput').fill('保留默认首页的研究草稿');
    await page.mouse.move(900, 300);
    await page.mouse.wheel(0, -1000);
    await page.keyboard.press('PageUp');
    assert.equal(await page.locator('#homeInput').innerText(), '保留默认首页的研究草稿');
    await page.locator('#sidebarToggle').click();
    await page.locator('#sidebarToggle').click();
    assert.equal(await page.locator('#homeInput').innerText(), '保留默认首页的研究草稿');
    await page.reload();
    assert.equal(await page.locator('#homeInput').innerText(), '保留默认首页的研究草稿');
    await page.locator('[data-home-example="knowledge"]').click();
    assert.equal(await page.locator('.view-home.active').count(), 1);
    assert.ok((await page.locator('#homeInput').innerText()).length > 10);
    await page.locator('#homeSendBtn').click();
    await page.locator('.view-conversation.active #chatInput').waitFor();
    assert.match(page.url(), /#conversation\//);
    for (const route of ['resources', 'conversation/interface', 'conversation/knowledge', 'conversation/stability']) {
      await page.goto(base + '#' + route);
      await page.locator('.view.active').waitFor();
      if (route.startsWith('conversation/')) {
        await page.locator('#chatStream .message-row').first().waitFor();
        if (!await page.locator('#workbenchAgentToggle').isVisible()) await page.locator('#workbenchReopen').click();
        await page.locator('#workbenchAgentToggle').click();
        await page.locator('#subagentPanel').waitFor({ state: 'visible' });
        assert.equal(await page.locator('#subagentPanel .agent-route-node').count(), 4);
      }
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    console.log('PASS: V2 files/DOM/APIs removed; old URLs return home; six viewport widths and two heights; draft, sidebar, case submission, resources and agent workbench preserved.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
