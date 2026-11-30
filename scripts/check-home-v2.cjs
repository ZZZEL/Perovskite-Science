const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const errors = [];
  const verifyDeviceLink = async page => {
    assert.equal(await page.locator('.intro-device-link path').count(), 1, 'Only the active layer has a leader');
    assert.ok(await page.locator('.intro-device-link').evaluate(svg => {
      const key = svg.dataset.layer;
      const face = document.querySelector(`[data-intro-layer="${key}"].is-selected .intro-layer-face`);
      const label = document.querySelector(`[data-intro-topic="${key}"].is-active span`);
      if (!face || !label) return false;
      const path = svg.querySelector('path'), matrix = path.getScreenCTM();
      const start = path.getPointAtLength(0).matrixTransform(matrix);
      const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(matrix);
      const box = face.getBBox(), text = label.getBoundingClientRect();
      const tip = new DOMPoint(box.x + box.width, box.y + box.height / 2).matrixTransform(face.getScreenCTM());
      return Math.abs(start.x - tip.x) < 1 && Math.abs(start.y - tip.y) < 1
        && Math.abs(end.x - text.left + 6) < 1 && Math.abs(end.y - text.top - text.height / 2) < 1
        && getComputedStyle(path).stroke === getComputedStyle(document.querySelector('.home-v2-agent-description')).color;
    }), 'Neutral leader joins the highlighted slab to its matching label');
  };
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    for (const [width, height] of [[1920, 1080], [1920, 900], [1920, 720], [1920, 580], [1920, 480], [2560, 1440], [3440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url + '#home-v2', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#intro-home-v2 #homeForm'));
      // Navigation and viewport resizing may finish before fonts and sticky layout settle.
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const box = await page.evaluate(() => {
        const stage = document.querySelector('#intro-home-v2');
        const rect = selector => {
          const b = stage.querySelector(selector).getBoundingClientRect();
          return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height };
        };
        return { stageTop: stage.getBoundingClientRect().top, content: stage.scrollHeight, height: stage.clientHeight,
          overflow: document.documentElement.scrollWidth > innerWidth,
          originalWidth: document.querySelector('.view-home .hero').getBoundingClientRect().width,
          sidebar: (() => { const b = document.querySelector('#sidebar').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; })(), cases: rect('.home-v2-cases'), overview: rect('.home-v2-overview'), brand: rect('.hero-brand'), cards: rect('.home-v2-cards'), agent: rect('.home-v2-agents'), device: rect('.home-v2-device'), composer: rect('#homeForm .cmdbox') };
      });
      console.log(`${width}x${height}: cards ${box.agent.width}:${box.device.width}; composer bottom ${box.composer.bottom}; no overflow`);
      assert.ok(Math.abs(box.stageTop) < 1);
      assert.equal(box.overflow, false);
      assert.equal(box.content, height, 'V2 homepage fits a complete viewport with its real composer');
      assert.ok(box.brand.bottom <= box.cards.top, 'Brand precedes cards');
      assert.ok(Math.abs(box.sidebar.top) < 1 && Math.abs(box.sidebar.bottom - height) < 1 && box.sidebar.left === 0, 'Existing sidebar remains visible for the full viewport');
      assert.ok(Math.abs((box.cards.left + box.cards.right) / 2 - (box.sidebar.right + width) / 2) < 1, 'V2 is centered in the main area beside the sidebar');
      assert.ok(box.cases.top >= box.cards.bottom && box.cases.bottom <= box.composer.top, 'Case row stays in the bottom dock');
      assert.ok(box.composer.top - box.cases.bottom <= 16, 'Cases sit directly above the input');
      assert.equal(await page.locator('#intro-home-v2 [data-home-example]').count(), 3, 'V2 hosts the three original cases');
      assert.equal(await page.locator('.case-grid').count(), 1, 'Cases use one shared DOM without duplicate buttons');
      assert.equal(box.composer.width, 720, 'V2 composer uses the narrower 720px surface');
      assert.equal(box.cards.width, box.composer.width, 'Combined introduction cards match the composer width');
      assert.ok(box.cards.height <= 210, 'Demonstration cards stay compact vertically');
      assert.ok(Math.abs((box.brand.top + box.cards.bottom) / 2 - (box.overview.top + box.overview.bottom) / 2) < 1, 'Brand and cards are centered above the bottom cases and input');
      assert.ok(box.agent.top - box.brand.bottom <= 40, 'Brand sits directly above the introduction modules');
      assert.ok(Math.abs(box.brand.left - box.composer.left) < 1 && Math.abs(box.brand.right - box.composer.right) < 1, 'Brand and input retain their aligned outer edges');
      assert.ok(box.cards.bottom <= box.composer.top, 'Cards do not overlap composer');
      for (const card of [box.agent, box.device]) {
        assert.ok(card.top >= box.brand.bottom && card.bottom <= box.composer.top, 'Card contents remain between brand and composer');
      }
      assert.ok(box.composer.bottom <= height && box.composer.left >= 0 && box.composer.right <= width, 'Bottom composer remains fully reachable');
      assert.ok(height - box.composer.bottom <= 50, 'Composer anchored near bottom');
      assert.ok(Math.abs(height - box.composer.bottom - 12) < 1, 'Composer uses the same 12px bottom inset as the conversation dock');
      assert.ok(Math.abs(box.cards.left - box.composer.left) < 1 && Math.abs(box.cards.right - box.composer.right) < 1,
        'Combined introduction cards align with both composer edges');
      assert.ok(Math.abs(box.agent.width / box.device.width - (width <= 1100 ? 1 : 1.5)) < .01, 'Small windows balance the cards equally; large windows retain 3:2');
      assert.equal(await page.locator('#homeInput').count(), 1);
      assert.equal(await page.locator('#intro-home-v2 .hero-logo').count(), 0, 'V2 presents the platform name without institution logos');
      assert.equal(await page.locator('#intro-home-v2 [data-intro-layer]').count(), 5);
      assert.equal(await page.locator('#intro-home-v2 .home-v2-layer-description').count(), 0);
      assert.ok(await page.locator('#intro-home-v2 .home-v2-card h3').evaluateAll(nodes => nodes.every(node => {
        const style = getComputedStyle(node);
        const description = getComputedStyle(document.querySelector('.home-v2-agent-description'));
        return style.fontSize === '12px' && style.fontWeight === '400' && style.color === description.color;
      })), 'Module titles use the compact auxiliary text style');
      assert.equal(await page.locator('#intro-home-v2 .home-v2-device-caption').count(), 0);
      assert.ok(await page.locator('#intro-home-v2 .case-card').evaluateAll(nodes => nodes.every(node => {
        const style = getComputedStyle(node);
        return style.font === getComputedStyle(document.querySelector('.home-v2-agent-description')).font
          && node.getBoundingClientRect().height === 28;
      })), 'Case buttons share the 12px type role and 28px capsule geometry');
      assert.ok(await page.locator('.intro-agent-team').evaluate(team => {
        const graph = team.getBoundingClientRect(), card = team.closest('article').getBoundingClientRect();
        const first = team.querySelector('.intro-agent--central .agent-pill').getBoundingClientRect();
        const last = team.querySelector('[data-agent-identity="data"] .agent-pill').getBoundingClientRect();
        return graph.width > card.width * .8 && last.left - first.right > 100;
      }), 'Agent columns use the card width instead of clustering in the center');
      assert.ok(await page.locator('#intro-home-v2 .home-v2-agent-description, #intro-home-v2 .intro-layer-labels span').evaluateAll(nodes => {
        const input = getComputedStyle(document.querySelector('#homeInput'));
        const properties = ['fontFamily', 'fontWeight', 'lineHeight', 'letterSpacing'];
        return nodes.every(node => {
          const style = getComputedStyle(node);
          return style.fontSize === '12px' && properties.every(property => style[property] === input[property]);
        });
      }), 'Agent descriptions and photovoltaic layer text use the shared small typography at every height');
      assert.ok(await page.locator('#intro-home-v2 .agent-pill').evaluateAll(nodes => nodes.every(node => {
        const icon = node.querySelector('.agent-pill-symbol').getBoundingClientRect();
        return node.getBoundingClientRect().height === 28 && icon.width === 14 && icon.height === 14;
      })), 'Capsules keep 28px height and 14px icons across window sizes');
      assert.ok(await page.locator('#intro-home-v2 .intro-layer-labels li').evaluateAll(rows => rows.every(row => {
        const name = row.querySelector('span');
        const rect = name.getBoundingClientRect();
        return row.children.length === 2 && rect.width > 0 && rect.height > 0
          && getComputedStyle(name).visibility === 'visible';
      })), 'All five layer names remain visible without explanatory text');
      assert.ok(await page.locator('#intro-home-v2 .home-v2-card').evaluateAll(cards => cards.every(card => {
        const title = card.querySelector('h3').getBoundingClientRect();
        const group = card.querySelector('.intro-agent-team, .intro-device-body').getBoundingClientRect();
        const box = card.getBoundingClientRect();
        const style = getComputedStyle(card);
        const top = title.bottom + parseFloat(getComputedStyle(card.querySelector('h3')).marginBottom);
        const bottom = box.bottom - parseFloat(style.paddingBottom) - 1;
        return Math.abs(group.left + group.width / 2 - box.left - box.width / 2) < 1
          && Math.abs(group.top + group.height / 2 - (top + bottom) / 2) < 1;
      })), 'Both diagram groups center within the content area below their labels');
      await verifyDeviceLink(page);
      assert.ok(await page.locator('[data-intro-layer]').evaluateAll(layers => {
        const boxes = layers.map(layer => layer.getBoundingClientRect());
        return Math.max(...boxes.map(box => box.bottom)) - Math.min(...boxes.map(box => box.top)) < 105;
      }), 'Five slabs form a compact stack');
      assert.equal(await page.locator('#intro-home-v2 .agent-pill--large').count(), 4);
      assert.ok(await page.locator('#intro-home-v2 .intro-agent').evaluateAll(nodes => {
        const rects = nodes.map(node => node.querySelector('.agent-pill').getBoundingClientRect());
        return nodes.every((node, index) => {
          const description = node.querySelector('.home-v2-agent-description');
          const bounds = description.getBoundingClientRect();
          return Math.abs(bounds.left - rects[index].left) < 1 && bounds.top >= rects[index].bottom
            && getComputedStyle(description).textAlign === 'left';
        }) && rects.slice(1).every(rect => rect.left > rects[0].right && Math.abs(rect.left - rects[1].left) < 1)
          && Math.abs(rects[0].top - rects[2].top) < 1 && rects[1].bottom < rects[2].top && rects[2].bottom < rects[3].top;
      }), 'Horizontal one-to-three graph has permanent descriptions left-aligned below every node');
      assert.ok(await page.locator('#intro-home-v2 .agent-pill-name').evaluateAll(nodes => nodes.every(node => {
        const name = node.querySelector('.agent-route-name-full');
        const label = name.getBoundingClientRect();
        const pill = node.closest('.agent-pill').getBoundingClientRect();
        const card = node.closest('.intro-agent').getBoundingClientRect();
        return getComputedStyle(name).display !== 'none' && node.scrollWidth <= node.clientWidth + 1
          && label.left >= pill.left && label.right <= pill.right && pill.left >= card.left && pill.right <= card.right;
      })), 'All four full agent names fit inside their capsules and cards without truncation');
      assert.ok(await page.locator('#intro-home-v2 .hero-title, #intro-home-v2 h3, #intro-home-v2 .intro-layer-labels li').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)), 'Brand, module and layer names are fully displayed');
      assert.equal(await page.locator('#intro-home-v2 :is(.agent-pill-status, .agent-route-dot, .agent-route-check, [data-state])').count(), 0, 'Introduction capsules contain no execution states or status slots');
      assert.ok(await page.locator('#intro-home-v2 .agent-pill').evaluateAll(nodes => nodes.every(node =>
        node.getAttribute('aria-label') === node.title && !/未调用|等待中|执行中|已完成/.test(node.title)
        && parseFloat(getComputedStyle(node).borderRadius) >= node.getBoundingClientRect().height / 2)), 'Shared capsules retain pill geometry and identity-only names');
      await page.locator('#homeV2Title').evaluate(el => el.blur());
      if ((width === 989 && height === 533) || (width === 1280 && height === 720) || (width === 1920 && height === 1080)) await page.screenshot({ path: path.resolve(__dirname, `../previews/home-v2-${width}-${height}.png`) });
    }
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: 600 });
      await page.locator('#sidebarToggle').click();
      await page.waitForFunction(() => document.querySelector('#appShell').classList.contains('sidebar-collapsed'));
      assert.ok(await page.locator('#intro-home-v2').evaluate(stage => {
        const cards = stage.querySelector('.home-v2-cards').getBoundingClientRect();
        const sidebar = document.querySelector('#sidebar').getBoundingClientRect();
        return document.documentElement.scrollWidth <= innerWidth && cards.left >= sidebar.right
          && Math.abs(cards.left + cards.width / 2 - (sidebar.right + innerWidth) / 2) < 1;
      }), 'Small-window layout stays centered when the sidebar collapses');
      await page.locator('#sidebarToggle').click();
      await page.waitForFunction(() => !document.querySelector('#appShell').classList.contains('sidebar-collapsed'));
    }
    // The 20px input line box frees space at 480px; force a shorter canvas to test overflow.
    await page.setViewportSize({ width: 1920, height: 400 });
    await page.locator('#homeInput').fill(Array.from({ length: 8 }, (_, i) => `Research draft line ${i + 1}`).join('\n'));
    const dockBefore = await page.locator('#homeForm .cmdbox').boundingBox();
    assert.ok(Math.abs(400 - dockBefore.y - dockBefore.height - 12) < 1, 'A growing draft keeps the input pinned to the bottom');
    const overview = page.locator('.home-v2-overview');
    await overview.evaluate(node => { node.scrollTop = 0; });
    assert.ok(await overview.evaluate(node => node.scrollHeight > node.clientHeight), 'Short-height content can scroll independently above the input');
    await page.mouse.move(800, 150);
    await page.mouse.wheel(0, 60);
    await page.waitForFunction(() => document.querySelector('.home-v2-overview').scrollTop > 0);
    assert.equal(new URL(page.url()).hash, '#home-v2', 'Reading overflow does not turn the homepage');
    const dockAfter = await page.locator('#homeForm .cmdbox').boundingBox();
    assert.ok(Math.abs(dockAfter.y - dockBefore.y) < 1, 'Scrolling the introduction leaves the input stationary');
    await page.locator('#homeInput').fill('');
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto(url + '#home');
    await page.waitForFunction(() => document.querySelector('.view-home #homeForm'));
    const originalHome = await page.locator('.view-home .hero').innerHTML();
    assert.deepEqual(await page.evaluate(() => {
      const template = document.createElement('template');
      template.innerHTML = PVKAgentRoute.pill(PVKAgentRoute.identities.data, { state: 'running' });
      const normal = [template.content.querySelectorAll('.agent-pill-status').length, template.content.firstElementChild.dataset.state];
      template.innerHTML = PVKAgentRoute.pill(PVKAgentRoute.identities.data, { size: 'small', state: 'running' });
      return [...normal, template.content.querySelectorAll('.agent-pill-status').length, template.content.firstElementChild.hasAttribute('data-state')];
    }), [1, 'running', 0, false], 'Existing graph and message capsule defaults remain intact');
    await page.locator('#homeInput').fill('V2 首页保留的研究草稿');
    await page.evaluate(() => window.PVKIntro.show());
    assert.equal(await page.locator('#intro-home-v2 #homeInput').innerText(), 'V2 首页保留的研究草稿');
    await page.locator('#researchFiles').setInputFiles({ name: 'V2附件.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') });
    await page.waitForFunction(() => document.querySelector('#homeFiles [data-remove-home-file]'));
    await page.locator('#homeInput').fill('更新后的研究草稿');
    await page.mouse.move(600, 400);
    await page.locator('#homeInput').hover();
    await page.mouse.wheel(0, 60);
    assert.equal(await page.locator('#intro-home-v2 #homeInput').isVisible(), true, 'Scrolling the editor does not turn the page');
    await page.locator('#homeV2Title').focus();
    await page.evaluate(() => window.scrollTo(0, innerHeight));
    await page.waitForFunction(() => document.querySelector('.view-home #homeForm'));
    assert.equal(await page.locator('.view-home #homeForm').count(), 1, 'Original composer location restored on leaving V2');
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, -60);
    await page.waitForFunction(() => document.querySelector('#intro-home-v2 #homeForm'));
    assert.equal(await page.locator('#homeInput').innerText(), '更新后的研究草稿');
    assert.equal(await page.locator('#homeFiles [data-remove-home-file]').count(), 1);
    await page.evaluate(() => window.scrollTo(0, innerHeight));
    await page.waitForFunction(() => document.querySelector('.view-home #homeForm'));
    assert.equal(await page.locator('#discoveryIntro').isVisible(), true, 'V2 stays mounted for upward scrolling');
    assert.equal(await page.locator('.view-home #homeInput').innerText(), '更新后的研究草稿');
    await page.locator('#homeFiles [data-remove-home-file]').focus();
    await page.keyboard.press('Enter');
    await page.locator('#homeInput').fill('');
    // Apart from editor contents/attachment state, returning restores the same homepage DOM.
    assert.equal(await page.locator('.view-home .case-grid [data-home-example]').count(), 3);
    assert.ok(originalHome.includes('homeForm'));
    await page.goto(url + '#home-v2');
    await page.locator('#homeInput').fill('从V2 首页发起研究');
    await page.locator('#homeSendBtn').click();
    await page.waitForFunction(() => location.hash.startsWith('#conversation/'));
    assert.equal(await page.locator('#discoveryIntro').isVisible(), false);
    assert.equal(await page.locator('.view-home #homeForm').count(), 1);
    assert.match(await page.locator('#chatStream').innerText(), /从V2 首页发起研究/);
    assert.equal(await page.locator('#homeInput').innerText(), '');
    const casesPage = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'reduce' });
    casesPage.on('pageerror', error => errors.push(error.message));
    await casesPage.goto(url + '#home-v2');
    await casesPage.waitForFunction(() => document.querySelector('#intro-home-v2 .case-grid'));
    for (const key of ['stability', 'interface', 'knowledge']) {
      await casesPage.locator(`#intro-home-v2 [data-home-example="${key}"]`).click();
      const expected = await casesPage.evaluate(key => window.PVKDemoCases.get(key).steps[0], key);
      assert.equal(await casesPage.locator('#homeInput').innerText(), expected.user, 'Case selects its original first prompt');
      assert.deepEqual(await casesPage.locator('#homeFiles .kb-mf-name').allTextContents(), expected.files || [], 'Case selects its original attachments');
    }
    const draft = await casesPage.locator('#homeInput').innerText();
    const geometry = async () => casesPage.evaluate(() => {
      const sidebar = document.querySelector('#sidebar').getBoundingClientRect();
      const row = document.querySelector('.home-v2-cards').getBoundingClientRect();
      return { sidebar: sidebar.width, centered: Math.abs(row.left + row.width / 2 - (sidebar.right + innerWidth) / 2) < 1, width: row.width };
    });
    const expanded = await geometry();
    await casesPage.locator('#sidebarToggle').click();
    await casesPage.waitForFunction(() => document.querySelector('#appShell').classList.contains('sidebar-collapsed'));
    await casesPage.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const collapsed = await geometry();
    assert.ok(collapsed.sidebar < expanded.sidebar && collapsed.centered && collapsed.width === expanded.width, 'Collapse keeps V2 centered with the shared content width');
    assert.equal(await casesPage.locator('#homeInput').innerText(), draft);
    await casesPage.reload();
    await casesPage.waitForFunction(() => document.querySelector('#intro-home-v2 .case-grid'));
    assert.ok(await casesPage.locator('#appShell').evaluate(node => node.classList.contains('sidebar-collapsed')), 'V2 retains the saved sidebar mode');
    await casesPage.locator('#sidebarToggle').click();
    assert.ok((await geometry()).centered);
    await casesPage.locator('#accountAvatar').click();
    assert.equal(await casesPage.locator('#accountMenu').isVisible(), true, 'Sidebar account menu remains available in V2');
    await casesPage.keyboard.press('Escape');
    await casesPage.locator('#sessionSearchBtn').click();
    assert.equal(await casesPage.locator('#sessionSearchDialog').isVisible(), true, 'Sidebar search remains available in V2');
    await casesPage.keyboard.press('Escape');
    await casesPage.locator('#sidebar [data-view="knowledge"]').click();
    assert.equal(await casesPage.locator('#discoveryIntro').isVisible(), false);
    assert.equal(await casesPage.locator('.view-home .case-grid [data-home-example]').count(), 3, 'Navigation restores original case buttons');
    await casesPage.close();
    const playback = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'no-preference' });
    playback.on('pageerror', error => errors.push(error.message));
    await playback.clock.install();
    await playback.goto(url + '#home-v2');
    await playback.clock.runFor(100);
    const descriptions = playback.locator('#intro-home-v2 .home-v2-agent-description');
    const expectedDescriptions = await descriptions.allTextContents();
    const layerDescriptions = playback.locator('#intro-home-v2 .intro-layer-labels li span');
    const expectedLayerDescriptions = await layerDescriptions.allTextContents();
    assert.equal(expectedDescriptions.length, 4);
    assert.equal(expectedLayerDescriptions.length, 5);
    const verifyDescriptions = async () => {
      assert.deepEqual(await descriptions.allTextContents(), expectedDescriptions);
      assert.deepEqual(await layerDescriptions.allTextContents(), expectedLayerDescriptions);
      assert.ok(await layerDescriptions.evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().height > 0 && getComputedStyle(node).visibility === 'visible')));
      assert.ok(await descriptions.evaluateAll(nodes => nodes.every(node => {
        const card = node.closest('.intro-agent').getBoundingClientRect();
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top >= card.top && rect.bottom <= card.bottom
          && getComputedStyle(node).visibility === 'visible' && getComputedStyle(node).opacity === '1';
      })), 'All four descriptions remain visible inside their own nodes');
    };
    await verifyDescriptions();
    const labelGeometry = await playback.locator('#intro-home-v2 .intro-layer-labels li').evaluateAll(nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect(); return { left: rect.left, top: rect.top, bottom: rect.bottom };
    }));
    assert.equal(labelGeometry.length, 5);
    assert.ok(labelGeometry.every((rect, i) => Math.abs(rect.left - labelGeometry[0].left) < 1 && (!i || rect.top >= labelGeometry[i - 1].bottom)), 'Five layer labels form separate ordered rows');
    assert.equal(await playback.locator('#intro-home-v2 .intro-agent-scope').count(), 0);
    const identity = () => playback.locator('#intro-home-v2 .intro-agent.is-active').getAttribute('data-agent-identity');
    const layer = () => playback.locator('#intro-home-v2 .intro-topic.is-active').getAttribute('data-intro-topic');
    assert.equal(await identity(), 'central');
    await playback.clock.runFor(5000);
    assert.equal(await identity(), 'data');
    assert.equal(await layer(), 'electron');
    await verifyDeviceLink(playback);
    await verifyDescriptions();
    for (const key of ['perovskite', 'hole', 'transparent']) {
      await playback.clock.runFor(5000);
      assert.equal(await layer(), key);
      await verifyDeviceLink(playback);
    }
    const stoppedLayer = await layer();
    await playback.emulateMedia({ reducedMotion: 'reduce' });
    await playback.clock.runFor(10000);
    assert.equal(await layer(), stoppedLayer, 'Reduced motion pauses automatic layer changes');
    await verifyDeviceLink(playback);
    await playback.emulateMedia({ reducedMotion: 'no-preference' });
    await verifyDescriptions();
    await playback.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await playback.clock.runFor(10000);
    assert.equal(await identity(), 'central');
    await playback.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await playback.clock.runFor(5000);
    assert.equal(await identity(), 'data');
    await playback.locator('#homeV2Title').focus();
    await playback.evaluate(() => window.scrollTo(0, innerHeight));
    await playback.clock.runFor(100);
    await playback.waitForFunction(() => document.querySelector('.view-home #homeForm'));
    await playback.clock.runFor(10000);
    assert.equal(await identity(), 'data', 'V2 playback stops offscreen');
    const motion = await browser.newPage({ viewport: { width: 1920, height: 900 }, reducedMotion: 'no-preference' });
    motion.on('pageerror', error => errors.push(error.message));
    await motion.goto(url + '#intro');
    await motion.waitForFunction(() => document.querySelector('#intro-home-v2 #homeForm'));
    assert.equal(await motion.locator('#intro-home-v2 #homeForm').count(), 1, 'Composer is ready on direct V2 entry');
    const localTop = () => motion.evaluate(() => document.querySelector('.home-v2-agents').getBoundingClientRect().top - document.querySelector('#intro-home-v2').getBoundingClientRect().top);
    const during = await localTop();
    await motion.waitForFunction(() => Math.abs(document.querySelector('#intro-home-v2').getBoundingClientRect().top) < 1);
    assert.ok(Math.abs(await localTop() - during) < 1, 'Cards do not jump when the slide settles');
    const packets = () => motion.locator('#intro-home-v2 .agent-route-packet').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).strokeDashoffset));
    const offsets = await packets();
    await motion.waitForFunction(before => [...document.querySelectorAll('#intro-home-v2 .agent-route-packet')].some((node, i) => getComputedStyle(node).strokeDashoffset !== before[i]), offsets);
    await motion.emulateMedia({ reducedMotion: 'reduce' });
    await motion.waitForFunction(() => [...document.querySelectorAll('#intro-home-v2 .agent-route-packet')].every(node => getComputedStyle(node).opacity === '0'));
    assert.ok(await motion.locator('#intro-home-v2 .agent-route-packet').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '0')), 'Reduced motion removes transmission movement');
    const endpoints = await motion.evaluate(() => {
      const team = document.querySelector('#intro-home-v2 .intro-agent-team');
      const central = team.querySelector('.agent-route-primary').getBoundingClientRect();
      return [...team.querySelectorAll('.agent-route-wire')].every(wire => {
        const start = wire.getPointAtLength(0).matrixTransform(wire.getScreenCTM());
        const end = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(wire.getScreenCTM());
        const child = team.querySelector(`.agent-pill[data-agent-identity="${wire.dataset.routeWire}"]`).getBoundingClientRect();
        return Math.abs(start.x - central.right) < 1 && Math.abs(start.y - central.top - central.height / 2) < 1
          && Math.abs(end.x - child.left) < 1 && Math.abs(end.y - child.top - child.height / 2) < 1;
      });
    });
    assert.equal(endpoints, true, 'Shared wires remain anchored to capsule edges after motion');
    await motion.evaluate(() => window.PerovskiteDemo.showView('knowledge'));
    assert.equal(await motion.locator('.view-home #homeForm').count(), 1, 'Route changes restore the original composer');
    await motion.goto(url + '#conversation/stability');
    await motion.waitForSelector('#composerAgentPanel');
    assert.equal(await motion.locator('#composerAgentPanel .agent-pill-status').count(), 4, 'Actual conversation capsules preserve their execution statuses');
    assert.equal(await motion.locator('#composerAgentPanel .agent-route-packet').count(), 3);
    assert.deepEqual(errors, []);
    console.log('PASS: 720px V2, compact slabs and active grey leader, wide agent graph, matching case capsules, sidebar, composer and motion lifecycle.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
