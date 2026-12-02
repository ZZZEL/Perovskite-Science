const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const server = createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('pvk.conversations.v1', JSON.stringify({ version: 1, demoCatalogVersion: 15, sessions: [{
      id: 'rhythm-review', title: '稳定性指标与测试条件', layers: [], files: [],
      messages: [
        { role: 'user', text: '请结合附件说明 F₄ 与 T80 的差别，并保留测试条件。', files: ['science_aef1620_sm_excerpts.pdf'] },
        { role: 'assistant', text: '这三类指标需要连同测试协议一起阅读。数据智能体保留了原始记录。[R1]\n\n**指标的含义**\n\nF₄ 提供归一化线索，T80 描述约定阈值的到达时间。\n\n• F₄：核对定义、温度和时长。\n• T80：核对基准和完整曲线。\n\n### 测试条件\n1. 核对温度、气氛和封装。\n2. 核对光照、工作点与归一化基准。\n\n| 指标 | 解释 |\n| --- | --- |\n| F₄ | 归一化线索 |\n| T80 | 达到阈值的时间 |\n\n这些指标不能相互替代。', files: ['SAM.xlsx'], workflow: [{ title: '核对测试条件', chips: ['保留来源与单位'] }] },
        { role: 'user', text: '如果始终没有降到 80%，应该如何表述？' },
        { role: 'assistant', text: '报告观察时长和终点保持率，说明在观察窗口内尚未达到 T80。\n\n不能把测试结束时间直接写成已测得的 T80。' },
        { role: 'user', text: '检查长内容能否正常排版。' },
        { role: 'assistant', text: '```text\n<img src=x onerror=alert(1)>\n' + 'long_identifier_'.repeat(80) + '\n```\n\n' + '长段落应完整保留并正常换行。'.repeat(80) }
      ], subagents: [{ id: 'data', state: 'done', messages: [
        { role: 'request', text: '核对测试条件。', sequence: 1 },
        { role: 'assistant', text: '**核对结果**\n\n保留温度、时长与单位。\n\n• 原始记录未修改。\n• 不能外推寿命。', sequence: 2 },
        { role: 'request', text: '再检查来源。', sequence: 3 }
      ] }]
    }] })));
    const url = `http://127.0.0.1:${server.address().port}/index.html`;
    await page.goto(url + '#conversation/rhythm-review', { waitUntil: 'domcontentloaded' });
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await settle();
    const gap = (before, after) => page.evaluate(({ before, after }) => document.querySelector(after).getBoundingClientRect().top - document.querySelector(before).getBoundingClientRect().bottom, { before, after });
    const approx = (value, expected, label) => assert.ok(Math.abs(value - expected) < .75, `${label}: ${value}, expected ${expected}`);
    approx(await gap('[data-message-index="0"]', '[data-message-index="1"]'), 16, 'Question to answer');
    approx(await gap('[data-message-index="1"]', '[data-message-index="2"]'), 32, 'New turn');
    approx(await gap('[data-message-index="0"] .case-files', '[data-message-index="0"] .chat-bubble-user'), 8, 'Upload to question');
    approx(await gap('[data-message-index="1"] .flow-process', '[data-message-index="1"] .conversation-answer'), 8, 'Process to answer');
    approx(await gap('[data-message-index="1"] .conversation-answer', '[data-message-index="1"] .device-demo-message-artifacts'), 8, 'Answer to files');
    assert.equal(await page.locator('[data-message-index="1"] .case-file').count(), 1, 'Assistant file retained under its answer');
    assert.equal(await page.locator('[data-message-index="3"] .recipe-confirmation-slot').isVisible(), false, 'Empty slot occupies no space');
    approx(await page.locator('[data-message-index="3"]').evaluate(el => el.getBoundingClientRect().height - el.querySelector('.conversation-answer').getBoundingClientRect().height), 0, 'Text-only answer has no phantom gap');
    const blocks = '[data-message-index="1"] .conversation-prose';
    assert.equal(await page.locator(blocks + ' h3').count(), 2);
    assert.equal(await page.locator(blocks + ' ul > li').count(), 2);
    assert.equal(await page.locator(blocks + ' ol > li').count(), 2);
    assert.equal(await page.locator(blocks + ' table tbody tr').count(), 2);
    assert.equal(await page.locator(blocks + ' .agent-pill').count(), 0);
    assert.equal(await page.locator(blocks + ' [data-cite="R1"]').count(), 1, 'Shared citation action retained');
    assert.equal(await page.locator('#chatStream .ui-code-scroll img').count(), 0, 'Code remains escaped text');
    approx(await gap(blocks + ' > p:first-child', blocks + ' > h3'), 16, 'Section spacing');
    approx(await gap(blocks + ' > h3', blocks + ' > h3 + p'), 8, 'Heading to text');
    approx(await page.locator('#chatStream > :first-child').evaluate(el => parseFloat(getComputedStyle(el).marginTop)), 0, 'First message starts directly');
    for (const [width, height] of [[1920, 900], [2560, 1200], [1920, 480]]) {
      await page.setViewportSize({ width, height });
      for (const open of [true, false]) {
        if (await page.locator('#workbenchShell').isVisible() !== open) await page.locator(open ? '#workbenchReopen' : '#workbenchCollapse').click();
        await settle();
        for (const text of ['', '第一行\n第二行\n第三行\n第四行\n第五行']) {
          await page.locator('#chatInput').fill(text); await settle();
          const geometry = await page.locator('.conversation-main').evaluate(main => {
            const r = el => el.getBoundingClientRect();
            const column = r(main.querySelector('.chat-flow > .chat-col'));
            const input = r(main.querySelector('.cmdbox'));
            const prose = main.querySelector('.conversation-prose');
            const css = getComputedStyle(prose);
            return { width: column.width, aligned: Math.abs(column.left - input.left) < 1 && Math.abs(column.right - input.right) < 1,
              overflow: main.scrollWidth > main.clientWidth || document.documentElement.scrollWidth > innerWidth,
              font: [css.fontSize, css.lineHeight], graph: r(document.querySelector('#composerAgentPanel')).height };
          });
          assert.ok(geometry.width <= 768 && geometry.aligned && !geometry.overflow, JSON.stringify(geometry));
          assert.deepEqual(geometry.font, ['16px', '20px']);
          approx(geometry.graph, 118, 'Graph height unchanged');
          await page.locator('.chat-flow').evaluate(el => { el.scrollTop = el.scrollHeight; }); await settle();
          const clear = await page.locator('.conversation-main').evaluate(main => main.querySelector('#chatStream > :last-child').getBoundingClientRect().bottom <= main.querySelector('#composerAgentPanel').getBoundingClientRect().top);
          assert.ok(clear, 'Last answer remains above the complete composer');
        }
      }
    }
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.locator('#chatInput').fill('');
    if (!await page.locator('#workbenchShell').isVisible()) await page.locator('#workbenchReopen').click();
    await page.locator('.chat-flow').evaluate(el => { el.scrollTop = 0; }); await settle();
    await page.screenshot({ path: path.join(root, 'previews/conversation-rhythm-1920.png') });
    await page.locator('#composerAgentViewToggle').click(); await settle();
    const agent = page.locator('.subagent-message').nth(1);
    assert.deepEqual(await agent.locator('.conversation-prose').evaluate(el => [getComputedStyle(el).fontSize, getComputedStyle(el).lineHeight]), ['16px', '20px']);
    assert.equal(await agent.locator('ul > li').count(), 2);
    approx(await gap('.subagent-message:nth-child(2)', '.subagent-message:nth-child(3)'), 32, 'Agent next turn');
    await page.locator('#subagentClose').click(); await settle();
    // Exercise incremental rendering and follow policy with a real run in this isolated session.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
      const session = PVKSessionFiles.list().find(s => s.id === 'rhythm-review');
      window.rhythmRunSession = session;
      const message = { role: 'assistant', text: '**正在核对**\n\n' + '测试协议必须与指标一并阅读。'.repeat(35) + '\n\n• 保留原始单位。\n• 保留证据来源。' };
      session.messages.push(message);
      PVKConversationFlow.prepare(session, message);
      document.querySelector('#chatStream').insertAdjacentHTML('beforeend', PVKConversationFlow.render(message, session, session.messages.length - 1));
      PVKConversationFlow.play(() => {});
      document.querySelector('.chat-flow').scrollTop = 0;
    });
    await page.waitForTimeout(300);
    assert.ok(await page.locator('.ans-text.is-streaming').count());
    assert.equal(await page.locator('.chat-flow').evaluate(el => el.scrollTop), 0, 'Streaming preserves history position');
    await page.evaluate(() => PVKConversationFlow.settle(window.rhythmRunSession));
    assert.equal(await page.locator('.ans-text.is-streaming').count(), 0);
    assert.equal(await page.locator('#chatStream > :last-child ul > li').count(), 2);
    assert.deepEqual(errors, []);
    console.log('PASS: 8/16/32 rhythm, semantic prose/citations, escaped code, attachment ownership, empty slots, 1920/2560 widths, short heights, workbench and agent disclosure, growing composer and streaming history.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
