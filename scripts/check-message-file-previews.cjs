const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    const desktop = !!process.env.PVK_DESKTOP_ONLY;
    const page = await browser.newPage({ viewport: { width: desktop ? 1920 : 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/stability');
    await page.locator('#kbMineList[aria-busy="false"]').waitFor({ state: 'attached' });
    const waitLayout = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const strips = page.locator('#chatStream .is-user .case-files');
    for (const width of (desktop ? [1920, 2560] : [1788, 1280, 768, 375, 320])) {
      await page.setViewportSize({ width, height: 1000 }); await waitLayout();
      await page.waitForFunction(() => [...document.querySelectorAll('#chatStream .is-user .case-files')].every(strip => Math.abs(strip.getBoundingClientRect().width - strip.nextElementSibling.getBoundingClientRect().width) <= 1));
      assert.equal(await strips.evaluateAll(items => items.every(strip => {
        const a = strip.getBoundingClientRect(), b = strip.nextElementSibling.getBoundingClientRect();
        const first = strip.firstElementChild.getBoundingClientRect();
        return Math.abs(a.right - b.right) <= 1 && a.width <= b.width + 1 && Math.abs(first.left - a.left) <= 1;
      })), true, `${width}: overflowing file strips cap at the actual right bubble and start on the left`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.setViewportSize({ width: desktop ? 1920 : 1440, height: 1000 });
    // A short group is right-aligned; overflow keeps the original first file visible.
    await strips.first().evaluate(strip => { while (strip.children.length > 1) strip.lastElementChild.remove(); });
    await waitLayout();
    assert.equal(await strips.first().evaluate(strip => Math.abs(strip.firstElementChild.getBoundingClientRect().right - strip.nextElementSibling.getBoundingClientRect().right) <= 1), true);
    await page.reload();
    for (const name of ['science_aef1620_sm_excerpts.pdf', 'perovskite_devices.xlsx', '稳定性测试要求.docx']) {
      const card = page.locator('#chatStream .case-file').filter({ has: page.locator(`[data-device-file="${name}"]`) });
      await card.locator('.kb-mf-fmt').click();
      assert.equal(await page.locator('.report-preview-name:visible').textContent(), name);
      assert.equal(await page.locator('dialog[open]').count(), 0);
      await card.locator('.kb-mf-size').click();
      assert.equal(await page.locator('.workbench-tab.active').textContent(), name);
    }
    const tabCount = await page.locator('[data-resource-preview-session]').count();
    const card = page.locator('#chatStream .case-file').filter({ has: page.locator('[data-device-file="稳定性测试要求.docx"]') });
    await card.focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('[data-resource-preview-session]').count(), tabCount, 'Keyboard preview reuses the same file tab');
    await page.reload();
    assert.equal(await page.locator('.workbench-tab.active').textContent(), '稳定性测试要求.docx', 'Selection survives reload');
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('[data-resource-preview-session]').count(), 0, 'File preview tabs are scoped to the session');
    await page.locator('[data-task="stability"]').click();
    assert.equal(await page.locator('.report-preview-name:visible').textContent(), '稳定性测试要求.docx');
    await page.screenshot({ path: path.join(root, 'previews/message-file-workbench.png') });
    // Real user uploads use their own binary content, not a bundled file with a matching name.
    await page.locator('#newTaskBtn').click();
    await page.locator('#homeInput').fill('请查看这两份本地附件。'); await page.locator('#homeSendBtn').click();
    await page.locator('#attachBtn').click();
    await page.locator('#researchFiles').setInputFiles([
      { name: '上传的记录.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: fs.readFileSync(path.join(root, 'assets/case-data/research-demo/SAM.xlsx')) },
      { name: '上传的说明.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: fs.readFileSync(path.join(root, 'assets/case-data/device-demo/稳定性测试要求.docx')) }
    ]);
    await page.locator('#chatFiles .case-file').last().waitFor();
    await page.locator('#sendBtn').click();
    const uploaded = page.locator('#chatStream .case-file').filter({ hasText: '上传的记录.xlsx' });
    await uploaded.locator('.kb-mf-fmt').click();
    await page.locator('.resource-preview-panel.active table').waitFor();
    assert.match(await page.locator('.resource-preview-panel.active table').innerText(), /0.0769517762922266/);
    await page.locator('#chatStream .case-file').filter({ hasText: '上传的说明.docx' }).locator('.kb-mf-size').click();
    await page.locator('.resource-preview-panel.active .kb-preview-text').waitFor();
    assert.ok((await page.locator('.resource-preview-panel.active .kb-preview-text').innerText()).length > 30);
    await page.reload();
    assert.equal(await page.locator('.report-preview-name:visible').textContent(), '上传的说明.docx');
    await page.locator('.resource-preview-panel.active .kb-preview-text').waitFor();
    assert.deepEqual(errors, []);
    console.log(`PASS: message-width caps, right alignment, left-start overflow, whole-card/keyboard previews, session isolation, reload and local Office upload contents at ${desktop ? '1920/2560' : 'desktop/mobile'} widths.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
