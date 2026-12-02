// Resource-center behavior in double-click and HTTP demos, using real browser storage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createServer } = require('node:http');
let playwright;
try { playwright = require('playwright-core'); }
catch { playwright = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')); }
const readDownload = require('./read-test-download.cjs');
const root = path.resolve(__dirname, '..');
const wordBytes = fs.readFileSync(path.join(root, 'assets/case-data/research-demo/稳定性文献阅读清单.docx'));
const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) throw new Error('Invalid path');
    const types = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.css': 'text/css;charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file));
  } catch { res.statusCode = 404; res.end(); }
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await playwright.chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    for (const [mode, url] of [['file', pathToFileURL(path.join(root, 'index.html')).href], ['http', `http://127.0.0.1:${server.address().port}/`]]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      let activeGroup = null;
      const groupRoot = () => page.locator(`[data-resource-session="${activeGroup}"]`);
      const rows = () => (activeGroup ? groupRoot() : page.locator('#kbMineList')).locator('[data-doc-id]');
      const fileRow = (name) => rows().filter({ has: page.locator('.kb-mf-name', { hasText: name }) });
      const fileAction = async (name, action) => {
        if (!await fileRow(name).isVisible()) await fileRow(name).locator('..').locator('..').locator('[data-kb-action="toggle-files"][aria-expanded="false"]').click();
        await fileRow(name).locator('[data-kb-action="more"]').click();
        await page.locator(`#kbFileMenu [data-kb-action="${action}"]`).click();
      };
      const ready = async () => { await page.waitForFunction(() => document.querySelector('#kbMineList')?.getAttribute('aria-busy') === 'false'); };
      const openGroup = async (id) => { activeGroup = id; await page.locator('#kbSearch').fill(''); await page.evaluate((id) => { location.hash = '#resources/' + encodeURIComponent(id); }, id); await page.waitForURL('**#resources/' + id); await groupRoot().waitFor(); for (const toggle of await groupRoot().locator('[data-kb-action="toggle-files"][aria-expanded="false"]').all()) await toggle.click(); };
      const library = async () => { activeGroup = null; await page.locator('#kbSearch').fill(''); await page.evaluate(() => { location.hash = '#resources'; }); };
      await page.goto(url + '#knowledge'); await ready();
      assert.equal(await page.locator('#kbTitle').innerText(), '资料库');
      assert.equal(await page.locator('.kb-platform-card').count(), 0);
      assert.equal(await page.locator('[data-resource-session]').count(), 3);
      assert.equal(await page.locator('.view-knowledge table').count(), 0);
      assert.equal(await page.locator('.view-knowledge .ui-page-header button, .view-knowledge .ui-page-header p, #kbSubtitle, #kbListTitle, #kbKind').count(), 0);
      assert.equal(await page.locator('.view-knowledge .ui-page-header input[type=search]').count(), 1);
      assert.equal(await rows().count(), 24, 'All session files are retained');
      assert.equal(await rows().locator('.kb-mf-fmt > img.file-type-icon').count(), 24, 'All formats use the same file icon family');
      const checkFileRows = async () => assert.equal(await page.locator('#kbMineList [data-doc-id]:visible').evaluateAll((files) => files.every((file) => {
        const icon = file.querySelector('.kb-mf-fmt').getBoundingClientRect(), name = file.querySelector('.kb-mf-name').getBoundingClientRect(), button = file.querySelector('button').getBoundingClientRect();
        const center = rect => rect.top + rect.height / 2;
        const previous = file.previousElementSibling;
        return icon.width === 24 && icon.height === 24 && !file.hidden && file.querySelectorAll('button').length === 1 && file.querySelector('button').dataset.kbAction === 'more' && icon.right <= name.left && name.right <= button.left && Math.abs(center(name) - center(button)) < 1 && (!previous || file.getBoundingClientRect().top >= previous.getBoundingClientRect().bottom);
      })), true, 'Each file occupies one full row with icon/name on the left and preview on the right');
      await checkFileRows();
      assert.equal(await rows().locator('.kb-mf-size').count(), 0, 'Resource rows omit file sizes');
      const checkCollapsed = async () => assert.equal(await page.locator('[data-resource-category]').evaluateAll((sections) => sections.every((section) => {
        const rows = [...section.querySelectorAll('[data-doc-id]')], toggle = section.querySelector('[data-kb-action="toggle-files"]');
        return rows.filter((row) => !row.hidden).length === Math.min(5, rows.length) && (rows.length > 5 ? toggle?.textContent === '显示更多' && toggle.getAttribute('aria-expanded') === 'false' && document.getElementById(toggle.getAttribute('aria-controls')) === section.querySelector('.kb-session-files') : !toggle);
      })), true, 'Every category defaults to five files with the accurate hidden count');
      await checkCollapsed();
      assert.equal(await page.locator('.kb-session h2 a').count(), 3);
      assert.equal(await page.locator('.kb-session .ui-section-head [data-kb-action="upload"]').count(), 0);
      assert.equal(await page.locator('.kb-session .ui-section-head button').count(), 0);
      assert.equal(await page.locator('.kb-session-link > svg[aria-hidden="true"]').count(), 3, 'Conversation headings include a decorative message bubble icon');
      const stability = page.locator('[data-resource-session="stability"]');
      for (const section of await page.locator('[data-resource-session]').all()) assert.deepEqual(await section.locator('.kb-category-head h3').allTextContents(), ['我的上传', '对话输出', '模型训练']);
      assert.equal(await stability.locator('[data-resource-category="user"] [data-doc-id]').count(), 6);
      assert.equal(await stability.locator('[data-resource-category="ai"] [data-doc-id]').count(), 2);
      assert.equal(await stability.locator('[data-resource-category="training"] [data-doc-id]').count(), 3);
      assert.deepEqual(await stability.locator('[data-resource-category="training"] [data-doc-id]').evaluateAll((files) => files.map((file) => file.dataset.origin)), ['user', 'ai', 'ai']);
      assert.equal(await rows().locator('.kb-file-origin').count(), 0, 'Resource rows omit provenance labels');
      assert.equal(await page.locator('[data-resource-session="knowledge"] [data-resource-category="training"] [data-doc-id]').count(), 0, 'Teaching calculations remain regular files');
      assert.equal(await page.locator('[data-resource-session="knowledge"] [data-resource-category="training"] .kb-category-empty').isVisible(), true);
      assert.equal(await page.locator('.kb-session-count, .kb-category-head > span').count(), 0, 'Session and category headings omit file counts');
      const titleLink = stability.locator('h2 a');
      await titleLink.hover();
      assert.match(await titleLink.evaluate((el) => getComputedStyle(el).textDecorationLine), /underline/);
      await titleLink.click();
      await page.waitForURL('**#conversation/stability');
      await page.locator('[data-view="knowledge"]').click();
      await checkCollapsed();
      const toggle = stability.locator('[data-kb-action="toggle-files"]');
      await toggle.focus(); await page.keyboard.press('Enter');
      assert.equal(await stability.locator('[data-doc-id]:visible').count(), 11);
      assert.equal(await toggle.innerText(), '显示更少');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      assert.equal(await toggle.evaluate((el) => el === document.activeElement), true, 'Expanding retains keyboard focus');
      assert.equal(await page.locator('[data-resource-session="interface"] [data-doc-id]:visible').count(), 8, 'Categories in other conversations remain collapsed');
      await page.keyboard.press('Space');
      assert.equal(await stability.locator('[data-doc-id]:visible').count(), 10);
      assert.equal(await toggle.innerText(), '显示更多');
      assert.equal(await toggle.evaluate((el) => {
        const section = el.closest('section'), last = section.querySelectorAll('[data-doc-id]')[4].getBoundingClientRect(), rect = el.getBoundingClientRect();
        return rect.top >= last.bottom && Math.abs(rect.left - section.getBoundingClientRect().left) < 1;
      }), true, 'Disclosure sits at the bottom left');
      const firstRow = stability.locator('[data-doc-id]').first();
      await page.locator('#kbTitle').hover();
      const idleBackground = await firstRow.evaluate((el) => getComputedStyle(el).backgroundColor);
      await firstRow.hover(); await page.waitForTimeout(200);
      assert.notEqual(await firstRow.evaluate((el) => getComputedStyle(el).backgroundColor), idleBackground, 'Each file row highlights on hover');
      for (const width of [375, 768, 1000, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await checkFileRows();
        assert.equal(await stability.locator('.kb-session-body').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length), width > 1100 ? 3 : width > 600 ? 2 : 1, 'Categories reflow from three columns to two and one');
        assert.equal(await stability.locator('.kb-session-body').evaluate((el) => {
          const columns = [...el.children].map((column) => column.getBoundingClientRect());
          return columns.every((column) => column.width > 0 && column.right <= el.getBoundingClientRect().right + 1) && (innerWidth <= 1100 || columns.every((column) => Math.abs(column.top - columns[0].top) < 1));
        }), true, 'Wide layouts align all three category headings on one row without overflow');
        assert.equal(await stability.locator('.kb-file-category').evaluateAll((sections) => sections.slice(1).every((section) => {
          const style = getComputedStyle(section);
          return style.borderInlineStartWidth === '0px' && style.borderBlockStartWidth === '0px';
        })), true, 'Categories have no dividers at any layout width');
        assert.equal(await stability.locator('[data-doc-id]:visible').count(), 10);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (mode === 'file' && width === 375) await page.screenshot({ path: path.join(root, 'previews/resources-list-mobile.png'), fullPage: true });
      }
      await page.reload(); await ready();
      assert.equal(await stability.locator('[data-doc-id]:visible').count(), 10, 'Reload starts each category collapsed');
      assert.equal(await page.locator('[data-resource-session]').evaluateAll((sections) => sections.every((section, i) => { const head=section.querySelector('h2').getBoundingClientRect(); const card=section.querySelector('[data-doc-id]').getBoundingClientRect(); return card.top >= head.bottom && (!i || section.getBoundingClientRect().top >= sections[i-1].getBoundingClientRect().bottom); })), true);
      await page.locator('#kbSearch').fill('SAM筛选纪要-v3');
      assert.equal(await page.locator('[data-resource-session]').count(), 1, 'Search includes generated filenames');
      assert.equal(await page.locator('[data-doc-id]:visible').count(), 1, 'Search surfaces a file beyond the original first row');
      assert.equal(await page.locator('.kb-session-count, .kb-category-head > span').count(), 0);
      assert.equal(await page.locator('[data-kb-action="toggle-files"]:visible').count(), 0);
      await page.locator('#kbSearch').fill('');
      if (mode === 'file') await page.screenshot({ path: path.join(root, 'previews/resources-desktop.png'), fullPage: true });
      await openGroup('stability');
      assert.equal(await rows().count(), 11, 'Seven inputs, two chart PDFs and two PDF report versions');
      assert.equal(await rows().locator('.kb-mf-size').count(), 0);
      assert.equal(await rows().locator('button:not([data-kb-action="more"])').count(), 0);
      await fileAction('science_aef1620_sm_excerpts.pdf', 'preview');
      assert.equal(await page.locator('#kbPreview object').getAttribute('type'), 'application/pdf');
      const preview = page.locator('#kbPreview');
      assert.deepEqual(await preview.locator('[data-kb-action]').evaluateAll((buttons) => buttons.map((button) => button.dataset.kbAction)), ['close'], 'Preview exposes only close');
      assert.match(await preview.locator('object').getAttribute('data'), /#toolbar=0$/);
      assert.equal(await preview.locator('footer, .ui-dialog-meta').count(), 0);
      assert.equal(await preview.locator(':scope > .card-h .ui-card-heading h2').innerText(), 'science_aef1620_sm_excerpts.pdf');
      assert.equal(await preview.locator(':scope > .card-b > object').count(), 1, 'File content uses the shared card body');
      if (mode === 'file') await page.screenshot({ path: path.join(root, 'previews/resources-preview-card.png') });
      await page.keyboard.press('Escape');
      const inputDownload = page.waitForEvent('download'); await fileAction('science_aef1620_sm_excerpts.pdf', 'download');
      assert.match(readDownload(await (await inputDownload).path(), 'input.pdf'), /F\s*₄/);
      await fileAction('器件设计报告-v1.pdf', 'preview');
      assert.equal(await page.locator('#kbPreview object').getAttribute('type'), 'application/pdf');
      await page.keyboard.press('Escape');
      await fileAction('组分整理数据.xlsx', 'preview');
      assert.match(await page.locator('#kbPreview .kb-preview-text').innerText(), /Cs[\s\S]*MA[\s\S]*F_4/);
      await page.keyboard.press('Escape');

      // Menus, previews and disclosure must not move the page frame or scroll position.
      const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const frame = () => page.locator('#kbMineList').evaluate(el => {
        const rect = el.getBoundingClientRect();
        return [scrollX, scrollY, rect.x, rect.y, rect.width];
      });
      for (const [width, height] of [[1280, 580], [375, 667]]) {
        await page.setViewportSize({ width, height });
        const trigger = fileRow('science_aef1620_sm_excerpts.pdf').locator('[data-kb-action="more"]');
        await trigger.scrollIntoViewIfNeeded();
        await trigger.evaluate(el => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 180, behavior: 'instant' }));
        await settle();
        const before = await frame();
        await trigger.click(); await settle();
        assert.deepEqual(await frame(), before, 'Opening the more menu leaves page geometry and scroll unchanged');
        assert.deepEqual(await page.locator('#kbFileMenu [role="menuitem"]').allTextContents(), ['预览', '在对话中查看', '下载']);
        assert.equal(await page.locator('#kbFileMenu').evaluate(el => {
          const rect = el.getBoundingClientRect();
          return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
        }), true, 'Menu stays inside the viewport');
        if (mode === 'file') await page.screenshot({ path: path.join(root, `previews/resources-more-${width}.png`) });
        await page.keyboard.press('End');
        assert.equal(await page.locator('#kbFileMenu [data-kb-action="download"]').evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Home');
        await page.keyboard.press('Escape'); await settle();
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
        assert.deepEqual(await frame(), before, 'Dismissing a menu restores focus without scrolling');
        await trigger.press('ArrowDown');
        await page.locator('#kbFileMenu [data-kb-action="preview"]').click(); await settle();
        assert.deepEqual(await frame(), before, 'A modal preview preserves page width and scroll');
        await page.locator('#kbPreview [data-kb-action="close"]').click(); await settle();
        assert.deepEqual(await frame(), before, 'Closing a preview preserves page width and scroll');
        assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
        const disclosure = stability.locator('[data-resource-category="user"] [data-kb-action="toggle-files"]');
        await disclosure.scrollIntoViewIfNeeded();
        await disclosure.evaluate(el => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 180, behavior: 'instant' }));
        await settle();
        const beforeDisclosure = await frame();
        await disclosure.click(); await settle();
        assert.deepEqual(await frame(), beforeDisclosure, 'Collapsing a file group does not scroll the page');
        await disclosure.click(); await settle();
        assert.deepEqual(await frame(), beforeDisclosure, 'Expanding a file group does not scroll the page');
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      for (const [name, role, step] of [['science_aef1620_sm_excerpts.pdf', 'user', 1], ['组分整理数据.xlsx', 'assistant', 1], ['器件设计报告-v1.pdf', 'assistant', 2]]) {
        const expectedIndex = await page.evaluate(({ role, step }) => PVKSessionFiles.list().find(s => s.id === 'stability').messages.findIndex(m => m.role === role && m.step === step), { role, step });
        assert.ok(expectedIndex >= 0);
        await fileAction(name, 'source');
        await page.waitForURL('**#conversation/stability');
        await page.waitForFunction(index => document.activeElement?.dataset.messageIndex === String(index), expectedIndex);
        const target = page.locator(`#chatStream [data-message-index="${expectedIndex}"]`);
        assert.equal(await target.evaluate(el => {
          const row = el.getBoundingClientRect(), flow = el.closest('.chat-flow').getBoundingClientRect();
          return row.bottom > flow.top && row.top < flow.bottom;
        }), true, 'Source action reveals the exact input or output message');
        await page.locator('[data-view="knowledge"]').click(); await openGroup('stability');
      }
      if (mode === 'file') {
        await page.screenshot({ path: path.join(root, 'previews/resources-session-desktop.png'), fullPage: true });
        for (const [width, height] of [[375, 812], [768, 1000], [1000, 768], [1440, 1000]]) {
          await page.setViewportSize({ width, height });
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No page overflow at ${width}`);
          if (width === 375) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(root, 'previews/resources-session-mobile.png'), fullPage: true }); }
        }
      }
      await library(); await openGroup('interface');
      assert.ok(await fileRow('SAM筛选纪要-v1.docx').count()); assert.ok(await fileRow('SAM筛选纪要-v3.docx').count());
      await library(); await openGroup('knowledge');
      assert.equal(await fileRow('器件设计报告-v1.pdf').count(), 0, 'Files are isolated by conversation');
      const dataDownload = page.waitForEvent('download'); await fileAction('F4教学示例核算表.xlsx', 'download');
      assert.match(readDownload(await (await dataDownload).path(), 'data.xlsx'), /教学示例/);
      await page.keyboard.press('Escape');
      await groupRoot().locator('.kb-session-link').click();
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('pvk:attach-file', { detail: { inputId: 'chatInput' } })));
      const text = '# 测试资料\n独有检索词ABC123\n<script>window.injected=true</script>';
      const filename = '验证<例>ABC123.docx';
      await page.locator('#researchFiles').setInputFiles({ name: filename, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: wordBytes });
      await page.waitForFunction((name) => JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find((s) => s.id === 'knowledge').files.some((f) => f.name === name && f.resourceId), filename);
      await page.locator('[data-view="knowledge"]').click(); await openGroup('knowledge');
      await page.locator('#kbSearch').fill('ABC123'); assert.equal(await rows().count(), 1);
      await fileAction(filename, 'preview');
      assert.match(await page.locator('#kbPreviewContent').innerText(), /暂不支持预览/);
      assert.equal(await page.evaluate(() => window.injected), undefined);
      await page.keyboard.press('Escape');
      const uploadDownload = page.waitForEvent('download'); await fileAction(filename, 'download');
      assert.deepEqual(fs.readFileSync(await (await uploadDownload).path()), wordBytes);
      await page.reload(); await ready();
      assert.equal(await fileRow(filename).count(), 1, 'Uploads survive reload on their session route');
      assert.equal(await fileRow(filename).count(), 1, 'Closing the preview preserves the original file');

      // Simulate a real document left by the former knowledge page; preserve its bytes.
      await page.evaluate(async (base64) => {
        const db = await new Promise((resolve) => { const r = indexedDB.open('perovskite-knowledge-v1', 1); r.onsuccess = () => resolve(r.result); });
        await new Promise((resolve, reject) => { const tx = db.transaction('documents', 'readwrite'); tx.objectStore('documents').put({ id: 'legacy-user', title: '历史上传.docx', text: '历史文件原文', blob: new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) }); tx.oncomplete = resolve; tx.onabort = reject; }); db.close();
      }, wordBytes.toString('base64'));
      await page.goto(url + '#resources'); await page.reload(); await ready(); await openGroup('unassigned');
      assert.equal(await fileRow('历史上传.docx').count(), 1);
      await fileRow('历史上传.docx').locator('[data-kb-action="more"]').click();
      assert.equal(await page.locator('#kbFileMenu [data-kb-action="source"]').isDisabled(), true, 'Files without a source message do not jump to an unrelated conversation');
      await page.keyboard.press('Escape');
      await fileAction('历史上传.docx', 'preview');
      assert.equal(await page.locator('.kb-preview-text').innerText(), '历史文件原文');
      assert.equal(await page.locator('#kbPreview [data-kb-action="assign"]').count(), 0);
      await page.locator('#kbPreview [data-kb-action="close"]').click();
      await page.reload(); await ready(); assert.equal(await fileRow('历史上传.docx').count(), 1);
      await openGroup('interface');

      // Rename the source through the existing sidebar; the resource group follows it immediately.
      const sidebarRow = page.locator('.sess-row').filter({ has: page.locator('[data-task="interface"]') });
      await sidebarRow.hover(); await sidebarRow.locator('.sess-more').click();
      await page.locator('[data-task-action="rename"]').click(); await page.locator('#sessionEditName').fill('已重命名的筛选会话');
      await page.locator('[form="sessionEditForm"]').click();
      assert.equal(await groupRoot().locator('h2').innerText(), '已重命名的筛选会话');
      await groupRoot().locator('.kb-session-link').click();
      assert.equal(await page.locator('.view-conversation.active').count(), 1);
      await page.locator('#chatInput').fill('保留我的草稿');
      await page.locator('[data-view="knowledge"]').click(); await openGroup('interface');
      await groupRoot().locator('.kb-session-link').click(); assert.equal(await page.locator('#chatInput').innerText(), '保留我的草稿');

      // Conversation attachment input now saves the actual file rather than its filename alone.
      await page.locator('#newTaskBtn').click();
      await page.locator('#homeInput').fill('验证会话资料归属');
      await page.locator('#researchFiles').setInputFiles({ name: '会话原文件.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: wordBytes });
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).homeFiles.some((f) => f.resourceId));
      await page.locator('#homeSendBtn').click();
      const sessionId = await page.evaluate(() => PVKWorkbenchContext.get().id);
      await page.locator('[data-view="knowledge"]').click(); await openGroup(sessionId);
      assert.equal(await rows().count(), 1, 'Attachment is deduplicated between session files and message references');
      await fileAction('会话原文件.docx', 'preview');
      assert.match(await page.locator('#kbPreviewContent').innerText(), /暂不支持预览/); await page.keyboard.press('Escape');
      await page.reload(); await ready(); assert.equal(await rows().count(), 1);

      // Preview shows content only; original uploads keep their source and download bytes.
      await fileAction('会话原文件.docx', 'preview');
      assert.equal(await page.locator('#kbPreview select, #kbPreview .kb-file-purpose').count(), 0);
      assert.doesNotMatch(await page.locator('#kbPreviewContent').innerText(), /文件用途/);
      assert.equal(await groupRoot().locator('[data-resource-category="user"] [data-doc-id]').count(), 1);
      assert.equal(await groupRoot().locator('[data-resource-category="training"] [data-doc-id]').count(), 0);
      assert.equal(await fileRow('会话原文件.docx').getAttribute('data-origin'), 'user');
      assert.equal(await page.locator('#kbPreview [data-kb-action="download"]').count(), 0);
      await page.keyboard.press('Escape');
      const menuDownload = page.waitForEvent('download'); await fileAction('会话原文件.docx', 'download');
      assert.deepEqual(fs.readFileSync(await (await menuDownload).path()), wordBytes);

      // A reference to an output from a different session survives reload with its content.
      await groupRoot().locator('.kb-session-link').click();
      await page.locator('#chatInput').fill('引用已有核算文件 '); await page.locator('#chatInput').pressSequentially('@');
      await page.locator('.attach-submenu .at-opt').filter({ hasText: 'F4教学示例核算表.xlsx' }).click();
      await page.locator('#sendBtn').click();
      await page.locator('[data-view="knowledge"]').click(); await openGroup(sessionId);
      await page.reload(); await ready();
      assert.equal(await fileRow('F4教学示例核算表.xlsx').count(), 1);
      await fileAction('F4教学示例核算表.xlsx', 'preview');
      assert.match(await page.locator('.kb-preview-text').innerText(), /教学示例/);
      assert.equal(await fileRow('F4教学示例核算表.xlsx').getAttribute('data-origin'), 'ai', 'Referencing AI files preserves the original provenance');
      assert.equal(await groupRoot().locator('[data-resource-category="ai"] [data-doc-id]').count(), 1);
      await page.keyboard.press('Escape');
      await library(); await page.goBack(); await page.waitForURL('**#resources/' + sessionId); activeGroup = sessionId;
      assert.equal(await fileRow('会话原文件.docx').count(), 1);
      const iconTypes = { pdf: 'pdf', xlsx: 'xlsx', docx: 'docx' };
      await page.evaluate(async ({ id, extensions }) => { await PVKResources.captureFiles(extensions.map((ext) => new File(['icon fixture'], `图标验证.${ext}`)), id); }, { id: sessionId, extensions: Object.keys(iconTypes) });
      await page.locator('#kbSearch').fill('图标验证');
      for (const [ext, glyph] of Object.entries(iconTypes)) {
        const card = fileRow('图标验证.' + ext);
        assert.match(await card.locator('.file-type-icon').getAttribute('src'), new RegExp(`/file-types/${glyph}\\.svg$`));
        assert.equal(await card.locator('.kb-mf-size').count(), 0);
      }
      await page.waitForFunction(() => Array.from(document.querySelectorAll('#kbMineList .file-type-icon')).every((img) => img.complete && img.naturalWidth > 0));
      if (mode === 'file') await page.screenshot({ path: path.join(root, 'previews/resources-file-icons.png'), fullPage: true });
      assert.deepEqual(errors, []);
      console.log(`PASS ${mode}: session grouping, inputs/outputs, preview with close only, menu downloads, upload bytes, isolation, legacy files, references, rename, drafts, history and responsive layout.`);
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch((error) => { console.error(error); server.close(); process.exitCode = 1; });
