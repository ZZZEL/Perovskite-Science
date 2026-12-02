const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

// All numbers and files below are isolated test fixtures, never Demo seed data.
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const downloadText = async (download) => {
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8');
  };
  try {
    await page.goto(url + '#scheme/PSC-001');
    assert.deepEqual(await page.locator('.scheme-detail h2').allTextContents(), ['器件方案信息', '结构与组成', '定量结果', '关联分析产物']);
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 0);
    assert.equal(await page.locator('#schemeArtifacts [data-artifact-id]').count(), 0);
    assert.doesNotMatch(await page.locator('.scheme-detail').innerText(), /组分稳定性分析|界面稳定性分析|24\.1|500 h|定义状态|更新时间/);
    const original = await page.evaluate(() => PVKDesignLibrary.get('PSC-001'));
    await page.evaluate((item) => {
      item.description = '用户手工备注';
      item.results = [
        { id: 'device-example', sourceType: 'example', object: { type: 'whole' }, metrics: [{ label: 'PCE', value: 24.1 }] },
        { id: 'composition-review', sourceType: 'example', conclusion: '旧占位总结' },
        { id: 'manual-zero', title: '测试实测记录', sourceType: 'measurement', object: { type: 'whole' }, structureSnapshot: item.layers,
          metrics: [{ key: 'F4', label: '稳定性 F₄', value: 0 }], conditions: '测试条件', method: '测试方法', recordedAt: '2026-11-24', conclusion: '禁止显示的 LLM 总结', citations: [{ referenceId: 'fixture-reference', location: '表 1' }] },
        { id: 'dataset-run', title: '测试批量拟合', scope: 'dataset', sourceType: 'calculation', object: { type: 'layer', layerId: 'perovskite' }, structureSnapshot: item.layers,
          metrics: [{ key: 'r2_test', value: 0.8 }, { key: 'mae_test', value: 0.1 }, { key: 'F4', value: 0.7 }],
          chart: { xLabel: '测试输入', yLabel: '测试输出', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }, conclusion: '禁止显示的拟合解释' },
        { id: 'text-only', object: { type: 'whole' }, sourceType: 'manual', conclusion: '禁止显示的纯文字建议' },
        { id: 'unmapped-prediction', object: { type: 'whole' }, sourceType: 'calculation', metrics: [{ key: 'F4', value: 0.123 }] },
        { id: 'related-device', object: { type: 'whole' }, sourceType: 'literature', match: 'related', metrics: [{ key: 'F4', value: 0.456 }] }
      ];
      item.references = [
        { id: 'device-example-data', example: true, title: '旧示例资料' },
        { id: 'fixture-reference', title: '测试原始资料', kind: '数据集', filename: 'fixture-reference.txt', content: '表 1：测试数据来源' }
      ];
      localStorage.setItem('pvk.design-schemes.v1', JSON.stringify({ version: 1, nextNumber: 4, schemes: [item] }));
    }, original);
    await page.reload();
    assert.equal(await page.locator('#schemeSummaryContent .scheme-description-text').innerText(), '用户手工备注');
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 1);
    assert.equal(await page.locator('#schemeResearch .type-metric').innerText(), '0');
    assert.doesNotMatch(await page.locator('.scheme-detail').innerText(), /禁止显示|旧示例|旧占位|24\.1|0\.123|0\.456|r2_test|mae_test/);
    assert.equal(await page.locator('#schemeArtifacts tr[data-artifact-id]').count(), 1);
    assert.equal(await page.evaluate(() => PVKDesignLibrary.get('PSC-001').results.some((row) => row.id === 'device-example')), false);
    assert.equal(await page.evaluate(() => PVKDesignLibrary.get('PSC-001').references.length), 1);

    const checks = await page.evaluate(() => {
      const library = PVKDesignLibrary;
      const base = { id: 'row-prediction', title: '测试逐行预测', sourceType: 'calculation', object: { type: 'layer', layerId: 'perovskite' }, metrics: [{ key: 'F4', label: '稳定性 F₄', value: 0.25 }, { key: 'r2_test', value: 0.9 }], recordedAt: '2026-11-24', conclusion: '禁止写入的解释' };
      return [
        library.saveQuantitativeResult('PSC-001', base),
        library.saveQuantitativeResult('PSC-001', { ...base, inputRow: {}, scope: 'object' }),
        library.saveQuantitativeResult('PSC-001', { ...base, inputRow: { Cs: 0.08 }, scope: 'dataset' }),
        library.saveQuantitativeResult('PSC-001', { ...base, object: null, inputRow: { Cs: 0.08 } }),
        library.saveQuantitativeResult('PSC-001', { ...base, inputRow: { Cs: 0.08 }, citations: [{ referenceId: 'fixture-reference', location: '表 1' }] }),
        library.saveAnalysisArtifact('PSC-001', {
          id: 'fixture-artifact', title: '测试分析产物', type: 'relation-curve', object: { type: 'layer', layerId: 'perovskite' }, sourceType: 'calculation', recordedAt: '2026-11-24',
          columns: ['测试输入', '测试输出'], rows: [[0, 0], [1, 1]], files: [{ filename: 'fixture.csv', content: 'x,y\n0,0\n1,1\n' }, { filename: 'unavailable.png', path: 'results/unavailable.png' }],
          modelInfo: { modelName: 'fixture-model', nSamples: 2, targetColumn: 'fixture-target', metrics: { r2_test: 0.8, mae_test: 0.1 } },
          conclusion: '禁止保存的产物解释', citations: [{ referenceId: 'fixture-reference', location: '表 1' }]
        })
      ];
    });
    assert.deepEqual(checks, [false, false, false, false, true, true]);
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 2);
    assert.doesNotMatch(await page.locator('#schemeResearch').innerText(), /r2_test|mae_test|fixture-model|禁止/);
    assert.equal(await page.evaluate(() => PVKDesignLibrary.getQuantitativeResults('PSC-001').some((row) => 'conclusion' in row)), false);
    assert.equal(await page.evaluate(() => PVKDesignLibrary.getAnalysisArtifacts('PSC-001').some((row) => 'conclusion' in row)), false);
    assert.equal(await page.evaluate(() => PVKDesignLibrary.getResearchRecords('PSC-001').some((row) => 'conclusion' in row || 'r2_test' in row.metrics)), false);

    await page.locator('#schemeArtifacts button[data-scheme-action="view-artifact"][data-artifact-id="fixture-artifact"]').first().click();
    assert.match(await page.locator('#schemeEvidenceBody').innerText(), /fixture-model|r2_test/);
    assert.doesNotMatch(await page.locator('#schemeEvidenceBody').innerText(), /禁止/);
    assert.equal(await page.locator('[data-scheme-action="preview-artifact-file"][data-file-id="1"]').isDisabled(), true);
    assert.equal(await page.locator('[data-scheme-action="download-artifact-file"][data-file-id="1"]').isDisabled(), true);
    const fileDownload = page.waitForEvent('download');
    await page.locator('[data-scheme-action="download-artifact-file"][data-file-id="0"]').click();
    const file = await fileDownload;
    assert.equal(file.suggestedFilename(), 'fixture.csv');
    assert.equal(await downloadText(file), 'x,y\n0,0\n1,1\n');
    await page.locator('[data-scheme-action="preview-artifact-file"][data-file-id="0"]').click();
    assert.match(await page.locator('#schemeEvidenceBody pre').innerText(), /x,y/);
    await page.locator('[data-scheme-action="close-evidence"]').click();
    await page.locator('#schemeArtifacts button[data-scheme-action="view-artifact"][data-artifact-id="fixture-artifact"]').first().click();
    assert.equal(await page.locator('#schemeEvidenceTitle').innerText(), '测试分析产物');
    await page.locator('#schemeEvidenceBody [data-scheme-reference="fixture-reference"]').click();
    assert.equal(await page.locator('#schemeEvidenceTitle').innerText(), '测试原始资料');
    await page.locator('[data-scheme-action="close-evidence"]').click();

    await page.locator('#schemeResearch [data-scheme-experiment="experiment-plan"]').click();
    await page.locator('#schemeExperimentForm [name="sample"]').fill('FIXTURE-SAMPLE');
    await page.locator('#schemeExperimentForm [name="method"]').fill('测试计划');
    await page.locator('#schemeExperimentForm [type="submit"]').click();
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 2);
    await page.locator('[data-scheme-action="view-plans"]').click();
    await page.locator('#schemeEvidenceBody [data-scheme-experiment="measurement"]').click();
    assert.equal(await page.locator('#schemeEvidenceDialog').isVisible(), false);
    await page.locator('#schemeExperimentForm [name="stability"]').fill('20');
    await page.locator('#schemeExperimentForm [type="submit"]').click();
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 3);
    const exported = page.waitForEvent('download');
    await page.locator('.scheme-detail header [data-scheme-action="export"]').click();
    const payload = JSON.parse(await downloadText(await exported));
    assert.equal(payload.research.results.length, 3);
    assert.equal(payload.research.analysisArtifacts.length, 2);
    assert.doesNotMatch(JSON.stringify(payload), /禁止|旧占位|旧示例/);
    assert.equal(payload.research.results.some((row) => row.metrics.some((metric) => metric.key === 'r2_test')), false);
    await page.reload();
    assert.equal(await page.locator('#schemeResearch .scheme-result').count(), 3);
    assert.equal(await page.locator('#schemeArtifacts tr[data-artifact-id]').count(), 2);
    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        document.getAnimations().filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime)).forEach((animation) => animation.finish());
        await new Promise(requestAnimationFrame);
      });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `page overflow at ${width}`);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: empty archive, precise legacy migration, object-scoped numbers, mapped prediction rows, separate batch artifacts/model metrics, file preview/download, citations, plans versus measurements, export and persistence.');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
