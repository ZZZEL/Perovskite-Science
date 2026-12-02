const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      if (localStorage.getItem('pvk.conversations.v1')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify({version: 1, demoCatalogVersion: 5, sessions: [
        { id: 'composition-run-20261124', title: '组分分析 · 真实测试', messages: [{role: 'assistant', text: '原存档'}], draft: '保留研究草稿', layers: [], tab: 'composition', researchProcess: { composition: [{id: 'composition-run-20261124', analysis: {samples: 15}, artifacts: []}] } },
        { id: 'other', title: '其他研究', messages: [], layers: [], draft: '另一个草稿' }
      ]}));
    });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/composition-run-20261124', {waitUntil: 'domcontentloaded'});
    const panel = page.locator('#researchComposition');
    await panel.getByText('高斯过程回归（GPR）', {exact: true}).waitFor();
    const text = await panel.innerText();
    for (const item of ['钙钛矿吸光层', 'Cs · FA · MA · Other', 'Cs · MA · Other', '稳定性（F_4）', '全样本拟合散点图', 'Cs 一维扫描图']) assert.ok(text.includes(item), item);
    assert.deepEqual(await panel.locator('.composition-info dt').allTextContents(), ['材料层', '组分', '模型', '建模特征', '预测目标']);
    assert.equal(await panel.locator('.composition-info').count(), 1);
    assert.equal(await panel.locator('.panel-surface').count(), 0);
    assert.equal(await panel.locator('.composition-info img').count(), 0);
    assert.doesNotMatch(text, /本次指定|未注明|请求模型|组分构成|本次建模|比例处理|推荐配比|本次未给出|分析概况|结果可信度|候选配比选择|原始输出与报告|查看数据处理|查看来源|Cs8|50|0.902|超时/);
    assert.equal(await panel.locator('img').count(), 2);
    assert.equal(await panel.locator('svg, table, select, button, details').count(), 0);
    const images = panel.locator('img');
    for (let i = 0; i < 2; i++) {
      await images.nth(i).scrollIntoViewIfNeeded();
      await images.nth(i).evaluate((image) => image.decode());
    }
    const fileNames = ['composition_fit_20261124T064854.png', 'composition_feature_20261124T064854.png'];
    for (const file of fileNames) {
      const a = fs.readFileSync(path.join(root, 'assets/case-data/composition-run', file));
      const b = fs.readFileSync(path.join(root, '../perovskite-agents_v207.12_Intern_S2_Colleague_Prompts/results/composition_standalone_20261124T064854/results', file));
      const hash = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
      assert.equal(hash(a), hash(b), 'Display the unmodified original PNG');
    }
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')));
    const archive = state.sessions.find((session) => session.id === 'composition-run-20261124');
    assert.equal(archive.draft, '保留研究草稿');
    assert.equal(archive.messages[0].text, '原存档');
    assert.equal(state.sessions.find((session) => session.id === 'other').draft, '另一个草稿');
    await page.reload({waitUntil: 'domcontentloaded'});
    await panel.getByText('Cs 一维扫描图', {exact: true}).waitFor();
    assert.equal(await panel.locator('img').count(), 2);
    for (let i = 0; i < 2; i++) await images.nth(i).evaluate((image) => image.decode());
    await page.screenshot({ path: path.join(root, 'previews/composition-real-run.png'), animations: 'disabled' });
    for (const width of [768, 375]) {
      await page.setViewportSize({width, height: 1000});
      for (let i = 0; i < 2; i++) {
        await images.nth(i).scrollIntoViewIfNeeded();
        const bounds = await images.nth(i).boundingBox();
        assert.ok(bounds.width > 0 && bounds.width <= width);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    }
    await panel.screenshot({ path: path.join(root, 'previews/composition-real-run-mobile.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: flat five-row parameter list, and two byte-identical original images; archive migration preserves messages and drafts; reload and responsive layout.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
