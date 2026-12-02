const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const sizes = [[1280, 720], [1280, 580], [1280, 480], [1440, 900], [1441, 900], [1920, 1080],
  [1101, 580], [1024, 600], [800, 600], [812, 375], [375, 667], [320, 568]];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const noOverflow = async label => {
      await settle();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${label}: document fits width`);
    };
    const fitsViewport = async (locator, label) => {
      const box = await locator.boundingBox();
      const { width, height } = page.viewportSize();
      assert.ok(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, `${label}: ${JSON.stringify(box)}`);
    };
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      let homeComposer;
      for (const route of ['home', 'resources', 'conversation/stability', 'conversation/interface', 'conversation/knowledge']) {
        await page.goto(url + '#' + route);
        if (route === 'resources') await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false');
        await noOverflow(`${width}x${height} ${route}`);
        if (route === 'home' || route.startsWith('conversation/')) {
          const composer = await page.locator(route === 'home' ? '#homeInput' : '#chatInput').evaluate(editor => {
            const box = editor.closest('.cmdbox');
            const css = getComputedStyle(editor);
            return {
              sizing: { height: parseFloat(css.height), min: parseFloat(css.minHeight), max: parseFloat(css.maxHeight), line: parseFloat(css.lineHeight), font: css.fontSize },
              typography: [css.fontFamily, css.fontWeight, css.color],
              toolbar: box.querySelector('.cmd-tools').innerHTML.replace(/id="[^"]*"|aria-label="[^"]*"| disabled=""/g, ''),
              actions: [...box.querySelectorAll('.cmd-tools button')].map(button => {
                const style = getComputedStyle(button);
                return [style.width, style.height, style.padding, style.borderRadius];
              })
            };
          });
          const { sizing, ...surface } = composer;
          if (route === 'home') {
            homeComposer = surface;
            assert.equal(sizing.font, width > 1440 ? '18px' : '16px', 'Homepage input uses its viewport typography scale');
            assert.equal(sizing.line, 20);
            assert.equal(sizing.min, sizing.line * (width <= 1360 || height <= 720 ? 3 : 4), 'Homepage line capacity follows its font');
            const brand = await page.locator('.view-home .hero-partners').boundingBox();
            const box = await page.locator('#homeForm .cmdbox').boundingBox();
            assert.ok(Math.abs(brand.x - box.x) < 1 && Math.abs(brand.width - box.width) < 1, 'Homepage logos align with both input edges');
          }
          else {
            assert.deepEqual(surface, homeComposer, `${width}x${height} ${route}: reuse the homepage composer surface`);
            assert.equal(sizing.font, width > 1440 ? '16px' : '14px', 'Conversation uses its viewport typography scale');
            assert.equal(sizing.line, 20);
            assert.equal(sizing.min, sizing.line * 2, 'Conversation reserves two input lines');
            assert.equal(sizing.max, sizing.line * 4, 'Conversation caps input at four lines');
            assert.ok(sizing.height >= sizing.min && sizing.height <= sizing.max, 'Draft fits between two and four lines');
          }
        }
        if (route === 'home' && width > 800 && height >= 480) {
          await fitsViewport(page.locator('.hero'), 'Home actions remain visible');
        }
        if (route.startsWith('conversation/')) {
          if (width > 1100) {
            await fitsViewport(page.locator('.conversation-center'), 'Conversation');
            await fitsViewport(page.locator('.work-panel-wrap'), 'Workbench');
            await fitsViewport(page.locator('#sendBtn'), 'Send action');
            assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), true, 'Desktop uses panel scrolling');
          } else {
            assert.ok((await page.locator('.conversation-center').boundingBox()).height <= height, 'Case conversation shrinks to the available height');
          }
          for (const tab of ['composition', 'interface', 'retrieval']) {
            const button = page.locator(`[data-workbench-tab="${tab}"]`);
            if (!await button.isVisible()) continue;
            await button.click();
            await noOverflow(`${width}x${height} ${route} ${tab}`);
            const panel = page.locator('.workbench-panel.active');
            assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, 'Workbench content stays inside its panel');
          }
        }
      }
      await page.goto(url + '#home');
      await page.locator('#sessionSearchBtn').click();
      await fitsViewport(page.locator('#sessionSearchDialog'), 'Search dialog');
      await page.keyboard.press('Escape');
      await page.goto(url + '#resources');
      await page.locator('[data-kb-action="more"]').first().click();
      await page.locator('#kbFileMenu [data-kb-action="preview"]').click();
      await fitsViewport(page.locator('#kbPreview'), 'Resource preview');
      await fitsViewport(page.locator('#kbPreview [data-kb-action="close"]'), 'Preview close');
      await page.keyboard.press('Escape');
    }
    // Persisted divider widths must clamp again when the laptop window shrinks.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url + '#conversation/stability');
    await page.locator('.wp-split').focus();
    await page.keyboard.press('End');
    await page.setViewportSize({ width: 1280, height: 580 });
    await noOverflow('Resized desktop with saved wide panel');
    await fitsViewport(page.locator('#sendBtn'), 'Send action after resize');
    await page.locator('#chatInput').fill('补充研究目标与实验条件\n'.repeat(30));
    await noOverflow('Multiline composer');
    await fitsViewport(page.locator('.view-conversation .cmdbox'), 'Expanded composer');
    await page.locator('.conversation-main > .chat-flow').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await settle();
    assert.equal(await page.locator('.conversation-main').evaluate(el => el.querySelector('#chatStream > :last-child').getBoundingClientRect().bottom <= el.querySelector('.cmdbox').getBoundingClientRect().top), true, 'Last reply can be read above the expanded composer');
    await page.locator('#chatInput').fill('');
    await page.locator('.wp-split').dblclick();
    for (const width of [1024, 375]) {
      await page.setViewportSize({ width, height: 600 });
      await page.goto(url + '#conversation/stability');
      await page.locator('[data-device-report]').last().click();
      const frame = page.locator('.device-demo-preview-panel.active iframe');
      const frameBox = await frame.boundingBox();
      const resultsBox = await page.locator('.workbench-results').boundingBox();
      const availableHeight = resultsBox.y + resultsBox.height - frameBox.y;
      assert.ok(availableHeight > 0 && Math.abs(frameBox.height - availableHeight) < 1, 'Report preview fills the available upper section');
      await noOverflow('Stacked report preview');
    }
    await page.setViewportSize({ width: 1280, height: 580 });
    for (const route of ['home', 'resources', 'conversation/stability']) {
      await page.goto(url + '#' + route);
      if (route === 'resources') await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false');
      await page.screenshot({ path: path.join(root, `previews/responsive-1280-${route.split('/')[0]}.png`), animations: 'disabled' });
    }
    assert.deepEqual(errors, []);
    console.log('PASS: 11 viewport sizes, home, resources, three conversations, all workbench tabs, search and preview dialogs, divider resize and multiline composer.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
