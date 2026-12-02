const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.text().startsWith('GSAP target')) errors.push(message.text()); });
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/stability', { waitUntil: 'domcontentloaded' });
    await page.locator('#subagentToggle').click();
    await page.locator('#subagentViewToggle').click();
    const route = page.locator('.agent-route');
    const node = (id) => route.locator(`[data-route-agent="${id}"]`);
    const active = () => page.locator('.subagent-conversation:visible').getAttribute('data-active-agent');
    assert.equal(await route.locator('.agent-route-canvas :is(button, input, select, [tabindex], [aria-pressed], [aria-controls])').count(), 0, 'The graph nodes are entirely display-only');
    const initialActive = await active();
    await node('composition').click();
    assert.equal(await active(), initialActive, 'Clicking nodes never changes the demonstration');
    assert.match(await node('central').getAttribute('aria-label'), /^中心智能体，/);
    assert.equal(await node('central').locator('.agent-pill-status').count(), 1, 'The central capsule uses the same inline status slot');
    assert.ok(['running', 'done', 'queued', 'idle'].includes(await node('central').getAttribute('data-state')));
    assert.equal(await page.locator('#chatStream [data-open-subagent], #chatStream .agent-mention[data-open-agent], button.agent-mention').count(), 0, 'Agent identity labels have no click action; secondary content entries remain separate');
    assert.ok(await page.locator('#chatStream .agent-pill--small').count() > 0, 'Main conversation uses shared identity capsules');
    assert.equal(await page.locator('#chatStream .agent-pill--small').evaluateAll(pills => pills.every(pill =>
      pill.children.length === 2 && !pill.hasAttribute('data-state') && !pill.querySelector('.agent-pill-status')
      && pill.title === pill.textContent && pill.getAttribute('aria-label') === pill.textContent
    )), true, 'Main conversation identity capsules contain only icon and name');
    assert.equal(await page.locator('#chatStream .agent-dispatch-status').count(), 0);
    assert.equal(await page.evaluate(() => {
      const html = '<p>Data Agent 与组分智能体协作，中心智能体汇总。组分 Agent</p><code>Interface Agent</code><a href="#DataAgent">界面智能体</a>';
      const result = PVKAgentRoute.labelHTML(html);
      const template = document.createElement('template');
      template.innerHTML = result;
      return template.content.querySelectorAll('.agent-pill--small').length === 5
        && template.content.querySelector('code').textContent === 'Interface Agent'
        && template.content.querySelector('a').getAttribute('href') === '#DataAgent'
        && PVKAgentRoute.labelHTML(result) === result;
    }), true, 'Chinese/English prose reuses identities without changing code, links or already-rendered capsules');
    await page.evaluate(() => {
      window.routeTestSession = { id: 'first-refresh', workbench: { open: true }, subagentWorkbench: { expanded: true, opened: [] }, subagents: ['data', 'composition', 'interface'].map((id) => ({ id, state: 'idle', messages: [] })) };
      window.PVKSubagents.setConversation(window.routeTestSession);
    });
    assert.equal(await page.locator('.subagent-conversation:visible').count(), 0, 'Idle nodes keep the honest empty state');
    await page.evaluate(() => {
      Object.assign(window.routeTestSession.subagents[1], { state: 'running', messages: [{ role: 'request', text: '首次调用组分智能体' }] });
      window.PVKSubagents.setConversation(window.routeTestSession);
    });
    assert.equal(await active(), 'composition', 'Execution appears automatically with no click');
    await node('interface').click();
    assert.equal(await active(), 'composition', 'Queued nodes are not selectable');
    await page.evaluate(() => {
      window.routeTestSession.subagents[1].state = 'done';
      Object.assign(window.routeTestSession.subagents[0], { state: 'running', messages: [{ role: 'request', text: '随后调用数据智能体' }] });
      window.PVKSubagents.setConversation(window.routeTestSession);
    });
    assert.equal(await active(), 'data', 'The next running agent takes over automatically');

    const setCalls = (states, id = 'route-test') => page.evaluate(({ states, id }) => {
      window.PVKSubagents.setConversation({ id, workbench: { open: true }, subagentWorkbench: { opened: ['composition'], active: 'composition', expanded: true }, subagents: Object.entries(states).map(([id, state]) => ({ id, state, messages: [{ role: 'request', text: '核对当前任务，保留原始记录与测试条件，并整理可供复核的依据。' }, { role: 'assistant', text: '已整理相关记录。保持测试条件一致，核对来源和字段，后续按原始数据继续分析。' }] })) });
    }, { states, id });
    await setCalls({ data: 'done', composition: 'running', interface: 'queued' });
    await page.waitForFunction(() => document.querySelectorAll('.agent-route-packet').length === 3);
    assert.match(await node('data').getAttribute('aria-label'), /已完成/);
    assert.match(await node('composition').getAttribute('aria-label'), /执行中/);
    assert.equal(await node('composition').getAttribute('title'), await node('composition').getAttribute('aria-label'), 'The capsule tooltip follows its actual status');
    assert.match(await node('interface').getAttribute('aria-label'), /等待中/);
    assert.equal(await route.locator('.agent-route-child').evaluateAll((nodes) => nodes.every((el) =>
      el.textContent === el.querySelector('strong').textContent && el.querySelectorAll('.agent-route-dot').length === 3
    )), true, 'Only the name and three status dots are visible');
    await page.waitForFunction(() => window.gsap.getTweensOf(document.querySelector('[data-route-wire="composition"].agent-route-packet')).length > 0);
    await page.waitForFunction(() => window.gsap.getTweensOf(document.querySelector('[data-route-agent="composition"] .agent-route-dot')).length > 0);
    const dotPositions = await node('composition').locator('.agent-route-dot').evaluateAll((dots) => dots.map((dot) => window.gsap.getProperty(dot, 'y')));
    await page.waitForTimeout(160);
    assert.notDeepEqual(await node('composition').locator('.agent-route-dot').evaluateAll((dots) => dots.map((dot) => window.gsap.getProperty(dot, 'y'))), dotPositions, 'Status dots visibly move');
    await page.waitForTimeout(4200);
    assert.equal(await route.evaluate((el) => {
      const wires = [...el.querySelectorAll('.agent-route-wire')];
      return new Set(wires.map((wire) => getComputedStyle(wire).stroke)).size === 1
        && wires.every((wire) => {
          const style = getComputedStyle(wire);
          const packet = el.querySelector(`.agent-route-packet[data-route-wire="${wire.dataset.routeWire}"]`);
          const node = el.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`);
          return style.strokeDasharray !== 'none' && wire.getAttribute('d').includes(' C ')
            && getComputedStyle(packet).stroke === getComputedStyle(node).color
            && style.stroke !== getComputedStyle(packet).stroke;
        });
    }), true, 'All connectors remain gray dashed curves, and transmission dots match each child');
    assert.equal(await node('composition').locator('.agent-route-dot').first().evaluate(el => window.gsap.getTweensOf(el).some(tween => tween.parent.repeat() === -1)), true, 'Running dots remain animated throughout execution');
    assert.equal(await node('data').locator('.agent-route-check').isVisible(), true, 'Completed nodes show a check instead of dots');
    assert.equal(await node('data').locator('.agent-route-dot:visible').count(), 0);
    assert.notDeepEqual(await node('data').evaluate(el => [getComputedStyle(el.querySelector('strong')).color, getComputedStyle(el.querySelector('.agent-route-status')).color]), await node('interface').evaluate(el => [getComputedStyle(el.querySelector('strong')).color, getComputedStyle(el.querySelector('.agent-route-status')).color]), 'Completed and queued nodes have different visual states');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => [...document.querySelectorAll('.agent-route-packet, .agent-route-dot')].every((el) => !window.gsap.getTweensOf(el).length));
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.agent-route-dot')].every((el) => !el.style.transform && !el.style.opacity)), true, 'Reduced motion restores static dots');
    await setCalls({ data: 'done', composition: 'done', interface: 'idle' });
    assert.match(await node('composition').getAttribute('aria-label'), /已完成/);
    assert.match(await node('interface').getAttribute('aria-label'), /未调用/);
    assert.equal(await node('composition').locator('.agent-route-check').isVisible(), true);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await setCalls({ data: 'done', composition: 'running', interface: 'queued' });
    await page.waitForFunction(() => window.gsap.getTweensOf(document.querySelector('[data-route-wire="composition"].agent-route-packet')).length > 0);
    await setCalls({ data: 'done', composition: 'done', interface: 'queued' });
    await page.waitForFunction(() => window.gsap.getTweensOf(document.querySelector('[data-route-wire="composition"].agent-route-packet')).some((tween) => tween.parent.repeat() === 0));
    assert.equal(await node('composition').locator('.agent-route-dot').evaluateAll(dots => dots.every(dot => !window.gsap.getTweensOf(dot).length)), true, 'Completion stops the running dot loop');
    await setCalls({ data: 'done', composition: 'running', interface: 'queued' });
    await page.locator('#subagentToggle').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.agent-route-packet')].every((el) => !window.gsap.getTweensOf(el).length));
    await page.locator('#subagentToggle').click();
    await page.waitForFunction(() => window.gsap.getTweensOf(document.querySelector('[data-route-wire="composition"].agent-route-packet')).length > 0);
    await page.locator('#subagentViewToggle').click();
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const width of [1943, 1440, 1280, 1200, 907, 768, 375, 320]) {
      await page.setViewportSize({ width, height: width === 1280 ? 720 : 960 });
      await page.waitForFunction(() => {
        const el = document.querySelector('.agent-route'), primary = el.querySelector('.agent-route-primary');
        const wires = [...el.querySelectorAll('.agent-route-wire')];
        return wires.length === 3 && wires.every(wire => {
          const origin = wire.getPointAtLength(0), end = wire.getPointAtLength(wire.getTotalLength());
          const child = el.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`);
          return Math.abs(origin.x - primary.offsetLeft - primary.offsetWidth / 2) < 1
            && Math.abs(origin.y - primary.offsetTop - primary.offsetHeight) < 1
            && Math.abs(end.x - child.offsetLeft - child.offsetWidth / 2) < 1
            && Math.abs(end.y - child.offsetTop) < 1;
        });
      });
      assert.equal(await page.locator('.subagent-body').evaluate((body) => {
        const rail = body.querySelector('.agent-route').getBoundingClientRect();
        const detail = body.querySelector('.subagent-detail').getBoundingClientRect();
        const children = [...body.querySelectorAll('.agent-route-child')].map(el => el.getBoundingClientRect());
        return Math.abs(rail.width - body.clientWidth) < 1 && Math.abs(detail.width - body.clientWidth) < 1
          && Math.abs(rail.bottom - detail.top) < 1 && children.every(child => Math.abs(child.top - children[0].top) < 1)
          && !body.querySelector('[role="separator"]');
      }), true, `Horizontal graph sits above the full-width conversation at ${width}`);
      assert.equal(await route.evaluate((el) => {
        const primary = el.querySelector('.agent-route-primary');
        return [...el.querySelectorAll('.agent-route-wire')].every((wire) => {
          const origin = wire.getPointAtLength(0);
          const child = el.querySelector(`[data-route-agent="${wire.dataset.routeWire}"]`);
          const endpoint = wire.getPointAtLength(wire.getTotalLength());
          return Math.abs(origin.x - primary.offsetLeft - primary.offsetWidth / 2) < 1
            && Math.abs(origin.y - primary.offsetTop - primary.offsetHeight) < 1
            && Math.abs(endpoint.x - child.offsetLeft - child.offsetWidth / 2) < 1
            && Math.abs(endpoint.y - child.offsetTop) < 1 && endpoint.y > origin.y;
        });
      }), true, `Connectors descend from the center of the central card and reach each child at ${width}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No page overflow at ${width}`);
      assert.equal(await route.evaluate((el) => getComputedStyle(el).overflowX === 'auto'), true, `Narrow graphs scroll inside their own region at ${width}`);
      assert.equal(await route.locator('.agent-pill--large').evaluateAll((nodes) => nodes.every((el) => {
        const [symbol, name, status] = [...el.children];
        const [icon, text, indicator] = [symbol, name, status].map(node => node.getBoundingClientRect());
        const bounds = el.getBoundingClientRect();
        const centers = [icon, text, indicator].map(rect => rect.top + rect.height / 2);
        return el.children.length === 3 && bounds.height === 40
          && Math.abs(icon.width - 20) < 1 && Math.abs(icon.width - icon.height) < 1
          && Math.max(...centers) - Math.min(...centers) < 1
          && icon.right <= text.left && text.right <= indicator.left
          && parseFloat(getComputedStyle(el).borderRadius) >= bounds.height / 2
          && getComputedStyle(symbol).backgroundColor === 'rgba(0, 0, 0, 0)'
          && getComputedStyle(el).boxShadow === 'none'
          && name.scrollWidth <= name.clientWidth && el.scrollWidth <= el.clientWidth;
      })), true, `Large capsules show icon, name and status in a single centered row at ${width}`);
      if (width === 1200) assert.equal(await route.evaluate(el => el.scrollWidth <= el.clientWidth), true, 'All three single-line capsules fit with the full sidebar at 1200px');
      const stream = page.locator('.subagent-conversation:visible .subagent-stream');
      assert.equal(await stream.locator('.subagent-message').evaluateAll(messages => messages.every(message => {
        const header = message.querySelector('.subagent-message-meta');
        return header && header.querySelector('.subagent-avatar svg') && header.querySelector('.subagent-sender').textContent.includes('智能体');
      })), true, 'Both message directions identify the sender above the bubble');
      assert.equal(await stream.evaluate((el) => {
        const request = el.querySelector('.is-request .subagent-message-bubble');
        const reply = el.querySelector('.is-ai .subagent-message-bubble');
        const bounds = el.getBoundingClientRect(), right = request.getBoundingClientRect(), left = reply.getBoundingClientRect();
        return request.classList.contains('chat-bubble-user') && getComputedStyle(request).maxWidth === '72%'
          && Math.abs(right.right - bounds.right) < 1 && right.width <= bounds.width * 0.72 + 1
          && Math.abs(left.width - bounds.width) < 1 && Math.abs(left.left - bounds.left) < 1
          && getComputedStyle(reply).backgroundColor !== 'rgba(0, 0, 0, 0)'
          && request.scrollWidth <= request.clientWidth && reply.scrollWidth <= reply.clientWidth;
      }), true, `Shared right bubble width and full-width left reply bubble at ${width}`);
      if ([1440, 1280, 375].includes(width)) await page.locator('#subagentPanel').screenshot({ path: path.resolve(__dirname, `../previews/agent-route-${width}.png`), animations: 'disabled' });
    }
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.locator('#subagentPanel').screenshot({ path: path.resolve(__dirname, '../previews/agent-route-primary.png'), animations: 'disabled' });
    await page.evaluate(() => window.PVKSubagents.setConversation({ id: 'route-empty', subagents: [] }));
    assert.equal(await route.locator('.agent-route-child[data-state="idle"]').count(), 3, 'No stale child states from previous conversation');
    await page.evaluate(() => window.PVKSubagents.setConversation({ id: 'route-knowledge', caseStudy: { id: 'knowledge', cursor: 0 } }));
    await page.waitForFunction(() => document.querySelectorAll('.agent-route-wire').length === 3);
    assert.equal(await route.locator('[data-route-agent]').count(), 4, 'Knowledge-only tasks retain every demonstration node');
    assert.equal(await page.locator('#subagentToggle').isVisible(), false);
    assert.equal(await page.locator('.subagent-conversation:visible').count(), 0, 'The display-only main node never opens a conversation');
    assert.match(await page.locator('.subagent-panel-empty').innerText(), /等待子智能体/);
    assert.deepEqual(errors, []);
    console.log('PASS: display-only single-row large capsules, automatic execution emphasis, center-anchored connectors, shared messages, sustained animation, completion and responsive geometry.');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
