const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 580 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href + '#home');
    const names = () => page.locator('#homeFiles .kb-mf-name').allTextContents();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')));
    const cases = await page.evaluate(() => PVKDemoCases.cases.map(script => ({ id: script.id, text: script.steps[0].user, files: script.steps[0].files || [] })));

    for (const script of cases) {
      await page.locator(`[data-home-example="${script.id}"]`).click();
      assert.equal(await page.locator('.view.active').getAttribute('data-view-panel'), 'home');
      assert.equal(await page.locator('#homeInput').innerText(), script.text);
      assert.deepEqual(await names(), script.files, 'A case prefills only the first turn attachments');
      assert.equal(await page.locator('#homeInput .mention-block[data-cat="file"]').count(), 0, 'No duplicate inline file chips');
      assert.equal((await saved()).sessions.length, 3, 'Prefilling does not start a conversation');
      await page.reload();
      assert.deepEqual(await names(), script.files, 'Attachments survive reload');
    }

    // User uploads survive case switches and retain their original resource metadata.
    await page.locator('#newTaskBtn').click();
    await page.locator('#researchFiles').setInputFiles(path.join(root, 'assets/case-data/research-demo/SAM.xlsx'));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('pvk.conversations.v1')).homeFiles.some(file => file.resourceId));
    const upload = (await saved()).homeFiles[0];
    for (const script of cases) {
      await page.locator(`[data-home-example="${script.id}"]`).click();
      assert.deepEqual(await names(), [...new Set([upload.name, ...script.files])]);
      assert.equal((await saved()).homeFiles.find(file => file.name === upload.name).resourceId, upload.resourceId);
    }

    // A case with no first-turn files clears prior demo attachments, preserving uploads.
    await page.evaluate(() => { PVKDemoCases.get('knowledge').steps[0].files = []; });
    await page.locator('[data-home-example="knowledge"]').click();
    assert.deepEqual(await names(), [upload.name]);
    await page.locator('#homeFiles .case-file').hover();
    await page.locator('#homeFiles [data-remove-home-file]').click();
    assert.deepEqual(await names(), []);
    assert.equal(await page.locator('#homeFiles').isVisible(), false);
    await page.reload();

    await page.locator('[data-home-example="interface"]').click();
    const script = cases.find(item => item.id === 'interface');
    await page.locator('#homeInput').fill(script.text + '\n补充实验条件');
    assert.deepEqual(await names(), script.files, 'Text editing keeps attachments');
    await page.reload();
    assert.deepEqual(await names(), script.files);

    // Removing a required attachment cannot silently attach it again when sending.
    await page.locator('#homeInput').fill(script.text);
    await page.locator('#homeFiles .case-file').first().hover();
    await page.locator('#homeFiles [data-remove-home-file]').first().click();
    const remaining = await names();
    await page.locator('#homeSendBtn').click();
    let session = (await saved()).sessions[0];
    assert.equal(session.caseStudy, undefined);
    assert.deepEqual(session.files.map(file => file.name), remaining);
    assert.deepEqual(session.messages[0].references.filter(ref => ref.cat === 'file').map(ref => ref.id), remaining);

    // A complete case sends the files exactly once and begins its existing workflow.
    await page.locator('#newTaskBtn').click();
    assert.equal(await page.locator('#homeFiles').isVisible(), false);
    await page.locator('[data-home-example="interface"]').click();
    await page.locator('#homeSendBtn').click();
    session = (await saved()).sessions[0];
    assert.equal(session.caseStudy.id, 'interface');
    assert.equal(session.caseStudy.cursor, 1);
    assert.deepEqual(session.messages[0].files, script.files);
    assert.deepEqual(session.messages[0].references.filter(ref => ref.cat === 'file').map(ref => ref.id), script.files);
    assert.deepEqual((await saved()).homeFiles, []);
    assert.equal(await page.locator('#chatStream .is-user').first().locator('.case-file').count(), script.files.length);

    // Earlier saved inline attachments migrate to cards without losing uploaded metadata.
    await page.locator('#newTaskBtn').click();
    const legacy = await saved();
    legacy.homeDraft = '保留旧版草稿 SAM.xlsx';
    legacy.homeDraftParts = [{ text: '保留旧版草稿 ' }, { cat: 'file', id: upload.name, text: upload.name }];
    legacy.homeFiles = [upload];
    await page.addInitScript(state => {
      if (sessionStorage.getItem('pvk.case-files-migration-test')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(state));
      sessionStorage.setItem('pvk.case-files-migration-test', '1');
    }, legacy);
    await page.reload();
    assert.deepEqual(await names(), [upload.name]);
    assert.equal(await page.locator('#homeInput').innerText(), '保留旧版草稿 ');
    assert.equal((await saved()).homeFiles[0].resourceId, upload.resourceId);

    const legacyChat = await saved();
    const oldSession = legacyChat.sessions.find(item => item.id === 'knowledge');
    oldSession.draftParts = [{ text: '保留对话草稿 ' }, { cat: 'file', id: upload.name, text: upload.name }, { cat: 'document', id: 'old-reference', text: '旧资料名称' }];
    oldSession.files.push(upload);
    await page.addInitScript(state => {
      if (sessionStorage.getItem('pvk.chat-files-migration-test')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(state));
      sessionStorage.setItem('pvk.chat-files-migration-test', '1');
    }, legacyChat);
    await page.reload();
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('#chatInput').innerText(), '保留对话草稿 旧资料名称');
    assert.equal(await page.locator('#chatFiles .kb-mf-name').textContent(), upload.name);
    assert.equal(await page.locator('.mention-block, .attach-submenu').count(), 0);
    assert.equal((await saved()).sessions.find(item => item.id === 'knowledge').pendingFiles[0].resourceId, upload.resourceId);
    await page.reload();
    assert.equal(await page.locator('#chatFiles .kb-mf-name').textContent(), upload.name, 'Legacy files migrate only once');

    await page.locator('#newTaskBtn').click();
    await page.locator('[data-home-example="stability"]').click();
    for (const [width, height] of [[1280, 580], [1440, 480], [375, 812], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('#homeFiles .case-file').evaluateAll(cards => cards.every(card => {
        const rect = card.getBoundingClientRect(), list = card.parentElement.getBoundingClientRect();
        return rect.height <= list.height && rect.width <= list.width;
      })), true, 'Shared cards fit the attachment row');
      if (width > 800) {
        const hero = await page.locator('.hero').boundingBox();
        assert.ok(hero.y >= 0 && hero.y + hero.height <= height, `${width}x${height}: selected case and send action fit short desktop windows: ${JSON.stringify(hero)}`);
      }
      await page.screenshot({ path: path.join(root, `previews/home-case-files-${width}.png`), fullPage: true });
    }
    assert.deepEqual(errors, []);
    console.log('PASS: homepage case files, switching, user uploads, metadata, edits, reload, removal, sending, legacy drafts and responsive shared cards.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
