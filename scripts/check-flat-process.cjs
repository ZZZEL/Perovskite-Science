const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 900 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  try {
    await page.goto(url + '#home', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.PVKConversationFlow && window.PVKDemoCases);
    const fixtures = await page.evaluate(() => {
      const shared = window.REEConversation;
      const codeBlock = window.REECodeBlock;
      // Current demos have no raw I/O payloads; provide the shared renderer's
      // optional code-block dependency for the nested-disclosure fixture.
      window.REECodeBlock ||= { render(text) {
        const code = document.createElement('pre');
        code.textContent = text;
        return '<div class="code-block">' + code.outerHTML + '</div>';
      } };
      const results = [];
      let original;
      window.REEConversation = { ...shared, process(task) {
        const html = shared.process(task);
        original = document.createElement('div');
        original.innerHTML = PVKAgentRoute.labelHTML(html);
        return html;
      } };
      try {
        const sessions = PVKDemoCases.cases.map(demo => PVKDemoCases.history(demo.id));
        const nested = { role: 'assistant', text: '完成', processKind: 'execution', workflow: [{ title: '校验输入输出', chips: [
          { label: '保留原始参数', tool: 'validate', input: { text: '</details>', value: 0 }, output: { ok: true } },
          { label: '保留第二项', input: { enabled: false }, output: { rows: [] } }
        ] }] };
        sessions.push({ id: 'nested', messages: [nested] });
        for (const session of sessions) {
          session.messages.forEach((message, index) => {
            if (message.role !== 'assistant') return;
            const actual = document.createElement('div');
            actual.innerHTML = PVKConversationFlow.render(message, session, index);
            if (!actual.querySelector('.proc-card')) return;
            const rows = el => [...el.querySelectorAll('.psub-node')].map(row => row.innerHTML);
            const disclosures = el => [...el.querySelectorAll('.content-details')].map(node => node.innerHTML);
            results.push({
              caseId: session.id,
              flat: !actual.querySelector('.psub, .psub-head'),
              direct: [...actual.querySelectorAll('.process-operations')].every(list => list.parentElement.classList.contains('pstep-body')),
              rows: rows(actual), expectedRows: rows(original),
              disclosures: disclosures(actual), expectedDisclosures: disclosures(original),
              processCount: actual.querySelectorAll('.process-details').length,
              expectedProcessCount: original.querySelectorAll('.process-details').length
            });
          });
        }
      } finally { window.REEConversation = shared; window.REECodeBlock = codeBlock; }
      return results;
    });
    for (const fixture of fixtures) {
      assert.ok(fixture.flat && fixture.direct, fixture.caseId);
      // Existing secondary actions intentionally wrap some labels in buttons.
      const labels = rows => rows.map(row => row.replace(/<button\b[^>]*>|<\/button>/g, ''));
      assert.deepEqual(labels(fixture.rows), labels(fixture.expectedRows), fixture.caseId + ': operation content and order');
      assert.deepEqual(fixture.disclosures, fixture.expectedDisclosures, fixture.caseId + ': nested inputs/outputs');
      assert.equal(fixture.processCount, fixture.expectedProcessCount);
    }
    assert.ok(fixtures.find(fixture => fixture.caseId === 'nested').disclosures.length === 2);

    await page.locator('#startCompleteCase').click();
    await page.locator('#homeSendBtn').click();
    const process = page.locator('#chatStream .proc-card').first();
    await page.waitForFunction(() => document.querySelectorAll('#chatStream .retrieval-result').length > 0);
    const retrieval = process.locator('.retrieval-results');
    await retrieval.locator('summary').click();
    await page.waitForFunction(() => document.querySelectorAll('#chatStream .retrieval-result').length === 4);
    assert.equal(await retrieval.getAttribute('open'), '');
    await page.waitForSelector('#chatStream .process-operation.is-loading');
    assert.equal(await process.locator('.psub, .psub-head').count(), 0);
    assert.ok(await process.locator('.process-operation.is-queued').count() > 0);
    await page.evaluate(() => PVKConversationFlow.settle(PVKSessionFiles.list().find(session => session.id === PVKWorkbenchContext.get().id)));
    await page.waitForFunction(() => !PVKWorkbenchContext.get().busy);
    assert.equal(await retrieval.getAttribute('open'), '', 'Retrieval remains open after completion');
    assert.ok(await process.locator('.process-operation.is-done').count() > 0);
    assert.equal(await process.locator('[data-open-output="output-1-normalized-data"]').count(), 1);
    assert.ok(await process.locator('[data-open-agent]').count() > 0);
    const details = process.locator('.process-details');
    await details.locator(':scope > summary').focus();
    await page.keyboard.press('Enter');
    if (!await details.evaluate(node => node.open)) await page.keyboard.press('Enter');
    const geometry = await process.locator('.process-operation').first().evaluate(node => ({ padding: getComputedStyle(node).paddingLeft, guide: getComputedStyle(node, '::before').display }));
    assert.deepEqual(geometry, { padding: '0px', guide: 'none' });
    await page.screenshot({ path: path.join(__dirname, 'flat-process.png'), animations: 'disabled', timeout: 15000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#chatStream .proc-card');
    assert.equal(await page.locator('#chatStream .psub, #chatStream .psub-head').count(), 0);
    assert.ok(await page.locator('#chatStream .process-operation').count() > 0);
    assert.deepEqual(errors, []);
    console.log(`PASS: ${fixtures.length} process fixtures across all demos, nested I/O, flat execution states, secondary entries, retrieval disclosure, keyboard and reload at 1920px.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
