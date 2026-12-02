const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const readDownload = require('./read-test-download.cjs');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  try {
    await page.goto(url + '#conversation/stability');
    const manifest = await page.evaluate(() => PVKDemoFiles);
    assert.equal(Object.keys(manifest).length, 20);
    for (const [name, file] of Object.entries(manifest)) {
      assert.match(name, /\.(pdf|docx|xlsx)$/);
      const bytes = fs.readFileSync(path.join(root, file.path));
      assert.equal(bytes.toString('base64'), file.base64, name + ': offline catalog equals the actual file');
      assert.equal(bytes.subarray(0, name.endsWith('.pdf') ? 5 : 2).toString(), name.endsWith('.pdf') ? '%PDF-' : 'PK', name + ': real binary format');
    }
    const input = readDownload(path.join(root, manifest['SAM.xlsx'].path), 'SAM.xlsx').trim().split('\n');
    assert.equal(input.length, 21);
    assert.match(input.join('\n'), /0.0769517762922266/);
    assert.equal(manifest['器件设计报告-v2.pdf'], undefined);
    assert.match(readDownload(path.join(root, manifest['器件设计报告-v1.pdf'].path), '器件设计报告-v1.pdf'), /后续研究建议/);
    assert.ok(manifest['组分整理数据.xlsx'] && manifest['稳定性测试要求.docx']);
    assert.match(readDownload(path.join(root, manifest['稳定性文献阅读清单.docx'].path), '稳定性文献阅读清单.docx'), /教学示例/);
    for (const id of ['stability', 'interface', 'knowledge']) {
      await page.locator(`[data-task="${id}"]`).click();
      assert.equal(await page.locator('#chatStream .device-demo-report, #chatStream .device-demo-report-open').count(), 0);
      assert.equal(await page.locator('#chatStream .kb-mf:not(.case-file)').count(), 0);
      assert.equal(await page.locator('#chatStream .case-file .file-type-icon').evaluateAll((icons) => icons.every((icon) => /\/file-types\/(pdf|docx|xlsx)\.svg$/.test(icon.src) && icon.complete && icon.naturalWidth > 0)), true);
      const geometry = await page.locator('#chatStream .case-file').evaluateAll((cards) => cards.map((card) => {
        const style = getComputedStyle(card), icon = card.querySelector('.kb-mf-fmt');
        return [style.height, style.padding, style.gridTemplateRows, getComputedStyle(icon).width, getComputedStyle(icon).height];
      }));
      assert.equal(new Set(geometry.map(JSON.stringify)).size, 1, id + ': inputs and outputs share exact card geometry');
    }
    await page.locator('[data-view="knowledge"]').click();
    await page.waitForFunction(() => document.querySelector('#kbMineList').getAttribute('aria-busy') === 'false');
    assert.equal(await page.locator('#kbMineList [data-doc-id]').evaluateAll((rows) => rows.every((row) => /\.(pdf|docx?|xlsx?)$/i.test(row.querySelector('.kb-mf-name').textContent))), true);
    assert.equal(await page.locator('#kbMineList .file-type-icon').evaluateAll((icons) => icons.every((icon) => /\/file-types\//.test(icon.src))), true);
    const before = await page.evaluate(() => PVKKnowledge.getReferences().length);
    await page.evaluate(async () => PVKResources.captureFiles(['html', 'md', 'csv', 'json', 'txt', 'png', 'pptx'].map((ext) => new File(['rejected'], `不支持.${ext}`)), 'knowledge'));
    assert.equal(await page.evaluate(() => PVKKnowledge.getReferences().length), before, 'Unsupported files are rejected by capture, not only the picker');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')));
    stored.demoCatalogVersion = 11;
    const stability = stored.sessions.find((session) => session.id === 'stability');
    stability.files.forEach((file) => { file.name = file.name.replace('perovskite_devices.xlsx', 'perovskite_devices.csv'); });
    stability.messages[0].files = stability.messages[0].files.map((name) => name.replace('perovskite_devices.xlsx', 'perovskite_devices.csv'));
    stability.messages.push({ role: 'assistant', text: '保留自定义研究备注' });
    stability.messages.push({ role: 'user', text: '引用旧版阅读清单', references: [{ cat: 'document', id: JSON.stringify(['knowledge', 'out:稳定性文献阅读清单.md']), text: '稳定性文献阅读清单.md' }] });
    stability.draft = '保留我的草稿';
    stability.draftParts = [{ text: '保留我的草稿' }];
    await page.addInitScript((saved) => localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved)), stored);
    await page.reload();
    await page.locator('[data-task="stability"]').click();
    assert.equal(await page.locator('[data-device-file="perovskite_devices.xlsx"]').count(), 1);
    assert.match(await page.locator('#chatStream').innerText(), /保留自定义研究备注/);
    assert.equal(await page.locator('#chatInput').innerText(), '保留我的草稿');
    assert.match(await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find((session) => session.id === 'stability').messages.at(-1).references[0].id), /稳定性文献阅读清单\.docx/);
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('#chatStream .case-file').evaluateAll((cards) => cards.every((card) => card.getBoundingClientRect().height <= card.parentElement.clientHeight)), true);
      await page.screenshot({ path: path.join(root, `previews/unified-files-${width}.png`) });
    }
    assert.deepEqual(errors, []);
    console.log('PASS: 20 real PDF/Word/Excel files, one main-Agent report, original SAM values, shared cards/icons, upload restrictions, resource formats, migration, drafts and responsive layouts.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
