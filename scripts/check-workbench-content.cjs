const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const check = async (name, bounded = false) => {
      const result = await page.locator('#workbenchPane').evaluate(pane => {
        const css = getComputedStyle(pane), rect = pane.getBoundingClientRect();
        const panel = pane.querySelector(':scope > [data-workbench-panel].active') || pane.querySelector(':scope > #workbenchEmpty:not([hidden])');
        const bounds = panel.getBoundingClientRect();
        const header = pane.parentElement.querySelector(':scope > .report-preview-header');
        const body = panel.querySelector('.resource-preview-body');
        return { padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft],
          offset: [bounds.top - rect.top + pane.scrollTop, bounds.left - rect.left],
          right: rect.right - bounds.right, bottom: rect.bottom - bounds.bottom,
          overflowX: pane.scrollWidth > pane.clientWidth + 1,
          previewAligned: !header || !body || Math.abs(header.getBoundingClientRect().left + parseFloat(getComputedStyle(header).paddingLeft) - body.getBoundingClientRect().left) < 1
            && Math.abs(header.getBoundingClientRect().right - parseFloat(getComputedStyle(header).paddingRight) - body.getBoundingClientRect().right) < 1,
          previewBodyPadding: body ? getComputedStyle(body).padding : '0px' };
      });
      assert.deepEqual(result.padding, ['16px', '16px', '16px', '16px'], name + ': one shared content inset');
      result.offset.forEach(value => assert.ok(Math.abs(value - 16) < 1, name + ': content starts at the inset'));
      assert.ok(Math.abs(result.right - 16) < 1, name + ': content ends at the inset');
      if (bounded) assert.ok(Math.abs(result.bottom - 16) < 1, name + ': content fits the padded height');
      assert.equal(result.overflowX, false, name + ': no horizontal overflow');
      assert.equal(result.previewAligned, true, name + ': preview header and body align');
      assert.equal(result.previewBodyPadding, '0px', name + ': preview does not duplicate the pane inset');
      console.log('PASS: ' + name);
    };
    await page.goto(url + '#conversation/interface', { waitUntil: 'domcontentloaded' });
    await page.locator('#tab-interface').click();
    await page.waitForFunction(() => document.querySelector('#researchInterface.iw-layout')?.dataset.iwLayout === 'stacked');
    await check('stacked structure', true);
    await page.setViewportSize({ width: 1920, height: 720 });
    await page.waitForFunction(() => document.querySelector('#researchInterface.iw-layout')?.dataset.iwLayout === 'side-by-side');
    await check('side-by-side structure', true);
    await page.locator('.case-file .kb-mf-open:visible').first().click();
    await page.locator('.resource-preview-panel.active').waitFor();
    await check('file preview', true);
    await page.goto(url + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    await page.locator('#tab-composition').click();
    await check('composition');
    await page.goto(url + '#conversation/knowledge', { waitUntil: 'domcontentloaded' });
    await page.locator('#workbenchEmpty').waitFor();
    await check('five-layer empty state', true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
