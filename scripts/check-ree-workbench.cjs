const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 960 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const handle = page.locator('.wp-split');
    const width = () => page.locator('#workbenchShell').evaluate((el) => el.getBoundingClientRect().width);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('pvk.workbench.width.v1')));
    const expectedWidth = async (value) => {
      await page.waitForFunction((expected) => Math.abs(document.querySelector('#workbenchShell').getBoundingClientRect().width - expected) < 1, value);
      assert.ok(Math.abs(await width() - value) < 1, `Expected ${value}, received ${await width()}`);
    };
    const dragTo = async (value) => {
      const rect = await handle.boundingBox();
      const current = await width();
      await page.mouse.move(rect.x + rect.width / 2, rect.y + 160);
      await page.mouse.down();
      await page.mouse.move(rect.x + rect.width / 2 + current - value, rect.y + 160, { steps: 8 });
      await page.mouse.up();
    };
    const checkIndicator = async () => {
      if (!await page.locator('.workbench-results').isVisible()) {
        assert.equal(await page.locator('.workbench-tab.active:visible').count(), 0, 'Agent-only progress has no visible result selection');
        return;
      }
      const result = await page.locator('.workbench-tabs').evaluate((bar) => {
        const tab = bar.querySelector('.tab.active');
        const slider = bar.querySelector('.tabbar-slider');
        const css = getComputedStyle(tab);
        const probe = document.createElement('span');
        probe.style.background = tab.closest('.workbench-tab-item').matches(':hover')
          ? 'var(--muted)' : 'color-mix(in srgb, var(--muted) 75%, var(--workbench-bg))';
        bar.append(probe);
        const selectedBackground = getComputedStyle(probe).backgroundColor; probe.remove();
        return { sliderHidden: getComputedStyle(slider).display === 'none', rounded: parseFloat(css.borderTopLeftRadius) > 0,
          selected: css.backgroundColor === selectedBackground, underline: getComputedStyle(tab, '::after').content };
      });
      assert.deepEqual(result, { sliderHidden: true, rounded: true, selected: true, underline: 'none' });
    };
    const checkConversation = async () => {
      await page.waitForFunction(() => {
        const main = document.querySelector('.conversation-main');
        return parseFloat(main.querySelector('.chat-flow').style.paddingBottom) === main.querySelector('.composer').offsetHeight + 16;
      });
      // Resizing the viewport or composer can schedule another layout/scroll update.
      await page.waitForFunction(() => {
        const main = document.querySelector('.conversation-main');
        const flow = main.querySelector('.chat-flow');
        flow.scrollTop = flow.scrollHeight;
        return flow.querySelector('.chat-stream > :last-child').getBoundingClientRect().bottom <= main.querySelector('.cmdbox').getBoundingClientRect().top;
      });
      const geometry = await page.locator('.conversation-main').evaluate((main) => {
        const flow = main.querySelector('.chat-flow');
        flow.scrollTop = flow.scrollHeight;
        const content = flow.querySelector('.chat-col').getBoundingClientRect();
        const flowRect = flow.getBoundingClientRect();
        const css = getComputedStyle(flow);
        const available = flow.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        const expectedWidth = Math.min(768, available);
        const expectedLeft = flowRect.left + parseFloat(css.paddingLeft) + (available - expectedWidth) / 2;
        const input = main.querySelector('.cmdbox').getBoundingClientRect();
        const inputStyle = getComputedStyle(main.querySelector('.cmdbox'));
        const lowerRadius = Math.max(parseFloat(inputStyle.borderBottomLeftRadius), parseFloat(inputStyle.borderBottomRightRadius));
        const dock = main.querySelector('.composer');
        const dockRect = dock.getBoundingClientRect();
        const fill = getComputedStyle(dock, '::after');
        const last = flow.querySelector('.chat-stream > :last-child').getBoundingClientRect();
        return {
          bottomCovered: fill.content !== 'none' && fill.position === 'absolute' && fill.bottom === '0px' && fill.left === '0px' && fill.right === '0px' && parseFloat(fill.height) >= dockRect.bottom - input.bottom + lowerRadius && fill.backgroundColor === getComputedStyle(document.body).backgroundColor,
          cornersPreserved: lowerRadius > 0 && Number(fill.zIndex) < 0,
          aligned: Math.abs(content.left - input.left) < 1 && Math.abs(content.right - input.right) < 1,
          fullHeight: Math.abs(flow.getBoundingClientRect().height - main.getBoundingClientRect().height) < 1,
          lastVisible: last.bottom <= input.top,
          centered: Math.abs(content.left - expectedLeft) < 1 && Math.abs(content.width - expectedWidth) < 1,
          width: content.width
        };
      });
      assert.equal(geometry.aligned, true, 'Messages and composer must share both edges');
      assert.equal(geometry.fullHeight, true, 'Message scroll area must extend behind the dock');
      assert.equal(geometry.lastVisible, true, 'Last reply must remain above the input box');
      assert.equal(geometry.centered, true, 'Conversation must use the centered REE column');
      assert.equal(geometry.bottomCovered, true, 'An opaque fill must cover the full gap below the floating input');
      assert.equal(geometry.cornersPreserved, true, 'The fill must stay behind the input and cover its rounded lower corners');
      return geometry;
    };
    await page.goto(url + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    await page.locator('#subagentViewToggle').click();
    await page.waitForFunction(() => document.querySelector('.wp-split').hasAttribute('aria-valuenow'));
    await expectedWidth(640);
    await page.setViewportSize({ width: 1920, height: 720 });
    await expectedWidth(640);
    const compactGeometry = await page.evaluate(() => {
      const width = (selector) => document.querySelector(selector).getBoundingClientRect().width;
      return { sidebar: width('.sidebar'), conversation: width('.conversation-center'), workbench: width('#workbenchShell'), nodes: width('.agent-route'), subConversation: width('.subagent-detail'), overflow: document.documentElement.scrollWidth > innerWidth };
    });
    assert.equal(compactGeometry.workbench, 640);
    assert.equal(compactGeometry.nodes, 638);
    assert.equal(compactGeometry.subConversation, 638);
    assert.equal(compactGeometry.overflow, false, 'At the supported desktop baseline all three columns remain inside the viewport');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/workbench-width-1920.png') });
    await page.setViewportSize({ width: 2560, height: 960 });
    await expectedWidth(640);
    await page.locator('#subagentViewToggle').click();
    assert.equal(await handle.getAttribute('aria-controls'), 'workbenchShell');
    assert.equal(await handle.getAttribute('aria-orientation'), 'vertical');
    assert.equal(await saved(), null);
    await dragTo(620);
    await expectedWidth(620);
    assert.equal(await saved(), 620);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('.wp-split').getAttribute('aria-valuenow') === '620');
    await expectedWidth(620);
    await handle.focus();
    await page.keyboard.press('ArrowLeft'); await expectedWidth(636);
    await page.keyboard.press('ArrowRight'); await expectedWidth(620);
    await page.keyboard.press('Home'); await expectedWidth(Number(await handle.getAttribute('aria-valuemin')));
    await page.keyboard.press('End');
    const max = Number(await handle.getAttribute('aria-valuemax'));
    await expectedWidth(max);
    assert.ok(await page.locator('.conversation-center').evaluate((el) => Math.abs(el.getBoundingClientRect().width - (el.closest('.conversation-layout').clientWidth - 8) / 5) < 1), 'The conversation reaches the 20% proportional minimum after the shared resize track');
    await handle.dblclick(); await expectedWidth(640);
    assert.equal(await saved(), 0);
    await dragTo(620);
    // A cancelled pointer sequence restores the previous preferred width.
    const rect = await handle.boundingBox();
    await page.mouse.move(rect.x + rect.width / 2, rect.y + 160);
    await page.mouse.down(); await page.mouse.move(rect.x - 70, rect.y + 160);
    await page.evaluate(() => document.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true })));
    await page.mouse.up(); await expectedWidth(620);
    assert.equal(await saved(), 620);
    assert.equal(await page.locator('body.is-resizing-panel').count(), 0);
    await page.setViewportSize({ width: 1920, height: 720 });
    const limited = await page.locator('.conversation-layout').evaluate((el) => Math.min(620, (el.clientWidth - 8) * 4 / 5));
    await expectedWidth(limited);
    assert.equal(await saved(), 620);
    await page.setViewportSize({ width: 2560, height: 960 });
    await page.waitForFunction(() => document.querySelector('.wp-split').getAttribute('aria-valuenow') === '620');
    await expectedWidth(620);
    await handle.dblclick();
    // Runtime defaults still come from the same tokens as REE-Science.
    await page.evaluate(() => { document.documentElement.style.setProperty('--workbench-width-default', '512px'); window.PVKWorkbenchShell.refresh(); });
    await expectedWidth(600);
    await page.evaluate(() => { document.documentElement.style.removeProperty('--workbench-width-default'); window.PVKWorkbenchShell.refresh(); });
    await expectedWidth(640);
    const tabIds = await page.locator('.workbench-tab').evaluateAll((tabs) => tabs.map((tab) => tab.dataset.workbenchTab));
    assert.ok(tabIds.length > 1);
    for (const name of tabIds) {
      await page.locator(`[data-workbench-tab="${name}"]`).click();
      assert.equal(await page.locator('.workbench-tab[aria-selected="true"]').getAttribute('data-workbench-tab'), name);
      assert.equal(await page.locator('[data-workbench-panel].active').getAttribute('data-workbench-panel'), name);
      await checkIndicator();
    }
    await page.locator(`[data-workbench-tab="${tabIds[0]}"]`).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.workbench-tab[tabindex="0"]').getAttribute('data-workbench-tab'), tabIds[1]);
    await page.keyboard.press('End');
    assert.equal(await page.locator('.workbench-tab[tabindex="0"]').getAttribute('data-workbench-tab'), tabIds.at(-1));
    await page.keyboard.press('Home'); await checkIndicator();
    // Open a live case; the sidebar now holds completed historical conversations.
    await page.goto(url + '#home');
    await page.locator('#startCompleteCase').click();
    await page.locator('#homeSendBtn').click();
    await page.locator('.recipe-option').first().hover();
    await page.locator('[data-adopt-recipe]:not(:disabled)').first().click();
    for (const viewportWidth of [1920, 2560, 3440]) {
      await page.setViewportSize({ width: viewportWidth, height: 960 });
      await page.evaluate(() => window.PVKWorkbenchShell.refresh());
      await checkIndicator();
      assert.equal(await handle.isVisible(), viewportWidth > 1100 || await page.locator('.conversation-layout').evaluate(el => el.classList.contains('has-agent-layout')));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const layout = await page.evaluate(() => {
        const page = document.querySelector('.view-conversation').getBoundingClientRect();
        const shell = document.querySelector('.conversation-layout').getBoundingClientRect();
        const flow = document.querySelector('.conversation-main .chat-flow');
        const input = document.querySelector('.conversation-main .composer .chat-col');
        const content = flow.querySelector('.chat-col');
        const css = getComputedStyle(flow);
        const available = flow.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        const expectedWidth = Math.min(768, available);
        const contentRect = content.getBoundingClientRect();
        const inputRect = input.getBoundingClientRect();
        const expectedLeft = flow.getBoundingClientRect().left + parseFloat(css.paddingLeft) + (available - expectedWidth) / 2;
        return { fullWidth: Math.abs(page.width - shell.width - 4) < 1, contentWidth: Math.abs(contentRect.width - expectedWidth) < 1, centered: Math.abs(contentRect.left - expectedLeft) < 1, inputAligned: Math.abs(inputRect.left - contentRect.left) < 1 && Math.abs(inputRect.right - contentRect.right) < 1 };
      });
      assert.deepEqual(layout, { fullWidth: true, contentWidth: true, centered: true, inputAligned: true });
      if (viewportWidth > 1100) {
        const conversation = await checkConversation();
        if (viewportWidth === 2560) assert.equal(conversation.width, 768, 'Wide conversation must retain the project reading width');
      }
      if (viewportWidth === 1920) await page.screenshot({ path: path.resolve(__dirname, '../previews/ree-workbench-shell.png'), animations: 'disabled' });
    }
    await page.setViewportSize({ width: 2560, height: 960 });
    await checkConversation();
    const editor = page.locator('.conversation-main .cmd-input');
    await editor.fill('');
    const oldHeight = await page.locator('.conversation-main .composer').evaluate((el) => el.offsetHeight);
    await editor.fill(Array.from({ length: 8 }, (_, index) => `第 ${index + 1} 行研究补充说明`).join('\n'));
    await page.waitForFunction(height => document.querySelector('.conversation-main .composer').offsetHeight > height, oldHeight);
    assert.equal(await editor.evaluate(el => el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === 'auto'), true, 'Long drafts scroll inside the shared editor');
    await checkConversation();
    await editor.fill('');
    assert.equal(await page.locator('#subagentPanel .agent-route-canvas button').count(), 0, 'Agent graph nodes are display-only');
    await checkConversation();
    await dragTo(620);
    await expectedWidth(620);
    await checkConversation();
    assert.equal(await page.locator('#subagentViewToggle').isVisible(), true, 'Agent activity starts in the overview directly');
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    await page.locator('#subagentViewToggle').click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'expanded');
    await page.locator('#subagentViewToggle').click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    await page.locator('#subagentViewToggle').press('Escape');
    assert.equal(await page.locator('#subagentPanel').isVisible(), true, 'Escape in the overview preserves the demonstration');
    await handle.dblclick();
    await checkConversation();
    await page.screenshot({ path: path.resolve(__dirname, '../previews/ree-conversation-wide.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 1920, height: 960 });
    if (!await page.locator('[data-task="interface"]').isVisible()) await page.locator('#sidebarToggle').click();
    await page.locator('[data-task="interface"]').click();
    await expectedWidth(640);
    await checkIndicator();
    assert.deepEqual(errors, []);
    console.log('PASS: 640px large-screen default, REE workbench drag, persistence, keyboard, tabs; centered 768px messages/composer, floating dock, multiline input, visible last reply and two agent modes at 1920–3440px.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
