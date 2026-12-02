const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    const current = () => page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      return data.sessions.find(session => location.hash.endsWith('/' + session.id));
    });
    const onlyAgents = async () => {
      assert.equal(await page.locator('#composerAgentPanel').count(), 0);
      assert.equal(await page.locator('#composerAgentViewToggle').count(), 0);
      assert.equal(await page.locator('#workbenchShell').isVisible(), true);
      assert.equal(await page.locator('#subagentPanel').isVisible(), true);
      assert.deepEqual(await page.locator('.workbench-tab:visible').allTextContents(), ['智能体']);
      assert.equal(await page.locator('#workbenchAgentToggle').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('.workbench-agent-divider').isVisible(), false);
    };
    const settle = () => page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      // Use the actual current session held by the process via the public settle API.
      // Navigation settles that session synchronously without replacing saved state.
      document.querySelector('[data-task="' + data.sessions.find(s => location.hash.endsWith('/' + s.id)).id + '"]').click();
    });
    const sendNext = async () => {
      const next = await page.evaluate(() => {
        const data = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
        const session = data.sessions.find(s => location.hash.endsWith('/' + s.id));
        return PVKDemoCases.forSession(session).steps[session.caseStudy.cursor].user;
      });
      await page.locator('#chatInput').fill(next);
      await page.locator('#sendBtn').click();
    };
    await page.goto(url + '#home');
    await page.locator('#homeInput').fill('请记录我的实验需求');
    await page.locator('#homeSendBtn').click();
    await onlyAgents();
    assert.equal((await current()).tab, 'agents');
    assert.equal(await page.locator('.workbench-agent-avatars [data-state="running"]').count(), 0);
    await page.locator('#workbenchCollapse').click();
    assert.equal(await page.locator('#composerAgentPanel').count(), 0);
    assert.equal(await page.locator('#chatInput').isVisible(), true);
    await page.screenshot({ path: path.resolve(__dirname, '../previews/composer-without-agent-card.png') });
    await page.reload();
    await page.locator('.view-conversation.active').waitFor();
    assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'Explicit collapse survives reload');
    await page.locator('#workbenchReopen').click();
    await onlyAgents();
    await page.setViewportSize({ width: 1920, height: 480 });
    assert.equal(await page.locator('#subagentPanel').isVisible(), true);
    await page.setViewportSize({ width: 1920, height: 900 });

    await page.goto(url + '#home');
    await page.locator('[data-home-example="interface"]').click();
    await page.locator('#homeSendBtn').click();
    await onlyAgents();
    assert.equal((await current()).caseStudy?.id, 'interface');
    // The first autonomous workflow begins with planning and retrieval.
    await page.waitForTimeout(2200);
    assert.equal(await page.locator('.workbench-agent-avatars [data-state="running"]').count(), 0);
    const dataAvatar = page.locator('.workbench-agent-avatars [data-agent-identity="data"]');
    await page.waitForFunction(() => document.querySelector('.workbench-agent-avatars [data-agent-identity="data"]').dataset.state === 'running');
    await page.waitForFunction(() => document.querySelector('#workbenchAgentToggle').dataset.avatarMotion === 'running');
    const ring = () => dataAvatar.evaluate(node => ({ transform: getComputedStyle(node, '::after').transform,
      animation: getComputedStyle(node, '::after').animationName, borderWidth: getComputedStyle(node, '::after').borderTopWidth,
      borderStyle: getComputedStyle(node, '::after').borderTopStyle, glyph: getComputedStyle(node.querySelector('svg')).transform }));
    const before = await ring();
    await page.waitForTimeout(100);
    const after = await ring();
    assert.equal(before.animation, 'spin-rot');
    assert.equal(before.borderStyle, 'solid');
    assert.ok(parseFloat(before.borderWidth) > 0, 'The running rim must visibly paint, not only rotate');
    assert.notEqual(before.transform, after.transform);
    assert.equal(after.glyph, 'none');
    assert.equal(await page.locator('.workbench-agent-avatars [data-state="running"]').count(), 1);
    await page.screenshot({ path: path.resolve(__dirname, '../previews/agent-default-live.png') });
    await page.waitForFunction(() => document.querySelector('.workbench-agent-avatars [data-agent-identity="interface"]').dataset.state === 'running');
    assert.notEqual(await dataAvatar.getAttribute('data-state'), 'running');
    await settle();
    assert.equal(await page.locator('.workbench-agent-avatars [data-state="running"]').count(), 0);
    assert.equal(await page.locator('#workbenchAgentToggle').getAttribute('aria-selected'), 'true', 'New results retain agent selection');
    assert.equal(await page.locator('#tab-interface').isVisible(), true, 'Only actual results introduce a result tab');

    await sendNext(); // Matrix delivery does not invoke a child agent.
    await page.waitForTimeout(2200);
    assert.equal(await page.locator('.workbench-agent-avatars [data-state="running"]').count(), 0);
    await settle();
    await page.locator('#tab-interface').click();
    await page.reload();
    await page.locator('.view-conversation.active').waitFor();
    assert.equal(await page.locator('#tab-interface').getAttribute('aria-selected'), 'true', 'User result selection survives reload');
    assert.deepEqual(errors, []);
    console.log('PASS: default agent-only workspace, collapse/reload, short height, actual data/interface call rings, stationary glyphs, completion and result selection persistence.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
