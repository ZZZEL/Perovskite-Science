const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const verified = JSON.parse(fs.readFileSync(path.join(root, 'assets/case-data/retrieval-literature.json'), 'utf8'));
const publications = new Map(verified.papers.map(paper => [paper.doi.toLowerCase(), paper]));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    for (const [id, count] of [['stability', 4], ['interface', 3], ['knowledge', 2]]) {
      const selected = await page.evaluate(id => PVKRetrievalMetadata.forDemo(id), id);
      assert.equal(selected.length, count);
      assert.equal(new Set(selected.map(paper => paper.doi.toLowerCase())).size, count, 'Deduplicate publications within each scenario');
      for (const paper of selected) {
        const official = publications.get(paper.doi.toLowerCase());
        assert.ok(official, 'Every demo result has verified DOI metadata');
        assert.equal(paper.title, official.title);
        assert.equal(paper.journal, official.journal);
        assert.equal(paper.year, official.published[0], 'Use the verified publication year, not the year embedded in a DOI');
        assert.match(paper.publishedDate, /^\d{4}-\d{2}-\d{2}$/);
        assert.equal(paper.publishedDate, official.publishedDate, 'Use the verified full publication date');
        if (official.published.length === 3) {
          assert.equal(paper.publishedDate, official.published.map((part, index) => index ? String(part).padStart(2, '0') : String(part)).join('-'));
        } else {
          assert.ok(official.dateSource && official.dateVerificationURL, 'Keep provenance for dates absent from Crossref');
        }
        assert.equal(paper.url.toLowerCase(), 'https://doi.org/' + official.doi.toLowerCase());
        assert.ok(paper.use && paper.boundary, 'Keep scenario relevance and scientific limits explicit in the data');
      }
      const beforeRAG = await page.evaluate(id => PVKDemoCases.get(id).workbench(1, undefined, { turn: 1, phase: 'running', completed: 0 }), id);
      assert.equal(beforeRAG.evidence.length, 0, 'Do not present papers before retrieval completes');
      await page.locator(`[data-task="${id}"]`).click();
      assert.equal(await page.locator('#tab-retrieval, #panel-retrieval, #researchRetrieval, #researchEvidenceDetails').count(), 0);
      const node = page.locator('#chatStream .retrieval-results').first();
      const rows = node.locator('.retrieval-result');
      assert.equal(await node.getAttribute('open'), null, 'Search nodes start collapsed');
      assert.equal(await rows.first().isVisible(), false);
      await node.evaluate(el => { for (let parent = el.parentElement; parent; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true; });
      await node.locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await rows.count(), count);
      assert.equal(await rows.first().isVisible(), true, 'Keyboard expands results');
      assert.equal(await rows.locator('.retrieval-go svg').count(), count);
      assert.deepEqual(await rows.locator('.retrieval-doi').allTextContents(), selected.map(paper => paper.doi));
      assert.deepEqual(await rows.locator('.retrieval-year').allTextContents(), selected.map(paper => String(paper.year)));
      assert.deepEqual(await rows.locator('.retrieval-journal').allTextContents(), selected.map(paper => paper.journal));
      assert.deepEqual(await rows.locator('.kb-mf-name').allTextContents(), selected.map(paper => `${paper.doi} (${paper.year}), ${paper.journal}`));
      assert.equal(await rows.locator('.retrieval-paper-icon .ui-icon.icon-default[data-icon="book"]').count(), count, 'Reuse the sidebar academic-literature icon');
      assert.equal(await rows.locator('img, .file-type-icon').count(), 0, 'Literature icons use the shared monochrome SVG system');
      assert.equal(await node.locator('.research-paper-journal-icon, .hit-title, .psub-node, .research-evidence-uses').count(), 0, 'Only paper icon, DOI (year), journal and jump icon');
      const hrefs = await rows.evaluateAll(rows => rows.map(row => row.href));
      assert.deepEqual(hrefs, selected.map(paper => paper.url));
      assert.equal(await rows.evaluateAll(rows => rows.every(row => row.target === '_blank' && row.rel.includes('noopener'))), true);
      await node.locator('summary').click();
      assert.equal(await rows.first().isVisible(), false, 'Pointer collapses results');
      await page.evaluate(() => PVKWorkbenchContext.setTab('retrieval'));
      const revealed = page.locator('#chatStream .retrieval-results').last();
      assert.equal(await revealed.getAttribute('open'), '', 'Legacy entries reveal an inline node');
      assert.equal(await page.locator('[data-workbench-tab="retrieval"]').count(), 0);
      if (id === 'knowledge') {
        await page.evaluate(() => {
          const saved = JSON.parse(localStorage.getItem('pvk.conversations.v1'));
          const session = saved.sessions.find(session => session.id === 'knowledge');
          session.tab = 'retrieval';
          session.workbench = { ...session.workbench, open: true, tabs: ['retrieval'], availableTabs: ['retrieval'] };
          localStorage.setItem('pvk.conversations.v1', JSON.stringify(saved));
        });
      }
      await page.reload();
      if (id === 'knowledge') assert.equal(await page.locator('#workbenchShell').isVisible(), false, 'Retired retrieval-only histories leave no empty workbench');
      assert.equal(await node.getAttribute('open'), null, 'Reload starts with results collapsed');
      assert.deepEqual(await rows.evaluateAll(rows => rows.map(row => row.href)), hrefs, 'Saved histories retain the same publications');
      await node.evaluate(el => { for (let parent = el; parent; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true; });
      for (const [width, height] of [[1920, 900], [2560, 720]]) {
        await page.setViewportSize({ width, height });
        assert.equal(await rows.evaluateAll(rows => rows.every(row => row.classList.contains('kb-file-row') && row.children.length === 3 && row.scrollWidth <= row.clientWidth && getComputedStyle(row).borderTopWidth === '0px' && getComputedStyle(row).borderBottomWidth === '0px')), true);
        assert.equal(await rows.evaluateAll(rows => rows.every(row => {
          const icon = row.querySelector('.retrieval-paper-icon svg').getBoundingClientRect();
          const text = row.querySelector('.kb-mf-name').getBoundingClientRect();
          return icon.height <= text.height && icon.top >= text.top && icon.bottom <= text.bottom;
        })), true, 'Academic icons stay inside the original text line height');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await node.screenshot({ path: path.join(root, `previews/retrieval-${id}-${width}.png`), animations: 'disabled' });
      }
    }
    assert.equal(await page.locator('#researchDetailDialog').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: inline collapsed search nodes; 4/3/2 verified publications; DOI/year/journal/jump rows; keyboard and pointer disclosure; legacy entries, reload and 1920/2560px layouts.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
