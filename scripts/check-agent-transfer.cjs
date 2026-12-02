const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [width, height] of [[2187, 1253], [1920, 900], [2560, 480]]) {
      await page.setViewportSize({ width, height });
      await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href + '#conversation/interface', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#composerAgentViewToggle');
      await page.waitForFunction(() => !document.querySelector('.view-conversation').getAnimations().some(a => a.playState === 'running'));
      const result = await page.evaluate(() => {
        const panel = document.querySelector('#subagentPanel');
        const composer = document.querySelector('#composerAgentPanel');
        const graph = document.querySelector('#overlayAgentPanel');
        const content = document.querySelector('#subagentContent');
        const rect = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
        const click = id => document.getElementById(id).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
        const opacity = el => Number(getComputedStyle(el).opacity);
        const values = () => [composer, panel, graph, content].map(opacity);
        const source = rect(composer), shell = rect(document.querySelector('#workbenchShell'));
        click('composerAgentViewToggle');
        const frame = fraction => {
          const animations = [composer, panel, graph, content].flatMap(el => el.getAnimations());
          animations.forEach(a => { a.pause(); a.currentTime = fraction * Number(a.effect.getTiming().duration); });
          return { composer: rect(composer), panel: rect(panel), graph: rect(graph), opacity: values(),
            nodes: [...document.querySelectorAll('.subagent-composer-panel .agent-route-node')].map(rect),
            timing: animations.map(a => a.effect.getTiming().duration),
            properties: animations.flatMap(a => a.effect.getKeyframes().flatMap(Object.keys)).filter(key => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)) };
        };
        const frames = [frame(0), frame(.5), frame(.99)];
        frame(.3);
        const before = values();
        click('subagentClose');
        frame(0);
        const after = values();
        frame(.4);
        const beforeSecond = values();
        click('composerAgentViewToggle');
        frame(0);
        const afterSecond = values();
        return { source, shell, frames, before, after, beforeSecond, afterSecond,
          stationaryShell: rect(document.querySelector('#workbenchShell')),
          clones: document.querySelectorAll('.subagent-transfer').length,
          duplicates: [...document.querySelectorAll('[id]')].map(n => n.id).filter((id, i, ids) => ids.indexOf(id) !== i) };
      });
      assert.deepEqual(result.duplicates, []);
      assert.equal(result.clones, 0, 'No travelling copy');
      assert.deepEqual(result.shell, result.stationaryShell);
      assert.deepEqual(result.before, result.after, 'First reversal preserves opacity');
      assert.deepEqual(result.beforeSecond, result.afterSecond, 'Second reversal preserves opacity');
      assert.equal(result.frames[0].opacity[1], 0, JSON.stringify({width, frames: result.frames}));
      assert.equal(result.frames[1].opacity[1], 1, 'Opaque backdrop before text');
      assert.equal(result.frames[1].opacity[3], 0, 'Text waits for backdrop');
      for (const frame of result.frames) {
        assert.deepEqual(frame.composer, result.source, 'Composer stays in its own position');
        assert.deepEqual(frame.panel, result.frames[0].panel, 'Right panel stays stationary');
        assert.deepEqual(frame.graph, result.frames[0].graph, 'Right graph stays stationary');
        assert.ok(frame.nodes.every(node => Math.abs(node[2] - 150) < .1 && Math.abs(node[3] - 28) < .1));
        assert.ok(frame.timing.every(duration => duration === 150));
        assert.ok(frame.properties.every(key => key === 'opacity'));
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(() => !document.querySelector('[data-disclosure-transition]'));
      assert.equal(await page.locator('#composerAgentPanel').isVisible(), false);
      await page.locator('#subagentClose').press('Escape');
      assert.equal(await page.locator('#composerAgentPanel').isVisible(), true);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.locator('#composerAgentViewToggle').press('Enter');
      assert.equal(await page.locator('[data-disclosure-transition]').count(), 0, 'Keyboard is immediate');
      await page.locator('#subagentClose').press('Escape');
      await page.locator('#composerAgentViewToggle').click();
      await page.waitForFunction(() => !document.querySelector('[data-disclosure-transition]'));
      assert.equal(await page.locator('#composerAgentPanel').isVisible(), false);
      assert.equal(await page.locator('#subagentClose').evaluate(el => document.activeElement === el), true);
      await page.locator('#subagentClose').click();
      await page.waitForFunction(() => !document.querySelector('[data-disclosure-transition]'));
      assert.equal(await page.locator('#composerAgentPanel').isVisible(), true);
      assert.equal(await page.locator('#subagentPanel').isVisible(), false);
      assert.equal(await page.locator('#composerAgentViewToggle').evaluate(el => document.activeElement === el), true);
      assert.equal(await page.locator('#composerAgentPanel').evaluate(el => getComputedStyle(el).opacity), '1');
    }
    assert.deepEqual(errors, []);
    console.log('PASS: stationary 150ms fade, backdrop ordering, opacity-only motion, repeated reversal, unchanged capsules/workbench, cleanup, keyboard and focus.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
