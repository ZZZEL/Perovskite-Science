const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const sample = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../assets/case-data/recipe-structure-20261126.json'), 'utf8'));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 960 }, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const state = () => page.evaluate(() => PVKWorkbenchContext.get());
  const adopt = (index = 0) => page.locator('[data-adopt-recipe]:not(:disabled)').nth(index).click();
  const receive = (payload, legacyPaired = false) => page.evaluate(({ payload, legacyPaired }) => PVKWorkbenchContext.receiveRecipeCandidates(payload, { legacyPaired }), { payload, legacyPaired });
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('#startCompleteCase').click(); await page.locator('#homeSendBtn').click();
    assert.equal((await state()).recipeSelection.status, 'pending');
    assert.equal((await state()).layers.length, 0);
    assert.equal(await page.locator('#tab-interface').isHidden(), true);
    assert.equal(await page.locator('[data-iw-pick]').count(), 0);
    assert.equal(await page.locator('.recipe-option').count(), 2);
    const selectionFiles = () => page.locator('.assistant-row:has(.recipe-confirmation) .device-demo-message-artifacts .case-file');
    assert.equal(await selectionFiles().count(), 0, 'The demo recipe-selection reply has no document outputs');
    assert.equal(await page.locator('#chatStream .user-row .case-file').count(), 3, 'The original user attachments remain available');
    assert.equal(await page.locator('.recipe-option.is-selected').count(), 0);
    assert.equal(await page.locator('[data-adopt-recipe]:not(:disabled)').count(), 2);
    assert.deepEqual(await page.locator('[data-adopt-recipe]').allTextContents(), ['使用配方A', '使用配方B']);
    const borders = () => page.locator('.recipe-option').evaluateAll(cards => cards.map(card => getComputedStyle(card).borderColor));
    const neutralBorders = await borders();
    const primary = await page.evaluate(() => {
      const probe = document.createElement('span'); probe.style.color = 'var(--primary)'; document.body.append(probe);
      const color = getComputedStyle(probe).color; probe.remove(); return color;
    });
    const sizes = () => page.locator('.recipe-option').evaluateAll(cards => cards.map(card => ({ width: card.getBoundingClientRect().width, height: card.getBoundingClientRect().height })));
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const neutralSizes = await sizes();
    await page.locator('[data-adopt-recipe]').first().hover();
    await settle();
    assert.deepEqual(await borders(), [primary, neutralBorders[1]], 'Only the corresponding button highlights its card');
    assert.deepEqual(await sizes(), neutralSizes, 'Border feedback never changes card geometry');
    await page.mouse.move(0, 0);
    await settle();
    assert.deepEqual(await borders(), neutralBorders, 'Unselected border returns to neutral on pointer exit');
    await page.locator('[data-adopt-recipe]').first().focus();
    await page.keyboard.press('Tab');
    await settle();
    assert.deepEqual(await borders(), [neutralBorders[0], primary], 'Keyboard focus highlights the corresponding card');
    await page.locator('[data-adopt-recipe]').last().blur();
    const id = (await state()).id;
    const legacyDemo = await page.evaluate((id) => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      const session = saved.sessions.find(entry => entry.id === id);
      delete session.recipeSelection.demoVersion;
      session.recipeSelection.candidates[0].layers.splice(3, 0, {id:'old-lower',material:'Al₂O₃',role:'界面处理'});
      session.recipeSelection.candidates[0].layers.splice(5, 0, {id:'old-upper',material:'Al₂O₃',role:'界面处理'});
      session.draft = '保留迁移草稿'; session.draftParts = [{text:session.draft}];
      saved.demoCatalogVersion = 14;
      return saved;
    }, id);
    await page.addInitScript(saved => {
      if (sessionStorage.getItem('test-seven-layer-migration')) return;
      localStorage.setItem('pvk.conversations.v1',JSON.stringify(saved));
      sessionStorage.setItem('test-seven-layer-migration','seeded');
    },legacyDemo);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('[data-task="knowledge"]').click();
    await page.locator(`[data-task="${id}"]`).click();
    assert.equal((await state()).recipeSelection.candidates.every(candidate => candidate.layers.length === 7),true,'Legacy demo candidates upgrade to seven materials');
    assert.equal((await state()).layers.length,0,'Migration never confirms a pending recipe');
    assert.equal(await page.evaluate(id => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(session=>session.id===id).previousDemoRecipeSelection.candidates[0].layers.length,id),9,'The old demo candidate remains in its snapshot');
    assert.equal(await page.locator('#chatInput').innerText(),'保留迁移草稿');
    await page.locator('#chatInput').fill('');

    await page.locator('.recipe-layers').last().click();
    assert.equal((await state()).recipeSelection.selectedId, null);
    assert.equal((await state()).layers.length, 0, 'Material clicks cannot adopt a recipe');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.recipe-option.is-selected').count(), 0);
    assert.equal((await state()).layers.length, 0, 'Reload must not adopt a recipe');
    assert.equal(await selectionFiles().count(), 0, 'Saved pending demo selections also omit document outputs');
    await page.locator('[data-task="knowledge"]').click();
    assert.equal((await state()).recipeSelection, null);
    await page.locator(`[data-task="${id}"]`).click();
    assert.equal((await state()).recipeSelection.status, 'pending');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/recipe-confirmation.png'), fullPage: true });
    await adopt(1);
    assert.equal((await state()).recipeSelection.status, 'confirmed');
    assert.equal((await state()).recipeSelection.confirmedId, 'demo-no-interlayer');
    assert.equal((await state()).layers.length, 7);
    assert.ok((await state()).layers.every((layer) => layer.material !== 'Al₂O₃'));
    assert.equal(await page.locator('#tab-interface').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 7);
    assert.equal(await page.locator('[data-adopt-recipe]:not(:disabled)').count(), 0);
    assert.equal(await page.locator('[data-adopt-recipe]').count(), 0, 'Confirmation removes both adoption buttons');
    assert.equal(await page.locator('.recipe-adopted').count(), 1, 'Only the chosen recipe has a confirmation icon');
    assert.match(await page.locator('.recipe-candidate').nth(1).locator('.recipe-adopted').getAttribute('aria-label'), /^已使用配方B：/);
    assert.equal(await page.locator('.recipe-adopted [data-icon="check"]').count(), 1);
    assert.equal(await page.locator('.recipe-option.is-selected').count(), 0);
    await page.mouse.move(0, 0);
    assert.deepEqual(await borders(), [neutralBorders[0], primary], 'The confirmed card retains the primary border after pointer exit');
    const users = await page.locator('#chatStream .is-user').count();
    await page.locator('.recipe-confirmation').evaluate((form) => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    assert.equal(await page.locator('#chatStream .is-user').count(), users, 'Confirmation is committed once');
    await page.locator('[data-iw-analyze-composition]').click();
    assert.equal((await state()).layerCompositionRuns.length, 1);
    assert.ok((await state()).layerCompositionRuns[0].target.sequence.every((material) => material !== 'Al₂O₃'));
    await page.locator('#sendBtn').click();
    assert.equal((await state()).caseStudy.cursor, 2);
    assert.equal(await page.locator('[data-device-report]').count(), 0, 'A different recipe must not inherit the original case report');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal((await state()).layers.length, 7);
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 7);
    assert.match(await page.locator('.recipe-adopted').getAttribute('aria-label'), /^已使用配方B：/);
    assert.equal(await page.locator('[data-adopt-recipe]').count(), 0, 'Reload preserves the confirmed icon state');
    assert.deepEqual(await borders(), [neutralBorders[0], primary], 'Reload preserves the confirmed card border');
    assert.equal(await selectionFiles().count(), 0, 'Confirmation and reload do not restore a document under the selection step');

    // Actual agent snapshot: explicit first/second pairing, not a Cartesian product.
    assert.equal(await receive(sample, true), true);
    assert.equal((await state()).layers.length, 0);
    const selection = (await state()).recipeSelection;
    assert.equal(selection.status, 'pending', 'Upstream confirmed/final flags do not constitute user approval');
    assert.equal(selection.sourcePayload.phase, 'confirmed');
    assert.deepEqual(selection.candidates[0].layers.map((layer) => layer.material), ['ITO', 'PEDOT:PSS', 'Cs0.01(FA0.97MA0.03)0.99Pb(I0.97Br0.03)3', 'C60/SnO2 bilayer', 'Ag']);
    assert.deepEqual(selection.candidates[1].layers.map((layer) => layer.material), ['FTO', 'pBTTz', 'Cs0.025MA0.075FA0.90PbI3', 'PCBM', 'Au']);
    assert.equal(selection.candidates.length, 2);
    await page.locator('.recipe-confirmation').last().screenshot({ path: path.resolve(__dirname, '../previews/recipe-confirmation-agent-json.png') });
    assert.ok(selection.candidates.every((candidate) => candidate.layers.every((layer) => !Object.hasOwn(layer, 'quantitative_result'))), 'A shared legacy fit must not be attributed to each selected candidate');
    await adopt();
    assert.equal((await state()).layers.length, 5);
    assert.equal((await state()).layers[3].material, 'C60/SnO2 bilayer');
    const raw = await page.locator('#researchInterface').innerText();
    assert.doesNotMatch(raw, /pBTTz|PCBM|Cs0.025/);
    assert.equal(await page.locator('#researchInterface .iw-layer').count(), 5);
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal((await state()).layers[0].material, 'ITO');

    // Future format: independent objects, unequal layer counts, explicit direction.
    const independent = { revision: 3, recipes: [
      { id: 'a', title: '完整配方 A', layerOrder: 'substrate_to_electrode', layers: [{ material: 'ITO', role: 'TCO' }, { material: '<candidate & material>', role: 'HTL' }, { material: 'Ag', role: 'Metal Electrode' }] },
      { id: 'b', title: '完整配方 B', layerOrder: 'electrode_to_substrate', layers: [{ material: 'Au', role: 'Metal Electrode' }, { material: 'FTO', role: 'TCO' }] }
    ] };
    await receive(independent);
    const before = JSON.stringify((await state()).recipeSelection);
    const rejected = await page.evaluate(() => {
      try { PVKWorkbenchContext.receiveRecipeCandidates({ recipes: [{ id: 'invalid', layerOrder: 'substrate_to_electrode', layers: [{ role: 'TCO', material: 'ITO, FTO' }] }] }); return false; }
      catch (_) { return true; }
    });
    assert.ok(rejected);
    assert.equal(JSON.stringify((await state()).recipeSelection), before, 'Invalid payloads leave the current selection intact');
    assert.match(await page.locator('.recipe-option').allTextContents().then((entries) => entries.join(' ')), /<candidate & material>/);
    assert.equal(await page.locator('.recipe-option candidate').count(), 0);
    await page.locator('[data-adopt-recipe]:not(:disabled)').first().focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.value), 'b');
    await page.keyboard.press('Enter');
    assert.deepEqual((await state()).layers.map((layer) => layer.material), ['FTO', 'Au']);
    await receive(independent);
    await receive(independent);
    assert.equal(await page.locator('[data-adopt-recipe]:not(:disabled)').count(), 2, 'Only the latest candidates remain actionable');
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(await page.locator('.recipe-confirmation').last().evaluate((card) => card.scrollWidth <= card.clientWidth + 1), 'Card reflows without horizontal overflow');
    }
    await page.setViewportSize({ width: 1920, height: 1000 });
    await page.locator('.recipe-confirmation').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.resolve(__dirname, '../previews/recipe-confirmation-wide.png'), fullPage: true });
    assert.deepEqual(errors, []);
    console.log('PASS: whole-recipe confirmation, no early structure, paired legacy JSON, independent future objects, selected-only publication, repeat-submit guard, keyboard, persistence, isolation and responsive cards.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
