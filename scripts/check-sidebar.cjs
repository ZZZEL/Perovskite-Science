const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const menu = page.locator('.task-menu');
    const account = page.locator('#accountMenu');
    async function checkAlignment(target = page) {
      const geometry = await target.evaluate(() => {
        const rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, right: r.right, width: r.width }; };
        return {
          reference: rect(document.querySelector('#newTaskBtn')),
          rows: [...document.querySelectorAll('#sessionSearchBtn, .sb-tools .sb-nav > a, .sess-row, .sb-account')].map(rect),
          historyAction: rect(document.querySelector('.sess-more')),
          accountAction: rect(document.querySelector('#accountBtn')),
          icon: rect(document.querySelector('#newTaskBtn .ui-icon')),
          avatar: rect(document.querySelector('.sb-avatar')),
          listFits: (() => { const el = document.querySelector('.sess-list'); return el.scrollWidth <= el.clientWidth; })()
        };
      });
      for (const row of geometry.rows.slice(0, 2)) assert.deepEqual(row, geometry.reference, 'Navigation button surfaces share both edges');
      for (const row of geometry.rows.slice(2)) {
        assert.equal(row.right, geometry.reference.right, 'History and account rows retain the navigation trailing edge');
        assert.equal(geometry.reference.x - row.x, 2, 'Navigation surfaces use the stable 8px leading edge');
      }
      assert.equal(geometry.historyAction.right, geometry.accountAction.right, 'Three-dot actions align');
      assert.equal(geometry.icon.x + geometry.icon.width / 2, geometry.avatar.x + geometry.avatar.width / 2, 'Navigation icons and the 36px circular avatar share a center line');
      assert.equal(geometry.listFits, true, 'Long titles cannot widen the history scrollport');
    }
    await page.goto(url + '#home');
    const initialCount = await page.locator('.sess-row').count();
    assert.ok(initialCount >= 3);
    assert.equal(await page.locator('.sb-brand').textContent(), '钙钛矿科学发现平台');
    assert.equal(await page.locator('.sb-acc-name').textContent(), '研究员');
    assert.equal(await page.locator('#sidebarToggle').count(), 1);
    const toggleBounds = await page.locator('#sidebarToggle').boundingBox();
    const brandBounds = await page.locator('.sb-brand-zone').boundingBox();
    assert.ok(toggleBounds.x >= brandBounds.x && toggleBounds.x + toggleBounds.width <= brandBounds.x + brandBounds.width, 'Expanded toggle is placed in the brand row');
    assert.equal(await page.locator('.sb-brand').evaluate((el) => getComputedStyle(el).fontSize), '18px');
    for (const selector of ['.sb-brand-zone', '.sb-foot']) assert.equal((await page.locator(selector).boundingBox()).height, 52);
    assert.equal(await page.locator('#sidebarHistoryTitle').textContent(), '最近');
    assert.deepEqual(await page.locator('.sb-quick .sb-label').allTextContents(), ['新建对话', '搜索']);
    for (const selector of ['.sb-new', '#sessionSearchBtn', '.sb-tools .sb-nav a', '.sess-item', '.sb-account']) {
      assert.equal((await page.locator(selector).first().boundingBox()).height, 36, selector);
    }
    for (const selector of ['#newTaskBtn', '#sessionSearchBtn', '[data-view="knowledge"]']) {
      const style = await page.locator(selector).evaluate((el) => {
        const css = getComputedStyle(el), icon = el.querySelector('.ui-icon');
        return { size: css.fontSize, line: css.lineHeight, weight: css.fontWeight, gap: css.gap, radius: css.borderRadius, icon: icon.getBoundingClientRect().width, hidden: icon.getAttribute('aria-hidden') };
      });
      assert.deepEqual(style, { size: '14px', line: '20px', weight: '400', gap: '6px', radius: '8px', icon: 20, hidden: 'true' });
    }
    assert.equal((await page.locator('.sb-tools .ui-icon').first().boundingBox()).width, 20);
    assert.equal((await page.locator('.sess-more').first().boundingBox()).width, 28);
    assert.equal(await page.locator('.sb-brand').evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    await checkAlignment();

    const background = (selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);
    const searchButton = page.locator('#sessionSearchBtn');
    await searchButton.hover();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#sessionSearchBtn')).backgroundColor === 'rgba(0, 0, 0, 0.05)');
    await page.keyboard.press('Tab');
    await searchButton.focus();
    assert.equal(await searchButton.evaluate((el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'), true);
    assert.equal(await searchButton.evaluate((el) => getComputedStyle(el).outlineColor), 'rgb(27, 152, 87)');
    await page.locator('.sb-brand').hover();
    const functionalRows = await page.locator('.sb-function').evaluateAll((elements) => elements.map(el => {
      const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
      return { top: rect.top, bottom: rect.bottom, background: style.backgroundColor, color: style.color, iconLeft: el.querySelector('.ui-icon').getBoundingClientRect().left, textLeft: el.querySelector('.sb-label').getBoundingClientRect().left };
    }));
    assert.equal(functionalRows.length, 3);
    assert.equal(functionalRows[0].background, 'rgb(27, 152, 87)', 'New conversation retains the primary theme color');
    assert.equal(functionalRows[0].color, 'rgb(255, 255, 255)');
    for (const row of functionalRows) {
      assert.equal(row.iconLeft, functionalRows[0].iconLeft);
      assert.equal(row.textLeft, functionalRows[0].textLeft);
    }
    for (const row of functionalRows.slice(1)) {
      assert.equal(row.background, 'rgba(0, 0, 0, 0)');
      assert.equal(row.color, functionalRows[1].color);
    }
    assert.equal(functionalRows[1].top - functionalRows[0].bottom, functionalRows[2].top - functionalRows[1].bottom, 'All three functional rows have the same spacing');
    await page.locator('#newTaskBtn').hover();
    assert.equal(await background('#newTaskBtn'), 'color(srgb 0.0847059 0.476863 0.272941)');
    await page.mouse.down();
    assert.equal(await background('#newTaskBtn'), 'color(srgb 0.0635294 0.357647 0.204706)');
    await page.mouse.move(1000, 900);
    await page.mouse.up();
    for (const selector of ['#sessionSearchBtn', '[data-view="knowledge"]']) {
      await page.locator(selector).hover();
      assert.equal(await background(selector), 'rgba(0, 0, 0, 0.05)', 'Functional rows share hover feedback');
      await page.mouse.down();
      assert.equal(await background(selector), 'rgba(0, 0, 0, 0.05)', 'Functional rows share pressed feedback');
      await page.mouse.move(1000, 900);
      await page.mouse.up();
    }

    const searchDialog = page.locator('#sessionSearchDialog');
    const searchInput = page.locator('#sessionSearchInput');
    const searchResults = page.locator('.session-search-result');
    const searchTitle = await page.locator('.sess-t').first().textContent();
    const searchId = await page.locator('.task-link').first().getAttribute('data-task');
    await searchButton.click();
    assert.equal(await searchDialog.isVisible(), true);
    assert.equal(await searchInput.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(await searchResults.first().locator('.hit-title').evaluate(el => {
      const css = getComputedStyle(el); return [css.fontFamily, css.fontSize, css.fontWeight, css.lineHeight];
    }), await searchInput.evaluate(el => {
      const css = getComputedStyle(el); return [css.fontFamily, css.fontSize, css.fontWeight, css.lineHeight];
    }), 'Search titles match the input typography');
    assert.equal(await searchButton.getAttribute('aria-expanded'), 'true');
    assert.equal((await searchDialog.boundingBox()).width, 560);
    assert.equal(await searchResults.first().locator('.case-go svg').innerHTML(), await page.locator('.view-home .case-go svg').first().innerHTML(), 'Results reuse the homepage case arrow');
    assert.equal(await searchDialog.locator('#sessionSearchHelp, #sessionSearchStatus').count(), 0, 'Search omits helper text and result counts');
    assert.equal(await searchDialog.locator('.session-search-controls #sessionSearchTitle').count(), 1);
    assert.equal(await searchDialog.locator('.session-search-controls #sessionSearchInput').count(), 1, 'Title and input share one controls group');
    await searchDialog.locator('.ui-dialog-title').click();
    assert.equal(await searchDialog.isVisible(), true, 'Inside clicks keep search open');
    await searchDialog.click({ position: { x: 4, y: 4 } });
    assert.equal(await searchDialog.isVisible(), true, 'Dialog padding is not the backdrop');
    const dragStart = await searchInput.boundingBox();
    await page.mouse.move(dragStart.x + 20, dragStart.y + 20);
    await page.mouse.down();
    await page.mouse.move(8, 8);
    await page.mouse.up();
    assert.equal(await searchDialog.isVisible(), true, 'Dragging from the input onto the backdrop keeps search open');
    await page.mouse.click(8, 8);
    assert.equal(await searchDialog.isVisible(), false, 'Backdrop click closes search');
    await page.waitForFunction(() => document.activeElement.id === 'sessionSearchBtn');
    await searchButton.click();
    await searchDialog.locator('.ui-dialog-close').click();
    assert.equal(await searchDialog.isVisible(), false, 'Close button closes search');
    await searchButton.click();
    await searchInput.fill(searchTitle);
    assert.equal(await searchResults.count(), 1);
    assert.equal(await searchResults.locator('.hit-title').textContent(), searchTitle);
    await searchInput.fill('不存在的对话关键词-000000');
    assert.equal(await searchResults.count(), 0);
    assert.equal(await page.locator('#sessionSearchEmpty').isVisible(), true);
    assert.match(await page.locator('#sessionSearchEmpty').textContent(), /未找到相关对话/);
    await searchInput.press('Enter');
    assert.equal(await searchDialog.isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await searchDialog.isVisible(), false);
    await page.waitForFunction(() => document.querySelector('#sessionSearchBtn').getAttribute('aria-expanded') === 'false');
    assert.equal(await searchButton.getAttribute('aria-expanded'), 'false');
    assert.equal(await searchButton.evaluate((el) => el === document.activeElement), true);
    await searchButton.click();
    assert.equal(await searchInput.inputValue(), '');
    await searchInput.fill(searchTitle);
    await page.screenshot({ path: path.resolve(__dirname, '../previews/sidebar-search-1440.png') });
    await searchInput.press('Enter');
    assert.equal(await searchDialog.isVisible(), false);
    assert.equal(await page.locator(`[data-task="${searchId}"]`).getAttribute('aria-current'), 'page');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.sess-row.active')).backgroundColor === 'rgba(0, 0, 0, 0.05)');
    assert.equal(await background('.sess-row.active'), 'rgba(0, 0, 0, 0.05)');
    await checkAlignment();

    await page.locator('[data-view="knowledge"]').click();
    assert.equal(await page.locator('[data-view="knowledge"]').getAttribute('aria-current'), 'page');
    assert.equal(await background('[data-view="knowledge"]'), 'rgba(0, 0, 0, 0.05)');
    assert.equal(await page.locator('[data-view="knowledge"]').evaluate((el) => getComputedStyle(el).color), 'rgb(13, 13, 13)');
    assert.equal(await page.locator('#schemeLibraryNav').count(), 0);
    await checkAlignment();
    await page.locator('.brand-copy').click();
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('.sess-row.active').count(), 1);
    await page.locator('#newTaskBtn').click();
    assert.equal(await page.locator('.sess-row.active').count(), 0);

    await page.locator('.sb-acc-name').click();
    assert.equal(await account.isVisible(), false);
    await page.locator('#accountBtn').click();
    assert.deepEqual(await account.getByRole('menuitem').allTextContents(), ['账户', '设置', '退出']);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').textContent(), '设置');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/sidebar-account-1440.png') });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#accountBtn').evaluate((el) => el === document.activeElement), true);

    const row = page.locator('.sess-row').first();
    const id = await row.locator('.task-link').getAttribute('data-task');
    const oldHash = await page.evaluate(() => location.hash);
    await row.hover();
    await row.locator('.sess-more').click();
    assert.equal(await row.getAttribute('class').then((value) => value.includes('is-menu-open')), true);
    await menu.locator('[data-task-action="rename"]').click();
    await page.locator('#sessionEditName').fill('侧边栏重命名验证');
    await page.locator('[form="sessionEditForm"]').click();
    assert.equal(await row.locator('.sess-t').textContent(), '侧边栏重命名验证');
    assert.equal(await page.evaluate(() => location.hash), oldHash);
    await page.reload();
    const renamed = page.locator('.sess-row').filter({ has: page.locator(`[data-task="${id}"]`) });
    assert.equal(await renamed.locator('.sess-t').textContent(), '侧边栏重命名验证');
    await renamed.hover(); await renamed.locator('.sess-more').click();
    await menu.locator('[data-task-action="delete"]').click();
    assert.equal(await page.locator('.sess-row').count(), initialCount);
    await page.locator('[data-session-cancel]').click();
    assert.equal(await page.locator('.sess-row').count(), initialCount);
    await renamed.hover(); await renamed.locator('.sess-more').click();
    await menu.locator('[data-task-action="delete"]').click();
    await page.locator('[form="sessionEditForm"]').click();
    await page.reload();
    assert.equal(await page.locator(`[data-task="${id}"]`).count(), 0);

    await page.addInitScript(() => {
      const key = 'pvk.conversations.v1';
      const data = JSON.parse(localStorage.getItem(key));
      if (data.sessions.some((session) => session.id === 'sidebar-check-0')) return;
      const template = data.sessions.find((session) => session.id === 'knowledge');
      data.sessions.push(...Array.from({ length: 45 }, (_, i) => ({ ...template, id: 'sidebar-check-' + i, title: i === 0 ? '很长的对话名称'.repeat(15) : '历史对话 ' + i, messages: [{ role: 'user', text: 'OnlyBodySearchToken <img src=x onerror=alert(1)> 正文检索验证' }] })));
      localStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await searchButton.click();
    await searchInput.fill('onlybodysearchtoken 正文');
    assert.equal(await page.locator('#sessionSearchEmpty').isVisible(), false);
    assert.equal(await searchResults.count(), 5);
    assert.equal(await searchDialog.locator('img').count(), 0);
    assert.equal(await searchDialog.locator('.hit-l2').count(), 0);
    assert.deepEqual(await searchResults.allTextContents(), await searchResults.locator('.hit-title').allTextContents());
    await page.keyboard.press('Tab');
    assert.equal(await searchResults.first().evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    assert.equal(await searchDialog.isVisible(), false);
    const fixedSelectors = ['.sb-brand-zone', '.sb-quick', '.sb-tools', '.sb-history-head', '.sb-foot'];
    const before = await Promise.all(fixedSelectors.map((selector) => page.locator(selector).boundingBox()));
    await page.locator('.sess-list').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    assert.equal(await page.locator('.sess-list').evaluate((el) => el.scrollTop > 0), true);
    const after = await Promise.all(fixedSelectors.map((selector) => page.locator(selector).boundingBox()));
    assert.deepEqual(after, before, 'Only history rows should move');
    assert.equal(await page.locator('.sidebar').evaluate((el) => el.scrollHeight <= el.clientHeight), true);
    await checkAlignment();
    await page.locator('.sess-list').evaluate((el) => { el.scrollTop = 0; });

    for (const [width, height] of [[2560, 1080], [1440, 960], [1228, 533], [1024, 768], [900, 700], [801, 700], [800, 700], [375, 812], [320, 812], [812, 375], [812, 250]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url + '#home');
      await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height && Math.abs(visualViewport.height - height) < 1 && (width <= 800 || document.querySelector('.sidebar').clientHeight === height), { width, height });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Horizontal overflow at ${width}`);
      assert.equal(await page.locator('.sb-brand').isVisible(), true);
      assert.equal(await page.locator('.sb-acc-name').isVisible(), true);
      assert.equal(await page.locator('.sb-tools .sb-label').first().isVisible(), true);
      const sidebarWidth = (await page.locator('.sidebar').boundingBox()).width;
      if (width > 800) assert.equal(sidebarWidth, 240);
      else assert.ok(sidebarWidth <= width && sidebarWidth >= width - 20, 'Mobile sidebar fills the viewport excluding its scrollbar');
      if (width <= 800) assert.ok((await page.locator('.sess-list').boundingBox()).height <= 120);
      await checkAlignment();
      await page.locator('#accountBtn').click();
      assert.equal(await account.isVisible(), true);
      await page.waitForFunction(() => { const r = document.querySelector('#accountMenu').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
      const bounds = await account.evaluate((el) => { const r = el.getBoundingClientRect(); return { fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, rect: r.toJSON(), style: el.getAttribute('style'), anchor: document.querySelector('#accountBtn').getBoundingClientRect().toJSON(), viewport: [innerWidth,innerHeight,visualViewport.height] }; });
      assert.equal(bounds.fits, true, `Account menu at ${width}: ${JSON.stringify(bounds)}`);
      await page.keyboard.press('Escape');
      await searchButton.click();
      const searchBounds = await searchDialog.boundingBox();
      assert.ok(searchBounds.x >= 0 && searchBounds.y >= 0 && searchBounds.x + searchBounds.width <= width && searchBounds.y + searchBounds.height <= height, `Search dialog fits ${width}x${height}`);
      assert.ok(Math.abs(searchBounds.x + searchBounds.width / 2 - width / 2) <= 1 && Math.abs(searchBounds.y + searchBounds.height / 2 - height / 2) <= 1, 'Search is centered in both axes');
      const searchGeometry = await searchDialog.evaluate(el => {
        const body = el.querySelector('.ui-dialog-body'), input = el.querySelector('input'), results = el.querySelector('nav');
        const i = input.getBoundingClientRect(), r = results.getBoundingClientRect();
        const title = results.querySelector('.hit-title').getBoundingClientRect();
        const inputStyle = getComputedStyle(input);
        return { inputTop: i.top, inputWidth: i.width, bodyWidth: body.clientWidth, bodyScroll: body.scrollHeight > body.clientHeight, resultsScroll: results.scrollHeight > results.clientHeight,
          aligned: Math.abs(i.left - r.left) < 1 && Math.abs(i.right - r.right) < 1,
          textAligned: Math.abs(title.left - i.left - parseFloat(inputStyle.borderLeftWidth) - parseFloat(inputStyle.paddingLeft)) < 1 };
      });
      assert.equal(searchGeometry.inputWidth, searchGeometry.bodyWidth, 'Search input fills the content width');
      assert.equal(searchGeometry.aligned, true, 'Input and result list share both edges');
      assert.equal(searchGeometry.textAligned, true, 'Input and result titles share the same text inset');
      assert.equal(searchGeometry.bodyScroll, false, 'Only the result list scrolls');
      if (height === 250) assert.equal(searchGeometry.resultsScroll, true);
      await searchInput.fill(await searchResults.first().locator('.hit-title').textContent());
      assert.deepEqual(await searchDialog.boundingBox(), searchBounds, 'Filtered results preserve the dialog size and position');
      await searchInput.fill('NoMatchingSearchResult');
      const emptyBounds = await searchDialog.boundingBox();
      assert.deepEqual(emptyBounds, searchBounds, 'Empty results preserve the dialog size and position');
      assert.equal((await searchInput.boundingBox()).y, searchGeometry.inputTop, 'Filtering never moves the search input');
      assert.ok(Math.abs(emptyBounds.y + emptyBounds.height / 2 - height / 2) <= 1, 'Empty results stay centered');
      await searchInput.fill('');
      if (width === 1228) await page.screenshot({ path: path.resolve(__dirname, '../previews/search-compact-533.png') });
      if (width === 375) await page.screenshot({ path: path.resolve(__dirname, '../previews/sidebar-search-375.png') });
      await page.locator('#sessionSearchDialog .ui-dialog-close').click();
      await page.locator('.sb-brand').scrollIntoViewIfNeeded();
      if (width === 1440 || width === 375) await page.screenshot({ path: path.resolve(__dirname, `../previews/sidebar-${width}.png`), fullPage: true });
    }
    const touch = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    await touch.goto(url + '#home');
    assert.equal((await touch.locator('.sess-more').first().boundingBox()).height, 44);
    assert.equal((await touch.locator('.sb-new').boundingBox()).height, 44);
    assert.equal((await touch.locator('#sessionSearchBtn').boundingBox()).height, 44);
    assert.equal((await touch.locator('#accountBtn').boundingBox()).height, 44);
    assert.equal((await touch.locator('.sb-account').boundingBox()).height, 44);
    await checkAlignment(touch);
    await touch.close();
    assert.deepEqual(errors, []);
    console.log('PASS: REE sidebar anatomy, aligned row widths/icons/actions across views and 320–2560px, type, hover/pressed/selected/focus, title/body search, keyboard, fixed zones, history scrolling, rename/delete persistence and touch layouts.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
