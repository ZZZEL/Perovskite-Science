const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/stability');
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const check = async (label) => {
      await settle();
      const geometry = await page.locator('.conversation-main').evaluate(main => {
        const flow = main.querySelector('.chat-flow');
        const content = flow.querySelector('.chat-col');
        const input = main.querySelector('.cmdbox');
        const f = flow.getBoundingClientRect(), c = content.getBoundingClientRect(), i = input.getBoundingClientRect();
        const css = getComputedStyle(flow);
        const leading = parseFloat(css.paddingLeft), trailing = parseFloat(css.paddingRight);
        const cap = 48 * parseFloat(getComputedStyle(document.documentElement).fontSize);
        const expectedWidth = Math.min(cap, flow.clientWidth - leading - trailing);
        const mainWidth = main.getBoundingClientRect().width;
        return {
          width: c.width, cap,
          centered: Math.abs(c.left - (f.left + leading + (flow.clientWidth - leading - trailing - expectedWidth) / 2)) < 1,
          fluid: Math.abs(c.width - expectedWidth) < 1,
          aligned: Math.abs(c.left - i.left) < 1 && Math.abs(c.right - i.right) < 1,
          gutter: Math.abs(leading - Math.min(32, Math.max(16, mainWidth * 0.04))) < 1 && leading === trailing,
          noOverflow: document.documentElement.scrollWidth <= innerWidth && main.scrollWidth <= main.clientWidth
            && content.scrollWidth <= content.clientWidth && input.scrollWidth <= input.clientWidth,
          compactHeight: innerWidth > 1100 || (getComputedStyle(main.closest('.conversation-center')).minHeight === '0px'
            && getComputedStyle(main.parentElement).minHeight === '0px'),
          viewportFilled: Math.abs(document.querySelector('.app-shell').getBoundingClientRect().right - document.documentElement.getBoundingClientRect().right) < 1,
          panelEdges: (() => {
            const panel = document.querySelector('.work-panel-wrap');
            if (getComputedStyle(panel).display === 'none') return true;
            const root = main.closest('.conversation-layout');
            const p = panel.getBoundingClientRect(), l = root.getBoundingClientRect();
            if (root.classList.contains('has-agent-layout')) return Math.abs(p.right + root.scrollLeft - l.left - root.scrollWidth) < 1
              && p.left >= main.getBoundingClientRect().right;
            return Math.abs(p.right - l.right) < 1 && (innerWidth > 1100 || Math.abs(p.left - l.left) < 1);
          })()
        };
      });
      for (const key of ['centered', 'fluid', 'aligned', 'gutter', 'noOverflow', 'compactHeight', 'viewportFilled', 'panelEdges']) assert.equal(geometry[key], true, `${label}: ${key} / ${JSON.stringify(geometry)}`);
      return geometry;
    };
    const panel = async (open) => {
      const current = await page.locator('#workbenchShell').isVisible();
      if (current !== open) await page.locator(open ? '#workbenchOpen' : '#workbenchCollapse').click();
    };
    assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).scrollbarGutter), 'auto', 'Do not reserve an empty outer scrollbar track');
    for (const route of ['#home', '#resources', '#conversation/stability']) {
      await page.goto(pathToFileURL(path.join(root, 'index.html')).href + route);
      await settle();
      assert.equal(await page.locator('.app-shell').evaluate(el => Math.abs(el.getBoundingClientRect().right - document.documentElement.getBoundingClientRect().right) < 1), true, `${route}: platform reaches available viewport edge outside the document's reserved track`);
    }
    // Both real persisted conversations and their collapsed workbench share a column.
    for (const width of [320, 375, 768, 800, 812, 1024, 1100, 1101, 1280, 1440, 1920, 2560]) {
      await page.setViewportSize({ width, height: 960 });
      for (const open of [true, false]) {
        await panel(open);
        const geometry = await check(`${width}px / panel ${open}`);
        if (width >= 1920) assert.equal(geometry.width, 768);
      }
    }
    // Resizing the right pane must size against the remaining center, not the viewport.
    await page.setViewportSize({ width: 1440, height: 960 });
    await panel(true);
    await page.locator('.wp-split').focus();
    await page.keyboard.press('End');
    assert.ok(await page.locator('.conversation-center').evaluate(el => Math.abs(el.getBoundingClientRect().width - (el.closest('.conversation-layout').clientWidth - 1) / 5) < 1), 'Conversation retains its 20% proportional minimum');
    await check('workbench at maximum width');
    await page.keyboard.press('Home');
    await check('workbench at minimum width');
    await page.locator('.wp-split').dblclick();
    await page.locator('#subagentToggle').click();
    await page.locator('#subagentViewToggle').click();
    assert.equal(await page.locator('#subagentPanel').isVisible(), true, 'Merged agent history stays visible beside results');
    assert.equal(await page.locator('#subagentPanel .agent-route-canvas button').count(), 0, 'The agent graph nodes are display-only');
    await check('merged agents in workbench');
    await page.locator('[data-workbench-tab="retrieval"]').click();

    // Real text containers must wrap long CJK paragraphs and uninterrupted identifiers.
    await page.locator('#chatStream').evaluate(host => {
      const article = document.createElement('article');
      article.className = 'chat-msg is-ai';
      article.id = 'layout-stress-message';
      const text = document.createElement('div');
      text.className = 'ans-text';
      text.textContent = '钙钛矿器件稳定性与界面设计'.repeat(40) + '\n' + 'long_source_identifier_'.repeat(30);
      article.append(text); host.append(article);
    });
    for (const width of [320, 375, 812, 1101, 2560]) {
      await page.setViewportSize({ width, height: 640 });
      await page.locator('#chatInput').fill('supplementary_long_filename_'.repeat(20) + '\n' + '补充研究目标\n'.repeat(8));
      await check(`long messages and multiline composer / ${width}px`);
      if (width > 1100) {
        await page.locator('.conversation-main > .chat-flow').evaluate(flow => { flow.scrollTop = flow.scrollHeight; });
        assert.equal(await page.locator('.conversation-main').evaluate(main => main.querySelector('#chatStream > :last-child').getBoundingClientRect().bottom <= main.querySelector('.cmdbox').getBoundingClientRect().top), true, 'Last reply stays above the expanded input');
      }
    }
    await page.locator('#chatInput').fill('');
    await page.locator('#layout-stress-message').evaluate(el => el.remove());
    await panel(false);
    await page.setViewportSize({ width: 2560, height: 960 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '20px'; });
    assert.equal((await check('scaled root typography')).width, 960);
    await page.evaluate(() => { document.documentElement.style.removeProperty('font-size'); });

    for (const [width, open, name] of [[2560, false, 'wide'], [1440, true, 'workbench'], [375, false, 'mobile']]) {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 960 });
      await panel(open);
      await check(`preview ${name}`);
      if (width > 1100) await page.locator('.conversation-main > .chat-flow').evaluate(flow => { flow.scrollTop = flow.scrollHeight; });
      else await page.locator('#chatStream > :last-child').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(root, `previews/conversation-layout-${name}.png`), animations: 'disabled' });
    }
    // A newly created ordinary chat has no side panel or inherited tall blank region.
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#home');
    await page.locator('#homeInput').fill('检查新对话的阅读宽度与窄屏布局');
    await page.locator('#homeSendBtn').click();
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    for (const [width, height] of [[375, 812], [812, 375], [1440, 480], [2560, 960]]) {
      await page.setViewportSize({ width, height });
      await check(`new ordinary chat / ${width}x${height}`);
      if (width <= 1100) {
        const gap = await page.locator('.conversation-main').evaluate(main => main.querySelector('.cmdbox').getBoundingClientRect().top - main.querySelector('#chatStream').getBoundingClientRect().bottom);
        assert.ok(gap < 80, 'Short chat must not inherit a large blank spacer above its composer');
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: 768px reading cap, matching centered input, container-based gutters, 12 viewport widths, open/closed/resized workbench, subagent view, long content, multiline dock clearance and text scaling.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
