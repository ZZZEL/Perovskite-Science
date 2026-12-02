const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.join(root, 'index.html')).href;
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')));
    const geometry = locator => locator.evaluateAll(cards => cards.map(card => {
      const properties = (el, names) => {
        const style = getComputedStyle(el);
        return Object.fromEntries(names.map(name => [name, style[name]]));
      };
      return {
        body: properties(card, ['width', 'height', 'padding', 'gridTemplateColumns', 'gridTemplateRows', 'columnGap', 'rowGap', 'backgroundColor', 'border', 'borderRadius', 'textAlign']),
        icon: properties(card.querySelector('.kb-mf-fmt'), ['width', 'height']),
        nameTrack: properties(card.querySelector('.kb-mf-open'), ['width', 'height']),
        name: properties(card.querySelector('.kb-mf-name'), ['font', 'color', 'height', 'textAlign']),
        format: properties(card.querySelector('.kb-mf-size'), ['font', 'color', 'textAlign'])
      };
    }));
    const upload = async () => {
      const chooser = page.waitForEvent('filechooser');
      await page.locator('#attachBtn').click();
      await (await chooser).setFiles(path.join(root, 'assets/case-data/research-demo/SAM.xlsx'));
      await page.locator('#chatFiles .case-file').waitFor();
    };
    await page.goto(url + '#conversation/stability');
    const standard = (await geometry(page.locator('#chatStream .case-file')))[0];
    assert.equal(standard.body.width, '192px');
    assert.equal(standard.body.height, '50px');
    assert.equal(standard.body.padding, '4px 8px');
    assert.equal(standard.body.columnGap, '8px');
    assert.equal(standard.body.rowGap, '0px');
    assert.equal(standard.body.gridTemplateRows, '20px 20px');
    assert.equal(standard.body.textAlign, 'left');
    assert.equal(standard.format.textAlign, 'left');
    assert.ok(await page.locator('#chatStream [data-device-report]').count() > 0, 'Real generated reports are included');
    for (const id of ['stability', 'interface', 'knowledge']) {
      await page.locator(`[data-task="${id}"]`).click();
      const cards = await geometry(page.locator('#chatStream .case-file'));
      assert.ok(cards.length > 0);
      cards.forEach(card => assert.deepEqual(card, standard, `${id}: message files and generated outputs use the standard body`));
      assert.equal(await page.locator('#chatStream .case-file[data-file-card-preview][tabindex="0"]').count(), cards.length, `${id}: every message-flow file card accepts keyboard and pointer preview`);
    }
    assert.equal(await page.locator('#chatStream .is-user .case-files').evaluateAll(strips => strips.every(strip => {
      const bubble = strip.nextElementSibling.getBoundingClientRect(), row = strip.getBoundingClientRect();
      return row.width <= bubble.width + 1 && Math.abs(row.right - bubble.right) <= 1 && strip.scrollLeft === 0;
    })), true, 'User attachment strips align to the right message bubble and do not exceed it');

    await page.locator('#newTaskBtn').click();
    await page.locator('[data-home-example="stability"]').click();
    const homeCards = page.locator('#homeFiles .case-file');
    (await geometry(homeCards)).forEach(card => assert.deepEqual(card, standard, 'Removable home cards preserve the standard body'));
    for (const [width, height] of [[1920, 900], [2560, 1200], [1920, 480]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('#homeFiles').evaluate(list => getComputedStyle(list).gap), '8px', 'Pending files share the message-file gap');
      (await geometry(homeCards)).forEach(card => assert.deepEqual(card, standard, 'Geometry is unchanged at supported widths and variable heights'));
      assert.equal(await homeCards.evaluateAll(cards => cards.every(card => {
        const name = card.querySelector('.kb-mf-name').getBoundingClientRect();
        const meta = card.querySelector('.kb-mf-size').getBoundingClientRect();
        const box = card.getBoundingClientRect();
        return Math.abs(meta.top - name.bottom) < 1 && name.top >= box.top + 4 && meta.bottom <= box.bottom - 4;
      })), true, 'Two text rows fit without extra interline spacing');
      assert.equal(await page.locator('#homeFiles').evaluate(list => {
        const card = list.firstElementChild.getBoundingClientRect();
        const box = list.getBoundingClientRect();
        const editor = list.nextElementSibling.getBoundingClientRect();
        const allowed = list.offsetHeight - list.clientHeight + 1;
        return box.bottom - card.bottom <= allowed;
      }), true, `${width}: attachment strip adds no space below its cards`);
      assert.equal(await page.locator('#homeFiles').evaluate(list => {
        const editor = list.nextElementSibling;
        const tools = editor.nextElementSibling;
        const firstGap = editor.getBoundingClientRect().top - list.getBoundingClientRect().bottom;
        const secondGap = tools.getBoundingClientRect().top - editor.getBoundingClientRect().bottom;
        return firstGap > 0 && Math.abs(firstGap - secondGap) <= 1;
      }), true, `${width}: homepage files, editor and toolbar have matching vertical gaps`);
      assert.equal(await homeCards.evaluateAll(cards => cards.every(card => {
        const format = card.querySelector('.kb-mf-size'), name = card.querySelector('.kb-mf-name');
        const range = document.createRange(); range.selectNodeContents(format);
        return getComputedStyle(format).textAlign === 'left' && Math.abs(range.getBoundingClientRect().left - name.getBoundingClientRect().left) < 1;
      })), true, `${width}: home format text aligns with the filename, independent of the centered hero`);
      assert.equal(await homeCards.evaluateAll(cards => cards.every(card => {
        const button = card.querySelector('.file-card-remove');
        const body = card.getBoundingClientRect(), action = button.getBoundingClientRect();
        const icon = button.querySelector('.ui-icon').getBoundingClientRect();
        return Math.abs(action.top - body.top) <= 1 && Math.abs(action.right - body.right) <= 1 && action.width === 20 && action.height === 20 && icon.width === 16 && icon.height === 16 && getComputedStyle(button).position === 'absolute';
      })), true, `${width}: compact 20px removal aligns with the upper-right rounded corner`);
      // Compare the same actual card with and without its overlay: no layout shift.
      assert.equal(await homeCards.evaluateAll(cards => cards.every(card => {
        const measure = () => [card, ...card.querySelectorAll('.kb-mf-fmt, .kb-mf-open, .kb-mf-name, .kb-mf-size')].map(el => {
          const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height];
        });
        const before = JSON.stringify(measure()), button = card.querySelector('.file-card-remove');
        button.remove(); const after = JSON.stringify(measure()); card.append(button);
        return before === after;
      })), true, 'Adding a remove button cannot change the card body');
      await page.locator('#homeInput').focus();
      await page.mouse.move(0, 0);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await homeCards.evaluateAll(cards => cards.every(card => getComputedStyle(card.querySelector('.file-card-remove')).opacity === '0')), true, 'Controls stay hidden at rest');
      await homeCards.first().hover();
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#homeFiles .case-file .file-card-remove')).opacity === '1');
      assert.equal(await homeCards.first().locator('.file-card-remove').evaluate(button => getComputedStyle(button).opacity), '1', `${width}: hover reveals the current card control`);
      await page.mouse.move(0, 0);
      await homeCards.first().locator('.file-card-remove').focus();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await homeCards.first().locator('.file-card-remove').evaluate(button => ({ active: document.activeElement === button, focused: button.closest('.case-file').matches(':focus-within'), opacity: getComputedStyle(button).opacity })), { active: true, focused: true, opacity: '1' }, `${width}: keyboard focus reveals the control`);
      await page.locator('#homeInput').focus();
      await page.locator('#homeFiles').evaluate(list => { list.scrollLeft = list.scrollWidth; });
      await homeCards.last().hover();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await homeCards.last().locator('.file-card-remove').evaluate(button => {
        const rect = button.getBoundingClientRect(), clip = button.closest('.case-files').getBoundingClientRect();
        return rect.top >= clip.top && rect.right <= clip.right + 1 && button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      }), true, 'Corner controls remain visible and clickable at the scroll edge');
      await homeCards.first().hover();
      await page.screenshot({ path: path.join(root, `previews/file-cards-${width}-${height}.png`), fullPage: true });
    }
    await page.setViewportSize({ width: 1920, height: 900 });
    const first = await homeCards.first().getAttribute('aria-label');
    await homeCards.first().hover();
    await homeCards.first().locator('button').click();
    assert.equal((await saved()).homeFiles.some(file => file.name === first), false);
    await page.reload();
    assert.equal((await saved()).homeFiles.some(file => file.name === first), false);

    await page.locator('#newTaskBtn').click();
    await page.locator('#homeInput').fill('资料卡片校验');
    await page.locator('#homeSendBtn').click();
    await upload();
    (await geometry(page.locator('#chatFiles .case-file'))).forEach(card => assert.deepEqual(card, standard, 'Chat uploads reuse the same body'));
    let session = (await saved()).sessions[0];
    const id = session.id, metadata = session.pendingFiles[0];
    assert.ok(metadata.resourceId, 'Uploaded resource identity is retained');
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('#chatFiles .case-file').count(), 0, 'Draft files are isolated by session');
    await page.locator(`[data-task="${id}"]`).click();
    await page.reload();
    assert.equal(await page.locator('#chatFiles .kb-mf-name').textContent(), 'SAM.xlsx');
    assert.equal((await saved()).sessions.find(s => s.id === id).pendingFiles[0].resourceId, metadata.resourceId);
    await page.locator('#chatFiles .case-file').hover();
    await page.locator('#chatFiles .file-card-remove').click();
    assert.equal(await page.locator('#chatFiles').isVisible(), false);
    assert.equal(await page.locator('#chatInput').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('#sendBtn').isDisabled(), true);
    await upload();
    assert.equal(await page.locator('#sendBtn').isDisabled(), false, 'Files-only messages can be sent');
    await page.locator('#sendBtn').click();
    assert.equal(await page.locator('#chatFiles').isVisible(), false);
    assert.equal(await page.locator('#chatStream .case-file .kb-mf-name').last().textContent(), 'SAM.xlsx');
    session = (await saved()).sessions.find(s => s.id === id);
    assert.deepEqual(session.messages.at(-2).references, [{ cat: 'file', id: 'SAM.xlsx', text: 'SAM.xlsx' }]);

    await page.locator('[data-view="knowledge"]').click();
    await page.waitForFunction(() => document.querySelector('#kbMineList').getAttribute('aria-busy') === 'false');
    assert.ok(await page.locator('.kb-file-row').count() > 0);
    assert.equal(await page.locator('.kb-file-row .case-file').count(), 0, 'Library keeps its file-row exception');
    assert.equal(await page.locator('.kb-file-row').evaluateAll(rows => rows.every(row => {
      const name = row.querySelector('.kb-mf-name').textContent;
      const template = document.createElement('template'); template.innerHTML = PVKFiles.icon(name);
      return row.querySelector('.file-type-icon').getAttribute('src') === template.content.querySelector('img').getAttribute('src');
    })), true, 'Library rows use exactly the same file-icon entry');
    assert.equal(await page.locator('.case-file .file-type-icon').evaluateAll(icons => icons.every(icon => icon.complete && icon.naturalWidth > 0)), true);

    const read = name => fs.readFileSync(path.join(root, name), 'utf8');
    assert.doesNotMatch(read('assets/home.css') + read('assets/responsive.css') + read('styles.css'), /\.attachment-(?:chip|list)|\.data-(?:card|file)\b/);
    assert.doesNotMatch(read('assets/layout.css') + read('assets/components.css'), /\.kb-mf-(?:foot|operation|act)\b|\.kb-mine-grid\b|repeat\(3, var\(--file-card-row\)\)/);
    assert.doesNotMatch(read('assets/composer.css'), /padding-inline-end|composer-file-remove/);
    assert.deepEqual(errors, []);
    console.log('PASS: content-sized 192x50px card bodies, 4/8px padding, 8px group/icon gaps, no extra text gap; corner controls, hover/focus, scroll edges, shared icons, removal, persistence and files-only send at >=1920px with variable heights.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
