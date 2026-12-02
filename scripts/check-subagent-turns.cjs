const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 960 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    await page.locator('#startCompleteCase').click(); await page.locator('#homeSendBtn').click();
    const row = index => page.locator(`#chatStream [data-message-index="${index}"]`);
    const messages = () => page.locator('#subagentPanel .subagent-message').evaluateAll(nodes => nodes.map(node => ({ agent: node.dataset.subagent, sequence: Number(node.dataset.sequence), text: node.innerText })));
    const showProcess = async index => {
      await row(index).locator('details').evaluateAll(nodes => nodes.forEach(node => { node.open = true; }));
    };
    await showProcess(1);
    await row(1).locator('button.agent-pill[data-open-agent="data"]').click();
    assert.equal(await page.locator('#subagentPanel').isVisible(), true);
    assert.deepEqual((await messages()).map(item => item.sequence), [1004, 1005, 1006, 1007, 1008, 1009]);
    await row(1).locator('button.agent-pill[data-open-agent="interface"]').first().click();
    assert.deepEqual((await messages()).map(item => item.sequence), [1004, 1005, 1006, 1007, 1008, 1009], 'Every capsule in one turn shows all its agents');
    // Seed a complete saved case, including an independent material-analysis turn.
    const history = await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      const id = PVKWorkbenchContext.get().id;
      const old = saved.sessions.find(session => session.id === id);
      Object.assign(old, PVKDemoCases.history('stability', id));
      delete old.recipeSelection;
      delete old.subagentWorkbench;
      return saved;
    });
    await page.addInitScript(saved => {
      if (sessionStorage.getItem('test-scoped-history')) return;
      localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved));
      sessionStorage.setItem('test-scoped-history', 'seeded');
    }, history);
    await page.reload();
    const rounds = await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      return saved.sessions.find(s => s.id === PVKWorkbenchContext.get().id).messages.map((m, index) => ({ index, step: m.step, run: m.layerCompositionRunId, role: m.role }));
    });
    const first = rounds.find(m => m.role === 'assistant' && m.step === 1 && !m.run).index;
    const third = rounds.find(m => m.role === 'assistant' && m.step === 3 && !m.run).index;
    const layer = rounds.find(m => m.run).index;
    for (const [index, expected] of [[first, [1004, 1005, 1006, 1007, 1008, 1009]], [third, [3002, 3003, 3004, 3005, 3006, 3007]]]) {
      await showProcess(index);
      const buttons = row(index).locator('button.agent-pill[data-open-agent]');
      for (let n = 0; n < await buttons.count(); n++) {
        await buttons.nth(n).click();
        assert.deepEqual((await messages()).map(item => item.sequence), expected);
      }
      await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
      assert.deepEqual((await messages()).map(item => item.sequence), expected, 'Progress refresh retains the viewed turn');
    }
    await showProcess(layer);
    await row(layer).locator('button.agent-pill').first().press('Enter');
    const layerMessages = await messages();
    assert.equal(layerMessages.length, 4);
    assert.ok(layerMessages.every(item => item.agent === 'composition' && item.sequence > 1009 && item.sequence < 3002));
    await page.reload();
    assert.deepEqual(await messages(), layerMessages, 'Reload preserves the selected turn without widening to history');
    await page.locator('#tab-interface').click();
    assert.equal(await page.locator('#subagentPanel').isVisible(), false);
    await page.locator('#workbenchAgentToggle').click();
    assert.deepEqual(await messages(), layerMessages);
    await page.setViewportSize({ width: 2560, height: 720 });
    await showProcess(first);
    await row(first).locator('button.agent-pill').first().press('Space');
    assert.deepEqual((await messages()).map(item => item.sequence), [1004, 1005, 1006, 1007, 1008, 1009]);
    // Other demo workflows associate calls by request text rather than sequence metadata.
    await page.locator('[data-task="interface"]').click();
    const samFirst = page.locator('#chatStream .assistant-row').first();
    await samFirst.locator('details').evaluateAll(nodes => nodes.forEach(node => { node.open = true; }));
    await samFirst.locator('button.agent-pill[data-open-agent="data"]').click();
    assert.deepEqual((await messages()).map(item => item.sequence), [1006, 1007, 1008, 1009, 1010, 1011]);
    const samLast = page.locator('#chatStream .assistant-row').last();
    await samLast.locator('details').evaluateAll(nodes => nodes.forEach(node => { node.open = true; }));
    await samLast.locator('button.agent-pill').first().click();
    assert.deepEqual((await messages()).map(item => item.sequence), [3002, 3003, 3004, 3005]);
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await page.locator('#subagentPanel').isVisible(), true, 'New conversations default to the agent tab');
    assert.deepEqual(await messages(), [], 'A different chat cannot inherit the selected turn');
    await page.locator('[data-task="interface"]').click();
    assert.deepEqual((await messages()).map(item => item.sequence), [3002, 3003, 3004, 3005]);
    // A running selected turn admits its replies and other agents, never a later turn.
    const liveSeed = await page.evaluate(() => {
      const first = { role: 'assistant', text: 'First answer', workflow: [{ title: '数据与界面处理', delegations: [
        { id: 'data', sequence: 10 }, { id: 'interface', sequence: 20 }
      ], chips: [] }] };
      const next = { role: 'assistant', text: 'Second answer', workflow: [{ title: '后续处理', delegations: [{ id: 'data', sequence: 30 }], chips: [] }] };
      window.testAgentSession = { id: 'test-live-agent-turn', title: 'Live agent test', layers: [], files: [], messages: [{role:'user',text:'First question'}, first, {role:'user',text:'Second question'}, next], subagents: [
        {id:'data', state:'running', messages:[{role:'request', text:'当前请求', sequence:10}]},
        {id:'interface', state:'queued', messages:[]}
      ] };
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      saved.sessions.push(window.testAgentSession);
      return saved;
    });
    const livePage = await browser.newPage({viewport:{width:1920,height:900}, reducedMotion:'reduce'});
    livePage.on('pageerror', error => errors.push(error.message));
    const liveMessages = () => livePage.locator('#subagentPanel .subagent-message').evaluateAll(nodes => nodes.map(n => ({sequence:Number(n.dataset.sequence)})));
    await livePage.addInitScript(saved => { if (!sessionStorage.getItem('live-seeded')) { localStorage.setItem('pvk.conversations.v1', JSON.stringify({version:1,demoCatalogVersion:15,sessions:[saved.sessions.find(s=>s.id==='test-live-agent-turn')]})); sessionStorage.setItem('live-seeded','1'); } }, liveSeed);
    await livePage.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/test-live-agent-turn');
    await livePage.waitForSelector('.view-conversation.active');
    await livePage.evaluate(() => PVKSubagents.open('data', undefined, 1));
    assert.deepEqual((await liveMessages()).map(item => item.sequence), [10]);
    const liveUpdate = await livePage.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
      const testAgentSession = saved.sessions.find(s => s.id === 'test-live-agent-turn');
      testAgentSession.subagents[0].messages.push({role:'assistant',text:'当前回复',sequence:11}, {role:'request',text:'下一轮请求',sequence:30});
      testAgentSession.subagents[1].messages.push({role:'request',text:'当前界面请求',sequence:20}, {role:'assistant',text:'当前界面回复',sequence:21});
      return saved;
    });
    await livePage.addInitScript(saved => { if (!sessionStorage.getItem('live-updated')) { localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved)); sessionStorage.setItem('live-updated','1'); } }, liveUpdate);
    await livePage.reload();
    await livePage.waitForSelector('#subagentPanel:not([hidden])');
    assert.deepEqual((await liveMessages()).map(item => item.sequence), [10, 11, 20, 21]);
    await livePage.close();
    assert.deepEqual(errors, []);
    console.log('PASS: any process capsule opens all agents from only its turn; old/new turns, layer analysis, refresh, persistence, keyboard and desktop sizes.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
