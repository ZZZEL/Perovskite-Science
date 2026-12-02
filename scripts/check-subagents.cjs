const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const panel = page.locator('#subagentContent');
  const node = id => panel.locator(`[data-route-agent="${id}"]`);
  const choose = id => node(id).click();
  const active = () => page.locator('.subagent-conversation:visible').getAttribute('data-active-agent');
  const checkHeader = async () => {
    assert.equal(await page.locator('.subagent-header').count(), 0);
    assert.equal(await page.locator('#subagentHeading').textContent(), '智能体交互');
    assert.equal(await page.locator('.subagent-toolbar #subagentToggle').count(), 1, 'One disclosure moves between the main header and graph');
    assert.equal(await page.locator('.conversation-toolbar').count(), 0, 'No separate conversation control remains');
    assert.equal(await page.evaluate(() => {
      const main = document.querySelector('.conversation-header'), bounds = main.getBoundingClientRect();
      const headers = [main, document.querySelector('.workbench-header')]
        .filter(node => node?.getClientRects().length);
      const controls = headers.flatMap(node => [...node.querySelectorAll('#subagentToggle, #subagentViewToggle, #workbenchOpen, #workbenchCollapse, .workbench-tab')])
        .filter(node => node.getClientRects().length);
      const softEdge = getComputedStyle(main, '::after');
      const overview = document.querySelector('#subagentPanel.is-overview:not([hidden])');
      const card = overview?.getBoundingClientRect();
      const agentPanel = document.querySelector('#subagentPanel:not([hidden])');
      const graph = agentPanel?.querySelector('.agent-route');
      const graphBox = graph?.getBoundingClientRect();
      const cardControls = [...(agentPanel?.querySelectorAll('.subagent-toolbar button') || [])];
      return headers.every(node => {
        const gap = card ? parseFloat(getComputedStyle(overview.closest('.workbench-column')).rowGap) || 0 : 0;
        const box = node.getBoundingClientRect(), top = card && node.matches('.workbench-header') ? card.bottom + gap : bounds.top;
        return Math.abs(box.top - top) < 1 && box.height === 44;
      })
        && controls.every(node => {
          const box = node.getBoundingClientRect(), header = node.closest('.conversation-header, .workbench-header, .subagent-toolbar').getBoundingClientRect();
          return box.height === 32 && Math.abs(box.top + box.height / 2 - header.top - header.height / 2) <= 1;
        })
        && (!agentPanel || Math.abs(graphBox.top - agentPanel.getBoundingClientRect().top - parseFloat(getComputedStyle(agentPanel).borderTopWidth || 0)) < 1)
        && (!graph || getComputedStyle(agentPanel.querySelector('.subagent-toolbar')).position === 'absolute')
        && cardControls.every(node => { const box = node.getBoundingClientRect(); return box.height === 32 && box.top >= graphBox.top && box.bottom <= graphBox.bottom && box.right <= graphBox.right; })
        && getComputedStyle(main).borderBottomWidth === '0px' && softEdge.backgroundImage.includes('linear-gradient') && softEdge.backdropFilter.includes('blur');
    }), true, 'Headers keep their common height; overview precedes the result header and only the main header uses a blurred gradient edge');
  };
  const checkSections = async () => {
    await checkHeader();
    assert.equal(await page.locator('#workbenchPane').isVisible(), true);
    assert.equal(await page.locator('.workbench-tab.active').count(), 1);
    assert.equal(await page.locator('.workbench-row-split').isVisible(), true);
    assert.equal(await page.evaluate(() => {
      const shell = document.querySelector('#workbenchShell').getBoundingClientRect();
      const result = document.querySelector('#workbenchResults').getBoundingClientRect();
      const center = document.querySelector('.conversation-center').getBoundingClientRect();
      const drawer = document.querySelector('#subagentPanel').getBoundingClientRect();
      const toggle = document.querySelector('#subagentToggle').getBoundingClientRect();
      return Math.abs(result.width - shell.width) < 1
        && drawer.right <= result.left && drawer.left >= center.right - 1
        && Math.abs(drawer.top - center.top) < 1
        && Math.abs(drawer.height - result.height) < 1
        && drawer.right - toggle.right <= 8 && toggle.right <= drawer.right && toggle.top >= drawer.top && toggle.bottom <= drawer.bottom
        && getComputedStyle(document.querySelector('#subagentPanel')).position === 'relative';
    }), true, 'Agent interactions occupy a separate workbench region left of results with an internal top-right control');
  };
  try {
    await page.goto(url + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    const toggle = page.locator('#subagentToggle');
    assert.equal(await panel.isVisible(), false, 'Agent interactions default to collapsed');
    assert.equal(await toggle.isVisible(), true);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await toggle.getAttribute('aria-controls'), 'subagentContent');
    assert.equal(await toggle.innerText(), '智能体');
    await checkHeader();
    assert.equal(await toggle.locator('.agent-stack-avatar').count(), 3, 'Actual participating children appear in the avatar stack');
    assert.equal(await toggle.locator('.agent-stack-avatar').evaluateAll(nodes => nodes.every((node, index) => {
      const box = node.getBoundingClientRect(), previous = nodes[index - 1]?.getBoundingClientRect();
      return box.width === 24 && box.height === 24 && (!previous || box.left < previous.right);
    })), true, 'Avatars are compact and overlap');
    assert.equal(await page.locator('#workbenchShell').getAttribute('data-sections'), 'results');
    await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
    assert.equal(await panel.isVisible(), false, 'Progress does not override default collapse');
    await page.setViewportSize({ width: 1200, height: 900 });
    assert.equal(await toggle.evaluate(node => {
      const box = node.getBoundingClientRect(), bounds = document.querySelector('.conversation-center').getBoundingClientRect();
      return box.right <= bounds.right && box.left >= bounds.left && box.top >= bounds.top && box.top < bounds.top + 48;
    }), true, 'Disclosure sits at the top right of the conversation with the sidebar');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/agents-collapsed-1200.png'), animations: 'disabled' });
    const resultBefore = await page.locator('.workbench-column').boundingBox();
    const readingBefore = await page.locator('.conversation-columns').boundingBox();
    await toggle.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await panel.isVisible(), true);
    const viewToggle = page.locator('#subagentViewToggle');
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    assert.equal(await panel.locator('.agent-route').isVisible(), true);
    assert.equal(await panel.locator('.subagent-detail').isVisible(), false);
    assert.equal(await page.locator('#subagentSplit').isVisible(), false, 'Overview does not reserve a full-height column');
    await checkHeader();
    assert.deepEqual(await page.locator('.conversation-columns').boundingBox(), readingBefore, 'The integrated overview preserves the entire reading area');
    assert.equal(await page.locator('#subagentPanel').evaluate(node => {
      const root = node.closest('.workbench-column').getBoundingClientRect();
      const graph = node.getBoundingClientRect(), shell = document.querySelector('#workbenchShell');
      return graph.height > 0 && graph.height < 150 && Math.abs(graph.width - root.width) < 1
        && Math.abs(root.left - graph.left) < 1 && Math.abs(graph.top - root.top) < 1
        && node.parentElement.nextElementSibling === shell && Math.abs(graph.bottom - shell.getBoundingClientRect().top) < 1
        && getComputedStyle(node).position === 'relative' && getComputedStyle(node).boxShadow === 'none'
        && getComputedStyle(node).borderRadius === '0px' && getComputedStyle(node).borderTopWidth === '0px'
        && getComputedStyle(node).backgroundColor === getComputedStyle(node.closest('.workbench-column')).backgroundColor;
    }), true, 'The full-width overview joins the workbench above its labels without a floating frame or gap');
    assert.deepEqual(await page.locator('.workbench-column').boundingBox(), resultBefore);
    await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview', 'Progress preserves overview');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview', 'Overview persists after reload');
    await page.evaluate(() => { location.hash = '#conversation/knowledge'; });
    await page.waitForFunction(() => document.querySelector('#subagentPanel').hidden);
    assert.equal(await toggle.isVisible(), false, 'A conversation without child activity has no overview entry');
    await page.evaluate(() => { location.hash = '#conversation/stability'; });
    await page.waitForFunction(() => document.querySelector('#subagentPanel').dataset.mode === 'overview');
    for (const [width, height] of [[1440, 900], [989, 533], [375, 667], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const route = document.querySelector('#subagentPanel .agent-route'), canvas = route.querySelector('.agent-route-canvas');
        return Number(route.querySelector('.agent-route-wires').getAttribute('width')) === canvas.clientWidth
          && route.scrollWidth <= route.clientWidth;
      });
      await checkHeader();
      assert.equal(await page.locator('.subagent-detail').isVisible(), false);
      assert.equal(await page.locator('#subagentPanel').evaluate(node => {
        const box = node.getBoundingClientRect(), root = node.closest('.workbench-column').getBoundingClientRect();
        const shell = document.querySelector('#workbenchShell').getBoundingClientRect();
        const header = document.querySelector('.conversation-header').getBoundingClientRect();
        const flow = document.querySelector('.conversation-columns').getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(node.closest('.workbench-column')).rowGap) || 0;
        return Math.abs(box.top - root.top) < 1 && Math.abs(root.right - box.right) < 1
          && Math.abs(flow.top - header.bottom) < 1 && Math.abs(box.width - shell.width) < 1 && box.left >= root.left
          && Math.abs(shell.top - box.bottom - gap) < 1
          && box.height < 150 && node.querySelector('.agent-route').scrollWidth <= node.clientWidth;
      }), true, `Overview fills the workbench width above its label bar without covering content at ${width}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (width === 989) await page.screenshot({ path: path.resolve(__dirname, '../previews/agents-overview-989.png'), animations: 'disabled' });
    }
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.locator('#workbenchCollapse').click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    assert.equal(await panel.locator('.agent-route').isVisible(), true);
    assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'The independent overview card does not reopen results');
    await checkHeader();
    await page.locator('#workbenchOpen').click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview', 'Result disclosure preserves overview');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/agents-overview-1200.png'), animations: 'disabled' });
    await viewToggle.press('Enter');
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'expanded');
    const expandedAnchor = await toggle.boundingBox();
    const expandedModule = await page.locator('#subagentPanel').boundingBox();
    assert.equal(await page.locator('.conversation-layout > #subagentPanel').count(), 1, 'Agents have their own column outside the result workbench');
    assert.deepEqual(await page.locator('#workbenchShell').boundingBox(), resultBefore, 'Opening preserves the outer workbench geometry');
    assert.ok(expandedAnchor.x + expandedAnchor.width <= expandedModule.x + expandedModule.width
      && expandedAnchor.y >= expandedModule.y, 'The same disclosure belongs to the expanded module upper-right corner');
    assert.equal(await toggle.locator('.subagent-toggle-collapse').isVisible(), true, 'Expansion replaces the label and avatars with the collapse icon');
    assert.equal(await toggle.locator('.subagent-toggle-label').isVisible(), false);
    assert.equal(await toggle.locator('.agent-avatar-stack').isVisible(), false);
    assert.equal(await toggle.getAttribute('title'), '收起智能体交互');
    await page.screenshot({ path: path.resolve(__dirname, '../previews/agents-expanded-1200.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 1440, height: 960 });
    await checkSections();
    assert.equal(await panel.locator('.agent-route-canvas button, .agent-route-canvas [aria-pressed], .agent-route-canvas [tabindex]').count(), 0, 'No selectable nodes');
    const initialActive = await active();
    await choose('composition');
    assert.equal(await active(), initialActive, 'Clicking does not change automatic emphasis');
    const messages = await page.locator('.subagent-message[data-subagent="composition"]').count();
    assert.ok(messages >= 4);
    assert.equal(await panel.locator('.subagent-message').evaluateAll(messages => messages.every(message => {
      const header = message.firstElementChild;
      return header.classList.contains('subagent-message-meta') && header.querySelector('.subagent-avatar svg')
        && header.querySelector('.subagent-sender').textContent.includes('智能体');
    })), true, 'Every message starts with an avatar and sender name');
    const totalMessages = await panel.locator('.subagent-message').count();
    assert.ok(totalMessages > messages, 'Messages from every agent share the transcript');
    const originalMessage = await panel.locator('.subagent-message').first().elementHandle();
    await page.locator('.subagent-conversation').evaluate(node => { node.scrollTop = 100; });
    await page.waitForFunction(() => document.querySelector('.subagent-conversation').scrollTop === 100);
    const resultTab = await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
    await viewToggle.click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    assert.equal(await page.locator('.subagent-conversation').isVisible(), false);
    assert.equal(await originalMessage.evaluate(node => node === document.querySelector('.subagent-message')), true);
    await viewToggle.click();
    await page.waitForFunction(() => document.querySelector('.subagent-conversation').scrollTop === 100);
    assert.equal(await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), resultTab);
    await toggle.click();
    assert.equal(await panel.isVisible(), false);
    assert.equal(await toggle.evaluate(node => node === document.activeElement), true, 'Collapse returns focus to the disclosure');
    assert.equal(await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab'), resultTab);
    assert.equal(await page.locator('#workbenchShell').evaluate(shell => Math.abs(shell.querySelector('.workbench-results').getBoundingClientRect().width - shell.clientWidth) < 1), true, 'Results use the full workbench when agents collapse');
    await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
    assert.equal(await panel.isVisible(), false, 'Incoming progress respects manual collapse');
    assert.equal(await originalMessage.evaluate(node => node === document.querySelector('.subagent-message')), true, 'Collapse preserves transcript DOM');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await panel.isVisible(), false, 'Manual collapse persists on reload');
    await toggle.click();
    await viewToggle.click();
    assert.equal(await page.locator('.subagent-conversation').evaluate(node => node.scrollTop), 100, 'Reopening restores the reading position');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await active(), initialActive, 'Execution state restores without selection');
    await toggle.click();
    await page.evaluate(() => document.querySelectorAll('#chatStream details').forEach(node => { node.open = true; }));
    const exchange = page.locator('#chatStream [data-open-agent]').first();
    const agent = await exchange.getAttribute('data-open-agent'), sequence = await exchange.getAttribute('data-call-sequence');
    await exchange.click();
    assert.equal(await panel.isVisible(), true, 'A secondary request/reply entry explicitly expands agent interactions');
    assert.equal(await panel.locator(`.subagent-message[data-subagent="${agent}"][data-sequence="${sequence}"]`).evaluate(node => {
      const box = node.getBoundingClientRect(), stream = node.closest('.subagent-conversation').getBoundingClientRect();
      return box.top >= stream.top - 1 && box.top < stream.bottom;
    }), true, 'The entry locates its original request in the merged transcript');
    await checkHeader();
    await page.locator('[data-workbench-tab="retrieval"]').click();
    assert.equal(await active(), initialActive, 'Result selection preserves the live agent stream');
    await checkSections();
    const stream = page.locator('.subagent-conversation');
    const resultPane = page.locator('#workbenchPane');
    await resultPane.evaluate(el => { el.scrollTop = 100; });
    const resultScroll = await resultPane.evaluate(el => el.scrollTop);
    await stream.evaluate(el => { el.scrollTop = 100; });
    const scroll = await stream.evaluate(el => el.scrollTop);
    assert.equal(await resultPane.evaluate(el => el.scrollTop), resultScroll, 'Agent scroll preserves the result position');
    await resultPane.evaluate(el => { el.scrollTop = 0; });
    assert.equal(await stream.evaluate(el => el.scrollTop), scroll, 'Result scroll preserves the agent position');
    await choose('data'); await choose('composition');
    assert.equal(await panel.locator('.subagent-message').count(), totalMessages, 'Locating an agent never filters other messages');
    await stream.evaluate(el => { el.scrollTop = 100; });
    await page.evaluate(() => PVKWorkbenchContext.refreshWorkbench());
    assert.equal(await active(), initialActive);
    assert.equal(await stream.evaluate(el => el.scrollTop), 100, 'Progress preserves the reader position');
    await page.locator('#workbenchCollapse').click();
    assert.equal(await panel.isVisible(), true, 'Result collapse preserves the expanded agent region');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await panel.isVisible(), true, 'Agent expansion persists independently after reload');
    await toggle.click();
    assert.equal(await panel.isVisible(), false);
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'collapsed');
    await toggle.click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'overview');
    await viewToggle.click();
    assert.equal(await page.locator('#subagentPanel').getAttribute('data-mode'), 'expanded');
    await panel.waitFor({ state: 'visible' });
    assert.equal(await panel.isVisible(), true, 'The moved transcript is visible once the expanded column has laid out');
    assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'Agent toggles preserve the closed result workbench');
    await page.locator('#workbenchOpen').click();
    assert.equal(await active(), initialActive);
    assert.equal(await page.locator('.subagent-message[data-subagent="composition"]').count(), messages);
    await page.locator('[data-task="knowledge"]').click();
    assert.equal(await panel.isVisible(), false, 'No lower workbench is reserved without child calls');
    assert.equal(await toggle.isVisible(), false, 'No fabricated avatars in a conversation without children');
    assert.equal(await page.locator('#workbenchShell').getAttribute('data-sections'), 'results');
    assert.equal(await page.locator('.subagent-conversation:visible').count(), 0);
    await checkHeader();
    await page.locator('[data-task="stability"]').click();
    assert.equal(await active(), initialActive);
    for (const [width, height] of [[2560, 960], [1440, 960], [1101, 800], [1024, 768], [907, 533], [812, 375], [375, 812], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await choose('interface'); await choose('composition');
      await checkSections();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No overflow at ${width}`);
      assert.equal(await panel.locator('.subagent-message').evaluateAll(messages => messages.every(message => {
        const header = message.querySelector('.subagent-message-meta'), avatar = header.querySelector('.subagent-avatar');
        const name = header.querySelector('.subagent-sender'), bubble = message.querySelector('.subagent-message-bubble');
        const pill = header.querySelector('.agent-pill--small');
        const h = header.getBoundingClientRect(), a = avatar.getBoundingClientRect(), n = name.getBoundingClientRect();
        const p = pill.getBoundingClientRect();
        return h.bottom <= bubble.getBoundingClientRect().top && Math.abs((a.top + a.bottom - n.top - n.bottom) / 2) < 1
          && !pill.hasAttribute('data-state') && !pill.querySelector('.agent-pill-status')
          && pill.children.length === 2 && p.height === 28 && a.width === 16 && a.height === 16
          && pill.getAttribute('aria-label') === name.textContent && pill.title === name.textContent
          && a.right <= n.left && n.right <= p.right && parseFloat(getComputedStyle(pill).borderRadius) >= p.height / 2
          && getComputedStyle(name).whiteSpace === 'nowrap' && header.scrollWidth <= header.clientWidth;
      })), true, `Static small capsules keep only icon and sender on one row above every bubble at ${width}`);
      if ([1440, 907, 375].includes(width)) await panel.screenshot({ path: path.resolve(__dirname, `../previews/subagents-workbench-${width}.png`), animations: 'disabled' });
    }
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.evaluate(() => PVKSubagents.setConversation({ id: 'merged-timestamps', workbench: { open: true }, subagentWorkbench: { expanded: true, opened: [] }, subagents: [
      { id: 'data', state: 'done', messages: [{ role: 'request', text: '数据请求', time: '10:00:00' }, { role: 'assistant', text: '数据回复', time: '10:00:02' }] },
      { id: 'composition', state: 'done', messages: [{ role: 'request', text: '组分请求', time: '10:00:01' }, { role: 'assistant', text: '组分回复', time: '10:00:03' }] }
    ] }));
    const transcript = () => panel.locator('.subagent-message-bubble p').allTextContents();
    assert.deepEqual(await transcript(), ['数据请求', '组分请求', '数据回复', '组分回复'], 'Timestamped messages merge across agents');
    assert.deepEqual(await panel.locator('.subagent-sender').allTextContents(), ['中心智能体', '中心智能体', '数据智能体', '组分智能体']);
    await choose('interface');
    assert.equal(await panel.locator('.subagent-message').count(), 4, 'An agent with no messages cannot hide existing history');
    await page.evaluate(() => PVKSubagents.setConversation({ id: 'merged-sequences', workbench: { open: true }, subagentWorkbench: { expanded: true, opened: [] }, subagents: [
      { id: 'data', state: 'done', messages: [{ role: 'request', text: '步骤一', sequence: 1 }, { role: 'assistant', text: '步骤四', sequence: 4 }] },
      { id: 'composition', state: 'done', messages: [{ role: 'request', text: '步骤二', sequence: 2 }, { role: 'assistant', text: '步骤三', sequence: 3 }] }
    ] }));
    assert.deepEqual(await transcript(), ['步骤一', '步骤二', '步骤三', '步骤四'], 'Execution sequencing merges across agents');
    await page.evaluate(() => {
      window.mergedTest = { id: 'merged-arrivals', workbench: { open: true }, subagentWorkbench: { expanded: true, opened: [] }, subagents: [
        { id: 'data', state: 'done', messages: Array.from({ length: 12 }, (_, index) => ({ role: 'assistant', text: '已有消息 ' + index })) },
        { id: 'composition', state: 'running', messages: [{ role: 'request', text: '后发请求 <img src=x>' }] }
      ] };
      PVKSubagents.setConversation(window.mergedTest);
    });
    assert.equal(await panel.locator('.subagent-message img').count(), 0, 'Message content remains escaped');
    await stream.evaluate(el => { el.scrollTop = 100; });
    await page.waitForFunction(() => window.mergedTest.subagentWorkbench.followLatest === false);
    await page.evaluate(() => {
      window.mergedTest.subagents[0].messages.push({ role: 'assistant', text: '最新返回' });
      PVKSubagents.setConversation(window.mergedTest);
    });
    assert.deepEqual((await transcript()).slice(-2), ['后发请求 <img src=x>', '最新返回'], 'New messages retain arrival order across agents');
    assert.equal(await stream.evaluate(el => el.scrollTop), 100, 'New arrivals do not interrupt reading older messages');
    await stream.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForFunction(() => window.mergedTest.subagentWorkbench.followLatest === true);
    await page.evaluate(() => {
      window.mergedTest.subagents[1].messages.push({ role: 'assistant', text: '组分最新回复' });
      PVKSubagents.setConversation(window.mergedTest);
    });
    assert.equal(await stream.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop <= 1), true, 'Readers at the bottom follow new messages');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForTimeout(100);
    const arrival = await page.evaluate(() => {
      const original = document.querySelector('.subagent-message');
      window.mergedTest.subagents[1].messages.push({ role: 'assistant', text: '自动到达的演示消息' });
      PVKSubagents.setConversation(window.mergedTest);
      const latest = document.querySelector('.subagent-message:last-child');
      const animation = gsap.getTweensOf(latest)[0];
      PVKSubagents.setConversation(window.mergedTest);
      return {
        sameHistory: original === document.querySelector('.subagent-message'),
        animated: Boolean(animation),
        preservedAnimation: animation === gsap.getTweensOf(latest)[0],
        historyStatic: !gsap.getTweensOf(original).length
      };
    });
    assert.deepEqual(arrival, { sameHistory: true, animated: true, preservedAnimation: true, historyStatic: true }, 'Only new messages animate and ordinary progress never restarts their entrance');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => [...document.querySelectorAll('.subagent-message')].every(node => !gsap.getTweensOf(node).length && !node.style.transform && !node.style.opacity));
    assert.equal(await panel.locator('.subagent-message').evaluateAll(nodes => nodes.every(node => !gsap.getTweensOf(node).length && !node.style.transform && !node.style.opacity)), true, 'Reduced motion clears message animation immediately');
    await page.evaluate(() => {
      window.capsuleExchange = { id: 'capsule-exchange', workbench: { open: true }, subagentWorkbench: { expanded: true, opened: [] }, subagents: [{ id: 'composition', state: 'running', messages: [{ role: 'request', text: '等待当前组分分析返回' }] }] };
      PVKSubagents.setConversation(window.capsuleExchange);
    });
    const requestNode = await panel.locator('.subagent-message').elementHandle();
    assert.equal(await panel.locator('.agent-pill--small[data-state], .agent-pill--small .agent-pill-status').count(), 0, 'Running calls do not add status to identity capsules');
    await page.evaluate(() => {
      window.capsuleExchange.subagents[0].state = 'done';
      window.capsuleExchange.subagents[0].messages.push({ role: 'assistant', text: '组分分析返回，保留原始结果' });
      PVKSubagents.setConversation(window.capsuleExchange);
    });
    assert.equal(await panel.locator('.agent-pill--small').count(), 2);
    assert.equal(await panel.locator('.agent-pill--small[data-state], .agent-pill--small .agent-pill-status').count(), 0, 'Completed calls also keep identity capsules free of status');
    assert.equal(await requestNode.evaluate(node => node === document.querySelector('.subagent-message')), true, 'Call completion preserves the original request DOM');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await panel.screenshot({ path: path.resolve(__dirname, '../previews/subagents-merged.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: merged agent messages, avatar/name headers, display-only nodes and automatic emphasis, independent result scrolling, preserved reading position, collapse, isolation and 8 responsive sizes.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
