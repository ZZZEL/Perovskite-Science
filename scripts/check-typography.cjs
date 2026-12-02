const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const sizes = process.env.PVK_DESKTOP_ONLY ? [[1920, 900], [2560, 900], [1920, 480]] : [[1280, 780], [1440, 900], [1441, 900], [1920, 900], [2560, 900], [1280, 580], [1920, 480]];
const expected = large => ({
  introTitle: ['16px', '24px', '500'],
  introBody: ['14px', '20px', '400'],
  home: large ? ['32px', '42px', '600'] : ['24px', '32px', '600'],
  page: large ? ['26px', '36px', '600'] : ['22px', '30px', '600'],
  section: large ? ['20px', '28px', '600'] : ['18px', '26px', '600'],
  title: large ? ['18px', '26px', '600'] : ['16px', '24px', '600'],
  body: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  process: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  homeInput: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  composer: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  nav: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  control: large ? ['16px', '20px', '500'] : ['14px', '20px', '500'],
  table: large ? ['16px', '20px', '400'] : ['14px', '20px', '400'],
  caption: large ? ['14px', '20px', '400'] : ['12px', '20px', '400'],
  label: large ? ['14px', '20px', '500'] : ['12px', '20px', '500']
});

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    fs.mkdirSync(path.join(root, 'previews'), { recursive: true });
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const check = async (selector, role, scale) => {
      const node = page.locator(selector).first();
      await node.waitFor({ state: 'attached' });
      const actual = await node.evaluate(el => {
        const css = getComputedStyle(el);
        return [css.fontSize, css.lineHeight, css.fontWeight];
      });
      assert.deepEqual(actual, scale[role], `${page.viewportSize().width}px ${selector}: ${role}`);
    };
    const noOverflow = async () => {
      await settle();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `No document overflow at ${JSON.stringify(page.viewportSize())}: ${page.url()}`);
    };
    const checkFiles = async scale => {
      await check('.case-file .kb-mf-name', 'table', scale);
      await check('.case-file .kb-mf-size', 'caption', scale);
      const boxes = await page.locator('.case-file:visible').evaluateAll(cards => cards.map(card => {
        const name = card.querySelector('.kb-mf-name').getBoundingClientRect();
        const meta = card.querySelector('.kb-mf-size').getBoundingClientRect();
        const outer = card.getBoundingClientRect();
        return { fits: name.top >= outer.top && meta.bottom <= outer.bottom + 1, separate: name.bottom <= meta.top + 1 };
      }));
      assert.ok(boxes.length && boxes.every(box => box.fits && box.separate), 'Both attachment text rows fit without overlapping');
    };

    for (const [width, height] of sizes) {
      const scale = expected(width > 1440);
      await page.setViewportSize({ width, height });
      await page.goto(url + '#home');
      await check('#homeTitle', 'home', scale);
      await check('#homeInput', 'homeInput', scale);
      await check('#newTaskBtn', 'nav', scale);
      await check('.sb-brand', 'section', scale);
      await check('#sidebarHistoryTitle', 'control', scale);
      await check('.sb-acc-name', 'control', scale);
      await check('.sess-item', 'nav', scale);
      await page.locator('#sessionSearchBtn').click();
      await check('#sessionSearchTitle', 'section', scale);
      await check('#sessionSearchInput', 'control', scale);
      await page.keyboard.press('Escape');
      await page.locator('#startCompleteCase').click();
      await checkFiles(scale);
      await noOverflow();

      await page.goto(url + '#home-v2');
      await page.waitForFunction(() => !!document.querySelector('#intro-home-v2 #homeForm'));
      await check('#homeV2Title', 'home', scale);
      await check('#homeV2AgentsTitle', 'introTitle', scale);
      await check('.home-v2-agent-description', 'introBody', scale);
      await check('.home-v2 .intro-layer-labels', 'introBody', scale);
      await check('#homeInput', 'homeInput', scale);
      await noOverflow();
      if ((width === 1280 && height === 780) || (width === 1920 && height === 900)) {
        await page.screenshot({ path: path.join(root, `previews/typography-${width}-home-v2.png`), animations: 'disabled' });
      }

      await page.goto(url + '#resources');
      await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false');
      await check('.view-knowledge h1', 'page', scale);
      await check('.kb-session-title', 'title', scale);
      await check('.kb-file-row > .kb-mf-name', 'table', scale);
      await noOverflow();

      await page.goto(url + '#conversation/stability');
      await check('#chatStream .ans-text', 'body', scale);
      await check('#chatStream .chat-bubble-user', 'body', scale);
      await check('#chatInput', 'composer', scale);
      await check('.workbench-tab', 'caption', scale);
      await check('#chatStream .pc-summary', 'process', scale);
      await check('.subagent-panel.is-overview .agent-route-name-full', 'label', scale);
      await checkFiles(scale);
      const input = await page.locator('#chatInput').evaluate(el => {
        const css = getComputedStyle(el);
        return { min: parseFloat(css.minHeight), max: parseFloat(css.maxHeight), line: parseFloat(css.lineHeight) };
      });
      assert.equal(input.min, input.line * 2);
      assert.equal(input.max, input.line * 4);
      if (await page.locator('.tbl tbody td').count()) await check('.tbl tbody td', 'table', scale);
      await noOverflow();
      if ((width === 1440 || width === 1920) && height === 900) {
        await page.screenshot({ path: path.join(root, `previews/typography-${width}-conversation.png`), animations: 'disabled' });
      }
      console.log(`PASS: ${width}x${height}, both homepages, resources, conversation, dialog, controls and attachment rows`);
    }

    if (process.env.PVK_DESKTOP_ONLY) {
      assert.deepEqual(errors, []);
      console.log('PASS: desktop typography and attachment rows at 1920/2560px with variable heights; no page errors.');
      return;
    }

    // Cross the boundary repeatedly without reloading: drafts, line capacity
    // and the shared aliases must update immediately in the same document.
    await page.locator('#chatInput').fill('跨越 1440px 后仍保留的研究草稿');
    await page.locator('#chatStream .ans-text').first().evaluate(el => {
      el.textContent = '长篇研究说明应当完整换行并保持当前字体层级。'.repeat(60)
        + ' DOI: 10.1000/' + 'UnbrokenResearchIdentifier'.repeat(40);
    });
    const route = page.url();
    for (const width of [1440, 1441, 1920, 1440]) {
      await page.setViewportSize({ width, height: 780 });
      await settle();
      await check('#chatInput', 'composer', expected(width > 1440));
      await check('#chatStream .ans-text', 'body', expected(width > 1440));
      assert.equal(await page.locator('#chatInput').innerText(), '跨越 1440px 后仍保留的研究草稿');
      assert.equal(page.url(), route);
      assert.ok(await page.locator('#chatStream .ans-text').first().evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Long Chinese prose and unbroken identifiers wrap within the reading column');
      await noOverflow();
    }
    assert.deepEqual(errors, []);
    console.log('PASS: live 1440/1441 round trips preserve route and draft; no page errors.');

    // Audit every rendered text node in actual application states, including
    // expanded content. This catches fixed-size leaves and local overrides
    // without relying on a predefined list of component selectors.
    const auditText = async label => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await settle();
      const count = await page.evaluate(() => {
        window.__pvkTypographyAudit = [...document.querySelectorAll('body *')]
          .filter(el => el.checkVisibility() && !['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName)
            && [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()))
          .map(el => { const css = getComputedStyle(el); return { el, size: css.fontSize, line: css.lineHeight, weight: css.fontWeight }; });
        return window.__pvkTypographyAudit.length;
      });
      assert.ok(count >= 10, `${label}: audit actual rendered text`);
      for (const width of [1441, 1920, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await settle();
        const failures = await page.evaluate(large => window.__pvkTypographyAudit
          .filter(({ el }) => el.isConnected && el.checkVisibility())
          .flatMap(({ el, size, line, weight }) => {
            const css = getComputedStyle(el);
            const correct = large ? css.fontSize !== size && (line === '20px' ? css.lineHeight === line : css.lineHeight !== line)
              : css.fontSize === size && css.lineHeight === line;
            return correct && css.fontWeight === weight ? [] : [{ selector: el.id || el.getAttribute('class') || el.tagName,
              text: el.textContent.trim().slice(0, 40), small: [size, line, weight], actual: [css.fontSize, css.lineHeight, css.fontWeight] }];
          }), width > 1440);
        assert.deepEqual(failures, [], `${label}: every text role switches at ${width}px and preserves its weight`);
      }
      await page.evaluate(() => { delete window.__pvkTypographyAudit; });
      console.log(`PASS: ${label}, ${count} rendered text nodes switch size/leading and retain hierarchy`);
    };
    for (const route of ['home', 'home-v2', 'resources', 'conversation/stability', 'conversation/interface', 'conversation/knowledge']) {
      await page.goto(url + '#' + route);
      await settle();
      await auditText(route);
      if (!route.startsWith('conversation/')) continue;
      await page.evaluate(() => document.querySelectorAll('#chatStream details').forEach(el => { el.open = true; }));
      await auditText(route + ' expanded process');
      const tabs = await page.locator('.workbench-tab:visible').evaluateAll(nodes => nodes.map(node => node.dataset.workbenchTab));
      for (const tab of tabs) {
        await page.locator(`[data-workbench-tab="${tab}"]`).click();
        await page.evaluate(() => document.querySelectorAll('[data-workbench-panel].active details').forEach(el => { el.open = true; }));
        await auditText(route + ' workbench ' + tab);
      }
      await page.evaluate(() => window.PVKSubagents.open('composition'));
      await settle();
      if (await page.locator('.subagent-message-bubble p:visible').count()) {
        await check('.subagent-message-bubble p:visible', 'body', expected(false));
        await check('.subagent-message-meta:visible', 'caption', expected(false));
        await auditText(route + ' expanded agent messages');
      }
      await page.setViewportSize({ width: 1920, height: 900 });
      await settle();
      const split = page.locator('.wp-split:visible');
      if (await split.count()) {
        for (const key of ['Home', 'End']) {
          await split.focus(); await page.keyboard.press(key); await settle();
          await check('.workbench-tab', 'caption', expected(true));
          await check('#chatInput', 'composer', expected(true));
          if (await page.locator('.subagent-message-bubble p:visible').count()) await check('.subagent-message-bubble p:visible', 'body', expected(true));
        }
      }
      await page.evaluate(() => window.PVKSubagents.close());
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
