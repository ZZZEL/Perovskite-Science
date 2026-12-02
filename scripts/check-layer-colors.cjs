const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  try {
    await page.goto(url + '#conversation/interface', { waitUntil: 'domcontentloaded' });
    await page.locator('#tab-interface').click();
    const categories = ['metal', 'electron', 'perovskite', 'hole', 'transparent', 'other'];
    const labels = ['金属电极', '电子传输层', '钙钛矿吸光层', '空穴传输层', '透明电极', '其他'];
    assert.deepEqual(await page.evaluate(() => PVKLayerTypes.types.map(type => type.label)), labels);
    assert.deepEqual(await page.locator('.iw-layer').evaluateAll(nodes => nodes.map(node => node.dataset.layerCategory)),
      ['metal', 'electron', 'electron', 'perovskite', 'other', 'hole', 'transparent']);
    assert.equal(await page.locator('[data-iw-pick="layer-2"]').getAttribute('class'), 'iw-layer iw-thickness-thin');
    assert.equal(await page.locator('[data-iw-pick="layer-2"] .muted').innerText(), '其他');
    const saved = await page.evaluate(() => {
      const layers = [
        { material: 'Au', role: 'Metal Electrode' }, { material: 'C₆₀', role: 'ETL' },
        { material: 'FA₀.₉₂Cs₀.₀₈PbI₃', role: '吸光层' }, { material: 'NiOx', role: 'HTL' },
        { material: 'FTO', role: 'TCO' }, { material: '2PACz', role: '界面修饰层', kind: 'interlayer' }
      ];
      const original = JSON.stringify(layers);
      const normalized = layers.map(PVKLayerTypes.normalize);
      PVKInterfaceWorkbench.render(document.querySelector('#researchInterface'), [{ id: 'six-categories', scope: 'complete', layers }], { id: 'six-colors' });
      return { roles: normalized.map(layer => layer.role), sourceRole: normalized[5].sourceRole, unchanged: original === JSON.stringify(layers) };
    });
    assert.deepEqual(saved.roles, labels);
    assert.equal(saved.sourceRole, '界面修饰层');
    assert.ok(saved.unchanged, 'Legacy source data is preserved while presentation is normalized');
    const colors = await page.locator('.iw-layer').evaluateAll(nodes => nodes.map(node => {
      const style = selector => getComputedStyle(node.querySelector(selector));
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d');
      const rgb = color => { context.fillStyle = color; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const luminance = color => rgb(color).map(value => { const c = value / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
      const contrast = (a, b) => { const l = [luminance(a), luminance(b)].sort((x, y) => y - x); return (l[0] + .05) / (l[1] + .05); };
      const face = style('.iw-face-end').stopColor;
      return { category: node.dataset.layerCategory, face: rgb(face).join(','), side: style('.iw-side-end').stopColor,
        minContrast: Math.min(contrast(style('strong').color, face), contrast(style('.muted').color, face), contrast(style('.iw-layer-number').color, face)) };
    }));
    assert.equal(new Set(colors.map(color => color.face)).size, 6, 'Every function has a distinct front-face color');
    assert.ok(colors.every(color => color.minContrast >= 4.5), 'All labels retain readable contrast: ' + JSON.stringify(colors));
    await page.locator('#researchInterface').screenshot({ path: path.resolve(__dirname, '../previews/interface-six-colors.png') });
    await page.goto(url + '#home-v2', { waitUntil: 'domcontentloaded' });
    const homepage = await page.locator('.intro-device-layer').evaluateAll(nodes => nodes.map(node => ({
      category: node.dataset.layerCategory,
      side: getComputedStyle(node.querySelector('.intro-layer-side')).fill
    })));
    for (const layer of homepage) assert.equal(layer.side, colors.find(color => color.category === layer.category).side, 'Homepage and workbench share category colors');
    // Saving without an arbitrary per-layer color must survive reload.
    const history = await page.evaluate(() => {
      const key = 'pvk.conversations.v1', saved = JSON.parse(localStorage.getItem(key));
      saved.sessions.push({ id: 'six-color-history', title: '分类历史保留', messages: [], files: [], layers: [{ id: 'one', material: 'Au', role: '金属电极' }] });
      return saved;
    });
    await page.addInitScript(saved => localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved)), history);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-task="six-color-history"]').waitFor({ state: 'attached', timeout: 5000 });
    assert.deepEqual(errors, []);
    console.log('PASS: six categories, legacy aliases, source preservation, shared homepage/workbench colors, label contrast, and color-free history reload.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
