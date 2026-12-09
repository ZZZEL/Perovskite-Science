const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4', '.json': 'application/json' };
const server = createServer((req, res) => {
  let file;
  try { file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); }
  catch { return res.writeHead(400).end(); }
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
(async () => {
  // Relative resources must remain valid when GitHub Pages hosts the repository under a subpath.
  for (const entry of fs.readdirSync(path.join(root, 'landing-v3'), { recursive: true })) {
    const file = path.join(root, 'landing-v3', entry);
    if (!fs.statSync(file).isFile() || !/\.(html|css)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(?:\b(?:src|href|poster)=["']([^"']+)["']|url\(\s*["']?([^"')\s]+))/g)) {
      const url = match[1] || match[2];
      if (/^(?:[a-z]+:|#|\/\/)/i.test(url)) continue;
      assert(!url.startsWith('/'), 'Root-relative resource: ' + file);
      const target = path.resolve(path.dirname(file), decodeURIComponent(url.split(/[?#]/)[0]));
      assert(fs.existsSync(target), 'Missing resource: ' + target);
    }
  }
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = process.env.PVK_TEST_URL || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' });
  const errors = [], missing = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(base)) missing.push(response.url()); });
    for (const route of ['/index.html#home', '/experiments.html#experiments']) {
      await page.goto(base + route);
      const entry = page.getByRole('menuitem', { name: '产品矩阵 V3', exact: true });
      assert.equal(await entry.isVisible(), false, 'V3 stays inside the account menu');
      await page.getByRole('button', { name: '账户操作', exact: true }).click();
      await entry.click();
      await page.waitForURL('**/landing-v3/index.html');
      for (const [key, target] of [['design', '/index.html#home'], ['lab', '/experiments.html#workbench']]) {
        assert.equal(await page.locator(`[data-agent-entry="${key}"]`).getAttribute('aria-disabled'), null);
        assert.equal(new URL(await page.locator(`[data-agent-entry="${key}"]`).getAttribute('href')).pathname + new URL(await page.locator(`[data-agent-entry="${key}"]`).getAttribute('href')).hash, target);
      }
    }
    for (const file of ['index.html', ...['design', 'lab', 'literature', 'generative', 'simulation', 'characterization'].map(id => `agents/${id}/index.html`)]) {
      await page.goto(base + '/landing-v3/' + file);
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(async image => { image.loading = 'eager'; await image.decode(); })); });
      for (const video of await page.locator('video').all()) {
        await video.evaluate(element => { element.preload = 'metadata'; element.load(); });
        await page.waitForFunction(() => [...document.querySelectorAll('video')].every(element => element.readyState >= 1 && element.videoWidth > 0), null, { timeout: 30000 });
      }
      for (const width of [1280, 1366, 1440, 1441, 1920, 2560]) for (const height of [580, 900]) {
        await page.setViewportSize({ width, height });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, file + ' overflow at ' + width + 'x' + height);
      }
      if (file === 'index.html') {
        await page.setViewportSize({ width: 1920, height: 900 });
        fs.mkdirSync(path.join(root, 'previews'), { recursive: true });
        await page.screenshot({ path: path.join(root, 'previews/landing-v3-1920.png'), fullPage: true });
        await page.locator('[data-agent-entry="design"]').click();
        await page.waitForURL('**/index.html#home');
      }
      if (file === 'agents/lab/index.html') {
        await page.locator('[data-agent-entry="lab"]').click();
        await page.waitForURL('**/experiments.html#workbench');
      }
    }
    assert.deepEqual(errors, [], 'Browser exceptions');
    assert.deepEqual(missing, [], 'Missing local resources');
    console.log('PASS: V3 local resources; hidden account entries in both platforms; return links; seven pages × six widths × two heights; image/video decoding and browser errors.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
