const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createServer } = require('node:http');
let chromium;
try { ({ chromium } = require('playwright-core')); }
catch { ({ chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))); }
const root = path.resolve(__dirname, '..');
const server = createServer((req, res) => {
  try {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep)) throw Error('Invalid path');
    res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch { res.statusCode = 404; res.end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    for (const url of [pathToFileURL(path.join(root, 'index.html')).href, `http://127.0.0.1:${server.address().port}/index.html`]) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url + '#resources');
      await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false');
      const originalFiles = await page.locator('.kb-file-row').count();
      assert.ok(originalFiles > 0);
      assert.equal(await page.locator('[data-resource-category="training"]').count(), 0);
      assert.equal(await page.locator('.kb-file-row').evaluateAll(rows => rows.every(row => row.closest('[data-resource-category]').dataset.resourceCategory === (row.dataset.origin === 'ai' ? 'ai' : 'user'))), true);

      // Seed legacy classification plus both training inputs and generated model outputs.
      await page.evaluate(async () => {
        const db = await new Promise(resolve => { const request = indexedDB.open('perovskite-knowledge-v1', 1); request.onsuccess = () => resolve(request.result); });
        await new Promise((resolve, reject) => {
          const tx = db.transaction(['documents', 'settings'], 'readwrite');
          tx.objectStore('documents').put({ id: 'training-upload-test', sessionId: 'origin-test', title: '训练输入.xlsx', origin: 'user', resourceCategory: 'training', text: '训练输入内容' });
          tx.objectStore('settings').put({ '["origin-test","doc:training-upload-test"]': 'training', '["origin-test","out:训练输出.xlsx"]': 'training' }, 'resource-categories-v1');
          tx.oncomplete = resolve; tx.onabort = () => reject(tx.error);
        });
        db.close();
      });
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false');
      await page.evaluate(() => {
        const originalList = PVKSessionFiles.list;
        PVKSessionFiles.list = () => [...originalList(), {
          id: 'origin-test', title: '来源合并验证',
          files: [{ name: '训练输入.xlsx', resourceId: 'training-upload-test', resourceCategory: 'training' }, ...Array.from({ length: 5 }, (_, i) => ({ name: `补充输入${i}.xlsx` }))],
          messages: [{ role: 'user', files: [{ name: '训练输入.xlsx', resourceId: 'training-upload-test' }] }],
          researchProcess: { deliverables: [{ filename: '训练输出.xlsx', resourceCategory: 'training', content: '训练输出内容' }] }
        }, { id: 'reference-test', title: '引用验证', files: [], messages: [{ role: 'user', references: [{ cat: 'document', id: '["origin-test","out:训练输出.xlsx"]' }] }] }];
        PVKResources.render();
      });
      const group = page.locator('[data-resource-session="origin-test"]');
      assert.deepEqual(await group.locator('.kb-category-head h3').allTextContents(), ['我的上传', '对话输出']);
      assert.equal(await group.locator('[data-resource-category="user"] .kb-file-row').count(), 6);
      assert.equal(await group.locator('[data-resource-category="ai"] .kb-file-row').count(), 1);
      assert.equal(await group.locator('[data-resource-category="user"] .kb-file-row:visible').count(), 5);
      await group.locator('[data-kb-action="toggle-files"]').click();
      assert.equal(await group.locator('[data-resource-category="user"] .kb-file-row:visible').count(), 6);
      assert.equal(await page.locator('[data-resource-session="reference-test"] [data-resource-category="ai"] .kb-file-row').count(), 1);
      assert.equal(await page.locator('.kb-file-row').count(), originalFiles + 8);
      for (const size of [{ width: 1920, height: 720 }, { width: 2560, height: 1000 }]) {
        await page.setViewportSize(size);
        assert.equal(await group.locator('.kb-session-body').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 1);
        assert.equal(await group.locator('.kb-file-category').evaluateAll(sections => {
          const [uploads, outputs] = sections.map(section => section.getBoundingClientRect());
          return uploads.bottom < outputs.top && Math.abs(uploads.left - outputs.left) < 1 && Math.abs(uploads.width - outputs.width) < 1;
        }), true);
      }
      await page.locator('#kbSearch').fill('训练输出');
      assert.equal(await page.locator('.kb-file-row').count(), 2);
      const row = group.locator('.kb-file-row');
      await row.locator('[data-kb-action="more"]').click();
      await page.locator('#kbFileMenu [data-kb-action="preview"]').click();
      assert.match(await page.locator('#kbPreviewContent').innerText(), /训练输出内容/);
      assert.equal(await page.locator('#kbPreview [data-kb-action="download"]').count(), 0);
      await page.keyboard.press('Escape');
      await row.locator('[data-kb-action="more"]').click();
      const download = page.waitForEvent('download');
      await page.locator('#kbFileMenu [data-kb-action="download"]').click();
      assert.equal(fs.readFileSync(await (await download).path(), 'utf8'), '训练输出内容');
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('PASS: stacked origin sections, merged training inputs/outputs, legacy settings, references, disclosure, search, preview and download in file/HTTP modes at 1920/2560px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
