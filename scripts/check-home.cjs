const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const active = () => page.locator('.view.active').getAttribute('data-view-panel');
  try {
    await page.goto(url + '#home');
    assert.equal(await active(), 'home');
    assert.equal(await page.locator('#homeNav').count(), 0);
    assert.equal(await page.locator('#homeSendBtn').isDisabled(), true);
    assert.deepEqual(await page.locator('#homeInput').evaluate((input) => {
      const style = getComputedStyle(input);
      return [style.fontSize, style.lineHeight, style.minHeight];
    }), ['16px', '20px', '80px']);
    assert.equal((await page.locator('#homeSendBtn').textContent()).trim(), '');
    assert.equal(await page.locator('#homeSendBtn').getAttribute('aria-label'), '发送并开始新对话');
    assert.equal(await page.locator('#homeForm .cmd-tools button').count(), 2);
    assert.equal(await page.locator('#homeForm .at-hints').count(), 0);
    assert.equal(await page.locator('#homeForm .cmd-tools button').evaluateAll((buttons) => buttons.every((button) => { const rect = button.getBoundingClientRect(); const style = getComputedStyle(button); return rect.width === 28 && rect.height === 28 && style.borderRadius === '8px'; })), true, 'Homepage actions use compact size and the shared control radius');
    assert.equal(await page.locator('#homeAttachBtn [data-icon="paperclip"]').count(), 1);
    assert.equal(await page.locator('#homeSendBtn [data-icon="arrow-up"]').count(), 1);
    assert.equal(await page.locator('#homeAttachBtn .home-upload-label').count(), 0);
    await page.locator('#homeAttachBtn').hover();
    assert.equal(await page.locator('#homeAttachBtn').evaluate((button) => button.offsetWidth === button.offsetHeight && button.textContent === ''), true);
    await page.locator('#homeAttachBtn').focus();
    assert.equal(await page.locator('#homeAttachBtn').evaluate((button) => button.offsetWidth === button.offsetHeight), true);
    await page.screenshot({ path: path.resolve(__dirname, '../previews/home-upload-hover.png'), animations: 'disabled' });
    await page.mouse.move(0, 0);
    assert.equal(await page.locator('.case-grid .case-card').count(), 3);
    assert.equal(await page.locator('.case-grid.is-legacy').count(), 0);
    assert.equal(await page.locator('.case-card .case-copy, .case-card small').count(), 0);
    assert.equal(await page.locator('.case-card').evaluateAll((cards) => cards.every((card) => parseFloat(getComputedStyle(card).borderRadius) >= card.getBoundingClientRect().height / 2)), true, 'Cases use compact pill shapes');
    assert.equal(await page.locator('.task-item.active').count(), 0);
    assert.equal(await page.locator('.hero-partners img').evaluateAll((images) => images.every((img) => img.complete && img.naturalWidth > 0)), true);
    await page.screenshot({ path: path.resolve(__dirname, '../previews/home.png'), animations: 'disabled' });

    // Case cards now resume their paired demo; manual input creates an ordinary chat.
    await page.locator('#homeInput').fill('帮我设计 100°C 稳定性优化方案');
    const prompt = await page.locator('#homeInput').innerText();
    assert.match(prompt, /100°C/);
    assert.equal(await active(), 'home');
    assert.equal(await page.locator('.task-link').count(), 3);
    await page.locator('#homeInput').press('Shift+Enter');
    assert.equal(await active(), 'home');
    await page.locator('#homeInput').evaluate((input) => input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
    await page.locator('#homeInput').press('Enter');
    assert.equal(await active(), 'home');
    await page.locator('#homeInput').evaluate((input) => input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
    await page.locator('#homeSendBtn').click();
    assert.equal(await active(), 'conversation');
    assert.deepEqual(await page.locator('#chatInput').evaluate((input) => {
      const style = getComputedStyle(input);
      return [style.fontSize, style.lineHeight, style.minHeight, style.maxHeight];
    }), ['14px', '20px', '40px', '80px']);
    assert.equal(await page.locator('#chatInput').evaluate(input => {
      const editor = getComputedStyle(input), body = getComputedStyle(document.querySelector('#chatStream .ans-text'));
      const placeholder = getComputedStyle(input, '::before');
      return ['fontFamily', 'fontSize', 'fontWeight', 'color'].every(role => editor[role] === body[role])
        && editor.lineHeight === '20px'
        && ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight'].every(role => placeholder[role] === editor[role]);
    }), true, 'Input retains body size/color with a 20px editor line box; placeholder inherits it');
    for (const lines of [0, 2, 3, 4, 8, 1, 0]) {
      await page.locator('#chatInput').fill(Array.from({ length: lines }, () => '研究补充说明').join('\n'));
      assert.equal(await page.locator('#chatInput').evaluate((input, count) => Math.abs(input.getBoundingClientRect().height - Math.min(4, Math.max(2, count)) * parseFloat(getComputedStyle(input).lineHeight)) < .1, lines), true, `${lines} draft lines: grow from two to four lines, then shrink`);
      if (lines === 8) assert.equal(await page.locator('#chatInput').evaluate(input => input.scrollHeight > input.clientHeight), true, 'Overflow scrolls inside the four-line editor');
    }
    await page.evaluate(() => document.documentElement.style.setProperty('--pvk-font-composer', '400 18px/20px sans-serif'));
    assert.equal(await page.locator('#chatInput').evaluate(input => {
      const css = getComputedStyle(input), line = parseFloat(css.lineHeight);
      return parseFloat(css.minHeight) === line * 2 && parseFloat(css.maxHeight) === line * 4
        && css.fontSize === '18px' && css.lineHeight === '20px';
    }), true, 'Line capacity follows the independent editor role when its size changes');
    await page.evaluate(() => document.documentElement.style.removeProperty('--pvk-font-composer'));
    assert.equal(await page.locator('.composer .composer').count(), 0);
    assert.equal(await page.locator('#sendBtn').evaluate((button) => button.getBoundingClientRect().height), 28);
    const conversationChooser = page.waitForEvent('filechooser');
    await page.locator('#attachBtn').click();
    await conversationChooser;
    assert.equal(await page.locator('.attach-menu').count(), 0, 'Conversation reuses direct paperclip upload');
    const newRoute = await page.evaluate(() => location.hash);
    assert.match(newRoute, /^#conversation\/chat-/);
    assert.equal(await page.locator('.task-link').count(), 4);
    assert.equal(await page.locator('#chatStream .is-user').count(), 1);
    assert.equal(await page.locator('#chatStream .is-ai').count(), 1);
    assert.equal(await page.locator('.task-context-card').isVisible(), false);
    assert.equal(await page.locator('[data-workbench-panel="overview"]').count(), 0);
    assert.deepEqual(await page.locator('.workbench-tab').allTextContents(), ['检索', '器件结构', '组分分析']);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false);
    assert.equal(await page.locator('#deviceStack .device-layer').count(), 0);
    assert.equal(await page.locator('#agentToggle').isVisible(), false);
    assert.equal(await page.locator('.workbench-tab:not([hidden])').count(), 0);
    assert.equal(await page.locator('#layerList .layer-item').count(), 0);
    await page.evaluate(() => PVKWorkbenchContext.setLayers([{ id: 'draft', material: 'Test-SAM', role: '界面处理', color: '#6f99bc' }]));
    await page.locator('#chatInput').fill('本对话独立草稿');
    await page.locator('[data-task="stability"]').click();
    assert.equal(await page.locator('.case-guide').count(), 0);
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().caseStudy.cursor), 3);
    assert.equal(await page.locator('#chatStream .proc-card[aria-label="研究计划"]').count(), 1);
    await page.locator('[data-workbench-tab="composition"]').first().click();
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers.length), 9);
    assert.equal(await page.locator('#researchSchemeLinks').count(), 0);
    await page.locator('.task-link').first().click();
    assert.equal(await page.locator('#chatInput').innerText(), '本对话独立草稿');
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers.length), 1);
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers[0].material), 'Test-SAM');
    await page.reload();
    assert.equal(await active(), 'conversation');
    assert.equal(await page.locator('#chatInput').innerText(), '本对话独立草稿');
    assert.equal(await page.evaluate(() => PVKWorkbenchContext.get().layers.length), 1);

    await page.locator('#newTaskBtn').click();
    assert.equal(await active(), 'home');
    assert.equal(await page.locator('#homeInput').innerText(), '');
    assert.equal(await page.locator('.task-link').count(), 4);
    await page.locator('#homeInput').fill('保留首页草稿');
    await page.locator('[data-view="knowledge"]').click();
    assert.equal(await active(), 'knowledge');
    await page.goBack();
    assert.equal(await active(), 'home');
    assert.equal(await page.locator('#homeInput').innerText(), '保留首页草稿');
    await page.goForward();
    assert.equal(await active(), 'knowledge');
    assert.equal(await page.locator('#schemeLibraryNav').count(), 0);
    await page.locator('.brand-copy').click();
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#homeAttachBtn').click();
    await chooser;
    assert.equal(await page.locator('.attach-menu').count(), 0, 'Homepage paperclip opens the file picker directly');
    await page.locator('#researchFiles').setInputFiles(path.resolve(__dirname, '../assets/case-data/research-demo/SAM.xlsx'));
    assert.equal(await page.locator('#homeFiles .case-file .kb-mf-name').textContent(), 'SAM.xlsx');
    const fileDraft = await page.locator('#homeInput').innerText();
    await page.reload();
    assert.equal(await page.locator('#homeInput').innerText(), fileDraft);
    assert.equal(await page.locator('#homeFiles .case-file .kb-mf-name').textContent(), 'SAM.xlsx');
    await page.locator('#homeSendBtn').click();
    assert.equal(await page.locator('.session-files').count(), 0);
    assert.match(await page.locator('#chatStream .is-user').innerText(), /SAM\.xlsx/);
    assert.equal(await page.locator('#chatStream .is-user').count(), 1);
    await page.locator('.task-options').first().click();
    await page.locator('[data-task-action="rename"]').click();
    await page.locator('#sessionEditName').fill('重命名研究');
    await page.locator('[form="sessionEditForm"]').click();
    assert.equal(await page.title(), '重命名研究 · 钙钛矿科学发现平台');
    await page.locator('.task-options').first().click();
    await page.locator('[data-task-action="delete"]').click();
    await page.locator('[form="sessionEditForm"]').click();
    assert.equal(await active(), 'home');
    await page.reload();
    assert.equal(await page.locator('.task-link').count(), 4);
    await page.goto(url + '#conversation/not-found');
    assert.equal(await active(), 'home');
    await page.goto(url + '#conversation/interface');
    assert.equal(await active(), 'conversation');
    assert.match(await page.locator('#chatStream').innerText(), /NiOx/);

    // Shared REE editor: real references, atomic blocks, structured drafts and no slash menu.
    await page.locator('#newTaskBtn').click();
    await page.waitForFunction(() => window.PVKKnowledge.getReferences().length > 0);
    assert.equal(await page.locator('#homeInput').getAttribute('contenteditable'), 'true');
    assert.deepEqual(await page.locator('#homeSendBtn svg').evaluate((svg) => {
      const style = getComputedStyle(svg);
      return [style.width, style.height, style.strokeWidth];
    }), ['16px', '16px', '1.75px']);
    assert.equal(await page.locator('#homeForm .at-hints').count(), 0);
    assert.doesNotMatch(await page.locator('body').innerText(), /交互演示|AI 建议需结合实验验证|从一个研究问题开始/);
    await page.locator('#homeInput').fill('/');
    assert.equal(await page.locator('.attach-menu, .attach-submenu').count(), 0);
    await page.locator('#homeInput').fill('研究 ');
    await page.locator('#homeInput').press('End');
    await page.keyboard.type('@');
    assert.equal(await page.locator('.attach-menu, .attach-submenu, .mention-block').count(), 0);
    assert.equal(await page.locator('#homeInput').innerText(), '研究 @');
    await page.locator('[data-view="knowledge"]').click();
    await page.locator('.brand-copy').click();
    assert.equal(await page.locator('#homeInput').innerText(), '研究 @');
    await page.reload();
    assert.equal(await page.locator('#homeInput').innerText(), '研究 @');
    await page.locator('#homeSendBtn').click();
    const sentReferences = await page.evaluate(() => {
      const id = decodeURIComponent(location.hash.slice(14));
      return JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find((session) => session.id === id).messages[0].references;
    });
    assert.deepEqual(sentReferences, []);
    await page.locator('#chatInput').pressSequentially('@');
    assert.equal(await page.locator('.attach-menu, .attach-submenu, .mention-block').count(), 0);
    await page.reload();
    assert.equal(await page.locator('#chatInput').innerText(), '@');
    await page.locator('#attachBtn').click();
    await page.locator('#researchFiles').setInputFiles(path.resolve(__dirname, '../assets/case-data/research-demo/SAM.xlsx'));
    await page.waitForFunction(() => document.querySelector('#chatFiles .kb-mf-name')?.textContent === 'SAM.xlsx');
    assert.equal(await page.locator('#chatInput').innerText(), '@', 'Uploads never insert file names into text');
    assert.equal(await page.locator('.mention-block').count(), 0);
    await page.reload();
    assert.equal(await page.locator('#chatFiles .kb-mf-name').textContent(), 'SAM.xlsx');
    await page.locator('[data-task="stability"]').click();
    assert.equal(await page.locator('#chatFiles .case-file').count(), 0, 'Pending attachments belong to their conversation');
    await page.locator('.task-link').first().click();
    assert.equal(await page.locator('#chatFiles .kb-mf-name').textContent(), 'SAM.xlsx');
    await page.locator('#chatFiles .case-file').hover();
    await page.locator('[data-remove-chat-file="SAM.xlsx"]').click();
    assert.equal(await page.locator('#chatFiles .case-file').count(), 0);
    await page.locator('#chatInput').fill('');
    assert.equal(await page.locator('#sendBtn').isDisabled(), true);
    await page.locator('#attachBtn').click();
    await page.locator('#researchFiles').setInputFiles(path.resolve(__dirname, '../assets/case-data/research-demo/SAM.xlsx'));
    await page.waitForFunction(() => document.querySelector('#chatFiles .case-file'));
    await page.locator('#sendBtn').click();
    assert.equal(await page.locator('#chatFiles .case-file').count(), 0);
    assert.equal(await page.locator('#chatStream .is-user .case-file .kb-mf-name').last().textContent(), 'SAM.xlsx');
    await page.locator('#chatInput').fill('');
    await page.locator('#chatInput').evaluate((input) => {
      const data = new DataTransfer();
      data.setData('text/plain', '纯文本\n第二行'); data.setData('text/html', '<b>富文本</b>');
      input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
    });
    assert.match(await page.locator('#chatInput').innerText(), /纯文本\n第二行/);
    assert.equal(await page.locator('#chatInput b').count(), 0);
    await page.reload();
    assert.match(await page.locator('#chatInput').innerText(), /纯文本\n第二行/);
    await page.locator('#newTaskBtn').click();
    await page.locator('#homeInput').pressSequentially('@');
    assert.equal(await page.locator('.attach-menu, .attach-submenu').count(), 0);
    await page.locator('#newTaskBtn').click();

    for (const [width, height] of [[375, 812], [812, 375], [900, 700], [1440, 480]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url + '#home');
      assert.equal(await active(), 'home');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Home overflow at ${width}×${height}`);
      await page.locator('#homeInput').fill('');
      await page.locator('#homeInput').pressSequentially('@');
      assert.equal(await page.locator('.attach-menu, .attach-submenu, .mention-block').count(), 0, `No inline references at ${width}×${height}`);
      await page.locator('#homeInput').fill('');
      if (width === 375) { await page.locator('#toast').evaluate((el) => el.classList.remove('show')); await page.screenshot({ path: path.resolve(__dirname, '../previews/home-mobile.png'), fullPage: true, animations: 'disabled' }); }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url + '#home');
    assert.equal(await active(), 'home');
    assert.deepEqual(errors, []);
    console.log('PASS: homepage, plain-text @ input, file cards, attachment removal/send/restore, drafts, paste, IME, sessions, navigation and responsive layouts.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
