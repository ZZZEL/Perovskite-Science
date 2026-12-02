const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const reference = process.env.REE_SCIENCE_ROOT || path.resolve(root, '../../稀土/REE-Science');
const styles = ['display', 'color', 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'borderRadius', 'boxShadow', 'fontFamily', 'fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'gap', 'opacity', 'strokeWidth'];
const fixture = task => '<article class="chat-msg is-ai">' + window.REEConversation.process(task).replace('class="card chat-card proc-card"', 'class="card chat-card proc-card" data-phase="' + task.phase + '"') + '</article>'
  + '<article class="chat-msg is-user"><div class="chat-bubble-user">统一的用户消息</div></article>'
  + '<article class="chat-msg is-ai"><div class="ans-bubble"><div class="ans-text">' + window.REEConversation.answer('**研究结果**\n保留原有换行。') + '</div></div></article>';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pvk-ree-design-'));
    const referencePage = path.join(dir, 'reference.html');
    fs.writeFileSync(referencePage, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<link rel="stylesheet" href="' + pathToFileURL(path.join(reference, 'assets/style.css')).href + '">'
      + '<link rel="stylesheet" href="' + pathToFileURL(path.join(root, 'assets/pvk-theme.css')).href + '">'
      + '<link rel="stylesheet" href="' + pathToFileURL(path.join(root, 'assets/codex-typography.css')).href + '">'
      + '<main class="chat-page"><div class="chat-flow"><div class="chat-col" id="fixture"></div></div></main>'
      + '<script src="' + pathToFileURL(path.join(reference, 'assets/visuals.js')).href + '"></script>'
      + '<script src="' + pathToFileURL(path.join(root, 'assets/ree-conversation.js')).href + '"></script>');
    const actual = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const expected = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const errors = [];
    actual.on('pageerror', e => errors.push(e.message));
    await Promise.all([actual.goto(pathToFileURL(path.join(root, 'index.html')).href + '#conversation/stability'), expected.goto(pathToFileURL(referencePage).href)]);
    const plan = [{ title: '检索与证据整理', summary: '已核对资料来源与证据口径。', chips: [{ label: '检索资料' }, { label: '整理来源' }] }, { title: '组分分析', chips: [{ label: '比对组分' }] }];
    const snapshots = [
      { phase: 'planning', stepStates: ['pending', 'pending'] },
      { phase: 'planned', stepStates: ['pending', 'pending'] },
      { phase: 'running', stepStates: ['doing', 'pending'], chipDone: 0 },
      { phase: 'running', stepStates: ['doing', 'pending'], chipDone: 1 },
      { phase: 'running', stepStates: ['done', 'pending'] },
      { phase: 'done', stepStates: ['done', 'done'], executed: true }
    ];
    const sample = async (page, selector) => page.locator(selector).evaluate((host, properties) => Array.from(host.querySelectorAll('*')).map(el => {
      const css = getComputedStyle(el);
      const text = el.closest('.pc-summary, .pstep-title, .pstep-sum, .psub-head, .psub-tx, .ans-text, .chat-bubble-user');
      // Apply the same primary token to both; only documented text roles differ.
      const compared = properties.filter(key => key !== 'fontFamily'
        && !(key === 'borderTopColor' && css.borderTopWidth === '0px')
        && !(key === 'marginLeft' && el.matches('.psub-caret')) // Auto free space changes with the new text width.
        && !(text && ['fontSize', 'lineHeight', 'fontWeight'].includes(key))
        && !(text && key === 'color' && !el.matches('svg, svg *, .spin'))
        && !(key === 'opacity' && el.matches('.pstep.is-pending, .psub-node.is-queued')));
      const result = { tag: el.tagName, class: el.getAttribute('class') || '', style: Object.fromEntries(compared.map(key => [key, css[key]])) };
      if (el.matches('svg, .spin, .pstep-dot, .pc-ok')) result.size = [css.width, css.height];
      return result;
    }), styles);
    const assertText = async (selector, leading, color, weight = '400') => {
      const values = await actual.locator(selector).evaluateAll(nodes => nodes.map(node => {
        const css = getComputedStyle(node);
        return [css.fontSize, css.lineHeight, css.fontWeight, css.color, css.fontFamily];
      }));
      assert.ok(values.length, 'Text role exists: ' + selector);
      for (const [size, line, bold, ink, family] of values) {
        const expectedSize = actual.viewportSize().width > 1440 ? '16px' : '14px';
        assert.deepEqual([size, line, bold, ink], [expectedSize, leading, weight, color], selector);
        assert.equal(family, '-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif');
      }
    };
    for (const width of (process.env.PVK_DESKTOP_ONLY ? [1920, 2560] : [1440, 1441, 1920, 1000, 375])) {
      const chatLine = '20px';
      const processLine = '20px';
      await actual.setViewportSize({ width, height: 1000 });
      await expected.setViewportSize({ width, height: 1000 });
      // Isolate each fixture width; live resizing is covered by check-typography.
      await Promise.all([actual.reload(), expected.reload()]);
      await Promise.all([actual, expected].map(page => page.waitForFunction(size => getComputedStyle(document.body).fontSize === size, width > 1440 ? '16px' : '14px')));
      const contentWidth = await actual.locator('#chatStream').evaluate(el => el.getBoundingClientRect().width);
      await expected.locator('#fixture').evaluate((el, width) => { el.style.width = width + 'px'; }, contentWidth);
      for (const state of snapshots) {
        const task = { plan, ...state };
        for (const [page, selector] of [[actual, '#chatStream'], [expected, '#fixture']]) {
          await page.evaluate(({ selector, task, render }) => {
            document.querySelector(selector).innerHTML = (0, eval)('(' + render + ')')(task);
            document.querySelectorAll('.process-details, .psub').forEach(el => { el.open = true; });
          }, { selector, task, render: fixture.toString() });
        }
        assert.deepEqual(await sample(actual, '#chatStream'), await sample(expected, '#fixture'), `REE anatomy/appearance parity: ${width}px / ${state.phase} / ${state.chipDone || 0}`);
        await assertText('#chatStream .ans-text', chatLine, 'rgb(26, 28, 31)');
        await assertText('#chatStream .chat-bubble-user', chatLine, 'rgb(255, 255, 255)');
        await assertText('#chatStream .ans-text b', chatLine, 'rgb(26, 28, 31)', '600');
        await assertText('#chatStream .pc-summary', processLine, state.phase === 'planning' ? 'rgba(26, 28, 31, 0.6)' : 'rgba(26, 28, 31, 0.7)');
        await assertText('#chatStream .pstep-title', processLine, 'rgba(26, 28, 31, 0.7)');
        if (await actual.locator('#chatStream .psub-head').count()) {
          await assertText('#chatStream .psub-head, #chatStream .psub-tx', processLine, 'rgba(26, 28, 31, 0.7)');
        }
        if (await actual.locator('#chatStream .pstep-sum').count()) await assertText('#chatStream .pstep-sum', processLine, 'rgba(26, 28, 31, 0.7)');
        assert.equal(await actual.locator('#chatStream .pstep.is-pending, #chatStream .psub-node.is-queued').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '1')), true);
      }
      assert.equal(await actual.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'No viewport overflow');
    }
    // Verify the same reading role in the real subagent message component.
    await assertText('.subagent-message.is-ai .subagent-message-bubble p', '20px', 'rgb(26, 28, 31)');
    const agentRequestInk = await actual.locator('.subagent-message.is-user .subagent-message-bubble').first().evaluate(el => getComputedStyle(el).color);
    await assertText('.subagent-message.is-user .subagent-message-bubble p', '20px', agentRequestInk);
    // Capture the actual case through its normal input, with no fixtures in the result.
    await actual.setViewportSize({ width: 1440, height: 1000 });
    await actual.goto(pathToFileURL(path.join(root, 'index.html')).href + '#home');
    await actual.locator('#startCompleteCase').click();
    await actual.locator('#homeSendBtn').click();
    await actual.locator('.recipe-option').first().hover();
    await actual.locator('[data-adopt-recipe]:not(:disabled)').first().click();
    await actual.locator('#tab-interface').click();
    await actual.locator('[data-iw-analyze-composition]').click();
    const turnCount = await actual.evaluate(() => PVKCompleteCase.steps.length);
    for (let i = 1; i < turnCount; i++) await actual.locator('#sendBtn').click();
    await actual.screenshot({ path: path.join(root, 'previews/conversation-codex-typography.png'), fullPage: true });
    await actual.setViewportSize({ width: 375, height: 812 });
    await actual.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await actual.locator('.conversation-main > .chat-flow').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await actual.screenshot({ path: path.join(root, 'previews/conversation-codex-typography-mobile.png'), fullPage: true });
    // Capture the real planning/execution screen as well as the completed reply.
    await actual.setViewportSize({ width: 1440, height: 1000 });
    await actual.emulateMedia({ reducedMotion: 'no-preference' });
    await actual.goto(pathToFileURL(path.join(root, 'index.html')).href + '#home');
    await actual.locator('#startCompleteCase').click();
    await actual.locator('#homeSendBtn').click();
    await actual.screenshot({ path: path.join(root, 'previews/conversation-codex-process.png'), animations: 'disabled' });
    await actual.setViewportSize({ width: 375, height: 812 });
    await actual.screenshot({ path: path.join(root, 'previews/conversation-codex-process-mobile.png'), fullPage: true, animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: two typography scales and REE geometry/surfaces/icons across 6 process states and 5 widths, including 1440/1441; subagent reading role; no page errors or overflow.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
