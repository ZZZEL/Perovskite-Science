const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(60000);
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
  const inspector = () => page.locator('#iwInspector').innerText();
  const pick = index => page.locator(`[data-iw-pick="layer-${index}"]`);
  const colors = async (hovered = null, target = page) => target.waitForFunction(hovered => [...document.querySelectorAll('#researchInterface .iw-layer')].every(button => {
    const expected = hovered && button.getAttribute('data-iw-pick') !== hovered ? .55 : 1;
    return Math.abs(Number(getComputedStyle(button.querySelector('.iw-slab')).opacity) - expected) < .01;
  }), hovered == null ? null : `layer-${hovered}`);
  const screenshot = name => page.locator('#researchInterface').screenshot({ path: path.resolve(__dirname, `../previews/${name}.png`), animations: 'disabled' });
  const render = (objects, id = 'fixture') => page.evaluate(({objects, id}) => PVKInterfaceWorkbench.render(document.querySelector('#researchInterface'), objects, {id}), {objects, id});
  const settled = async (target = page) => {
    await target.waitForFunction(() => {
      const buttons = [...document.querySelectorAll('.iw-stack [data-iw-pick]')];
      const active = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
      return active >= 0 && buttons.every(button => {
        return Math.abs(Number(gsap.getProperty(button.querySelector('.iw-layer-body'), 'y'))) < .01
          && Math.abs(Number(gsap.getProperty(button.querySelector('.iw-layer-body'), 'scaleX')) - 1) < .01
          && getComputedStyle(button).transform === 'none';
      });
    });
  };
  const noContacts = async (target = page) => {
    assert.equal(await target.locator('.iw-contact, .iw-contact-target, .iw-contact-sheet, .iw-modification, .iw-surface-band, [data-iw-pick^="contact-"]').count(), 0, 'Contacts have no rendered body, target, decoration or information');
    assert.equal(await target.locator('.iw-stack button').count(), await target.locator('.iw-layer').count(), 'Only material layers are interactive');
    assert.doesNotMatch(await target.locator('#iwInspector').innerText(), /接触界面|修饰形式|修饰位置|修饰情况|界面位置/);
  };
  const closedCuboids = async () => {
    const slabs = await page.locator('.iw-layer').evaluateAll(buttons => buttons.map(button => {
      const svg = button.querySelector('.iw-slab');
      const top = svg.querySelector('.iw-slab-top'), side = svg.querySelector('.iw-slab-side');
      const front = svg.querySelector('.iw-slab-front').getBBox();
      const point = (path, distance) => {
        const p = path.getPointAtLength(distance);
        return [p.x, p.y];
      };
      const depth = Math.hypot(40, 19);
      return { thin: button.classList.contains('iw-thickness-thin'),
        viewHeight: svg.viewBox.baseVal.height, renderedHeight: svg.getBoundingClientRect().height,
        front: {x:front.x,y:front.y,width:front.width,height:front.height},
        topHeight: top.getBBox().height, sideLength: side.getTotalLength(),
        topCorners: [0, depth, depth + front.width, depth * 2 + front.width].map(d => point(top, d)),
        sideCorners: [0, depth, depth + front.height, depth * 2 + front.height].map(d => point(side, d)) };
    }));
    const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < .02, `${label}: ${actual} vs ${expected}`);
    const pointNear = (actual, expected) => actual.forEach((v, i) => near(v, expected[i], 'Shared cuboid corner'));
    const scale = slabs[0].renderedHeight / slabs[0].viewHeight;
    for (const slab of slabs) {
      const {x,y,width,height} = slab.front;
      near(slab.topHeight, 19, 'Thin and normal layers retain the same perspective depth');
      near(y, 22, 'Every cuboid uses the same cap origin');
      near(slab.viewHeight, 25 + height, 'SVG frame includes the same cap and insets for every material');
      near(height, slab.thin ? 29.5 : 59, 'Only material thickness changes at 1:2');
      near(slab.renderedHeight / slab.viewHeight, scale, 'SVG fitting does not flatten thin-layer perspective');
      near(slab.sideLength, 2 * (Math.hypot(40,19) + height), 'Side is a closed parallelogram');
      [[x,y],[x+40,y-19],[x+width+40,y-19],[x+width,y]].forEach((p,i) => pointNear(slab.topCorners[i],p));
      [[x+width,y],[x+width+40,y-19],[x+width+40,y+height-19],[x+width,y+height]].forEach((p,i) => pointNear(slab.sideCorners[i],p));
    }
    const topPaths = await page.locator('.iw-layer .iw-slab-top').evaluateAll(nodes => nodes.map(node => node.getAttribute('d')));
    assert.equal(new Set(topPaths).size, 1, 'All material caps use the exact same geometry');
  };
  const uniformGaps = async (hover = false) => {
    const {gaps, scale, active} = await page.locator('#researchInterface .iw-stack').evaluate(stack => {
      const layers = [...stack.querySelectorAll('.iw-layer')];
      const bodies = layers.map(layer => layer.querySelector('.iw-slab-front').getBoundingClientRect());
      const svg = layers[0].querySelector('.iw-slab');
      return { gaps: bodies.slice(1).map((body, i) => body.top - bodies[i].bottom),
        scale: svg.getBoundingClientRect().height / svg.viewBox.baseVal.height,
        active: layers.findIndex(layer => layer.classList.contains('is-hovered')) };
    });
    if (hover) assert.ok(active >= 0, 'A hovered layer opens its adjacent gaps');
    gaps.forEach((gap, index) => {
      const designGap = hover && (index === active || index + 1 === active) ? 16 : 8;
      assert.ok(Math.abs(gap - designGap * scale) < .05, `Front-face gap is ${designGap}px before fitting: ${gap} vs ${designGap * scale}`);
    });
  };
  const fitted = async height => {
    await page.setViewportSize({ width: 1920, height });
    await page.waitForFunction(() => {
      const scene = document.querySelector('#researchInterface .iw-scene'), diagram = scene.querySelector('.iw-diagram');
      const a = scene.getBoundingClientRect(), b = diagram.getBoundingClientRect();
      return b.top >= a.top && b.bottom <= a.bottom + 1 && Math.abs((a.top + a.bottom) - (b.top + b.bottom)) < 2;
    });
    assert.equal(await page.locator('.iw-layout').evaluate(el => {
      const scene = el.querySelector('.iw-scene'), card = el.querySelector('.iw-inspector');
      const a = el.getBoundingClientRect(), b = card.getBoundingClientRect();
      const top = b.top; scene.scrollTop = 500;
      const panel = document.querySelector('#panel-interface');
      return scene.scrollTop === 0 && card.getBoundingClientRect().top === top && b.top >= a.top && b.bottom <= a.bottom + 1
        && panel.scrollHeight <= panel.clientHeight + 1;
    }), true, 'Diagram fits available height and the inspector stays bounded');
  };
  const panelFits = async ({allowDetailScroll = false} = {}) => {
    await page.waitForFunction(() => {
      const column = document.querySelector('.workbench-column');
      const bounds = column.getBoundingClientRect();
      const bottomInset = parseFloat(getComputedStyle(column).paddingBottom);
      const shell = document.querySelector('#workbenchShell').getBoundingClientRect();
      return bounds.bottom <= innerHeight + 1 && Math.abs(shell.bottom - (bounds.bottom - bottomInset)) < 2;
    });
    await page.waitForFunction(() => {
      const scene = document.querySelector('#researchInterface .iw-scene').getBoundingClientRect();
      const diagram = document.querySelector('#researchInterface .iw-diagram').getBoundingClientRect();
      return diagram.top >= scene.top - 1 && diagram.bottom <= scene.bottom + 1
        && diagram.left >= scene.left - 1 && diagram.right <= scene.right + 1
        && Math.min(Math.abs(scene.width - diagram.width), Math.abs(scene.height - diagram.height)) < 1;
    });
    const result = await page.evaluate(() => {
      const panel = document.querySelector('#panel-interface').getBoundingClientRect();
      const inspector = document.querySelector('.iw-inspector').getBoundingClientRect();
      const details = document.querySelector('.iw-details');
      const layout = document.querySelector('.iw-layout');
      const stacked = layout.dataset.iwLayout === 'stacked';
      const face = layout.querySelector(stacked ? '.iw-slab-top' : '.iw-slab-front').getBoundingClientRect();
      const card = document.querySelector('.iw-inspector'), cardStyle = getComputedStyle(card);
      const title = card.querySelector('h3').getBoundingClientRect(), role = card.querySelector('.iw-card-head > span').getBoundingClientRect();
      const selectors = ['#panel-interface', '#researchInterface', '.iw-workspace', '.iw-layout', '.iw-scene', '.iw-details', '#iwInspector', '.iw-inspector', '.iw-inspector-content'];
      return {
        directLayout: document.querySelector('#panel-interface > #researchInterface.iw-layout') !== null
          && document.querySelector('#researchInterface > .iw-scene') !== null
          && document.querySelector('#researchInterface > .iw-details') !== null,
        directInspector: document.querySelector('.iw-details > section#iwInspector.iw-inspector') === card
          && !document.querySelector('.iw-inspector-host, #iwInspector .iw-inspector')
          && card.getAttribute('aria-live') === 'polite' && card.getAttribute('aria-atomic') === 'true',
        sharedAction: (() => {
          const button = card.querySelector('[data-iw-analyze-composition]');
          const reference = document.createElement('button');
          reference.className = 'btn btn-sm'; reference.textContent = button.textContent;
          document.body.append(reference);
          const actual = getComputedStyle(button), expected = getComputedStyle(reference);
          const keys = ['font', 'minHeight', 'padding', 'borderRadius', 'color', 'backgroundColor', 'borderColor', 'whiteSpace', 'overflowWrap'];
          const equal = keys.every(key => actual[key] === expected[key]);
          reference.remove();
          return button.matches('.btn.btn-sm') && equal;
        })(),
        widthError: Math.abs(inspector.width - face.width),
        stackedEdgeError: stacked ? Math.max(Math.abs(inspector.left - face.left), Math.abs(inspector.right - face.right)) : 0,
        centerError: Math.abs((inspector.top + inspector.bottom) - (details.getBoundingClientRect().top + details.getBoundingClientRect().bottom)),
        cardSpec: {
          padding: [cardStyle.paddingTop, cardStyle.paddingRight, cardStyle.paddingBottom, cardStyle.paddingLeft],
          gap: cardStyle.rowGap,
          clearHeading: title.right <= role.left + 1 && Math.abs(title.top - role.top) < parseFloat(getComputedStyle(card.querySelector('h3')).lineHeight) / 2,
          boundedSections: [...card.children].every(el => {
            const rect = el.getBoundingClientRect();
            return rect.left >= inspector.left + 12 && rect.right <= inspector.right - 12;
          }),
          actionRightError: Math.abs(card.querySelector('.btn').getBoundingClientRect().right - (inspector.right - parseFloat(cardStyle.paddingRight) - parseFloat(cardStyle.borderRightWidth)))
        },
        alignedLabels: [...layout.querySelectorAll('.iw-layer-name')].every(label => {
          const name = label.querySelector('strong').getBoundingClientRect();
          const role = label.querySelector('.muted')?.getBoundingClientRect();
          const bounds = label.getBoundingClientRect();
          const number = label.previousElementSibling.getBoundingClientRect();
          return !role || Math.abs(name.left - bounds.left) < 1
            && Math.abs(role.right - bounds.right) < 1
            && name.right <= role.left
            && Math.abs(name.top - role.top) < 3
            && Math.abs((number.top + number.bottom) - (bounds.top + bounds.bottom)) < 1;
        }),
        labelErrors: [...layout.querySelectorAll('.iw-layer-name > *, .iw-layer-number')].map(label => {
          const reference = document.createElement('span');
          reference.textContent = label.textContent;
          reference.style.cssText = `position:fixed;visibility:hidden;white-space:nowrap;font:${getComputedStyle(label).font};`;
          document.body.append(reference);
          const actualRange = document.createRange(), referenceRange = document.createRange();
          actualRange.selectNodeContents(label); referenceRange.selectNodeContents(reference);
          const actual = actualRange.getBoundingClientRect(), expected = referenceRange.getBoundingClientRect();
          reference.remove();
          return Math.max(Math.abs(actual.width - expected.width), Math.abs(actual.height - expected.height));
        }),
        sizingWrappers: document.querySelectorAll('#researchInterface .iw-fit, #researchInterface .iw-workspace > .iw-structure').length,
        fill: (() => {
          const scene = document.querySelector('#researchInterface .iw-scene').getBoundingClientRect();
          const diagram = document.querySelector('#researchInterface .iw-diagram').getBoundingClientRect();
          const layout = document.querySelector('#researchInterface.iw-layout').getBoundingClientRect();
          const root = document.querySelector('#researchInterface').getBoundingClientRect();
          return Math.min(Math.abs(scene.width - diagram.width), Math.abs(scene.height - diagram.height)) < 1
            && Math.abs(layout.width - root.width) < 1 && Math.abs(layout.height - root.height) < 1;
        })(),
        overflow: selectors.flatMap(selector => {
          const root = document.querySelector('#researchInterface');
          const el = root.matches(selector) ? root : document.querySelector(selector.startsWith('.') ? `#researchInterface ${selector}` : selector);
          return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1
            ? [{selector, width:el.clientWidth, scrollWidth:el.scrollWidth, height:el.clientHeight, scrollHeight:el.scrollHeight}] : [];
        }),
        clipped: [...document.querySelectorAll('.iw-properties dt, .iw-properties dd, .iw-inspector h3, .iw-inspector-actions')].filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.top < inspector.top || rect.bottom > inspector.bottom + 1
            || rect.left < Math.max(panel.left, inspector.left) || rect.right > Math.min(panel.right, inspector.right) + 1;
        }).map(el => el.textContent),
        fields: document.querySelectorAll('.iw-properties > div').length,
        propertyColumns: getComputedStyle(document.querySelector('.iw-properties')).gridTemplateColumns.split(' ').length,
        columns: getComputedStyle(document.querySelector('.iw-layout')).gridTemplateColumns.split(' ').length
      };
    });
    if (allowDetailScroll) {
      assert.ok(result.overflow.every(entry => entry.selector === '.iw-details' && entry.scrollWidth <= entry.width + 1), 'Only details may scroll vertically when a very short panel cannot fit the native-font card');
      await page.locator('.iw-details').evaluate(el => el.scrollTop = el.scrollHeight);
      assert.ok(await page.locator('.iw-inspector-actions').evaluate(el => {
        const bounds = el.getBoundingClientRect(), viewport = el.closest('.iw-details').getBoundingClientRect();
        return bounds.top >= viewport.top - 1 && bounds.bottom <= viewport.bottom + 1;
      }), 'The composition action remains reachable in the short-panel fallback');
      await page.locator('.iw-details').evaluate(el => el.scrollTop = 0);
    } else {
      assert.deepEqual(result.overflow, [], 'The default workbench and inspector have no internal overflow');
      assert.ok(result.centerError < 2, 'Material details are vertically centered in their available column');
    }
    assert.ok(result.widthError < 1 && result.stackedEdgeError < 1, `Card matches the front face in side-by-side mode and both full silhouette edges in stacked mode: ${JSON.stringify({viewport: page.viewportSize(), widthError: result.widthError, edgeError: result.stackedEdgeError})}`);
    assert.ok(result.labelErrors.every(error => error < 1), 'Rendered diagram text retains the native product font size while the cuboids scale');
    assert.ok(result.alignedLabels, 'Normal and thin layers align material left and function right on one line, with centered layer numbers');
    assert.deepEqual(result.cardSpec.padding, ['12px', '12px', '12px', '12px'], 'The material card uses the compact product card inset');
    assert.equal(result.cardSpec.gap, '12px', 'Heading, data and actions share the product content gap');
    assert.ok(result.cardSpec.clearHeading && result.cardSpec.boundedSections && result.cardSpec.actionRightError < 1, 'Heading adapts without overlap; sections and action honor the same internal content edge');
    assert.equal(result.directLayout && result.sizingWrappers === 0 && result.fill, true, 'One direct layout fills the tab; the diagram fills its limiting dimension without nested sizing wrappers');
    assert.equal(result.directInspector, true, 'The live update region and material card are the same semantic section');
    assert.equal(result.sharedAction, true, 'Analysis action uses the shared compact button geometry and typography');
    assert.deepEqual(result.clipped, [], 'All material fields and the composition action remain visible');
    assert.equal(result.fields, 5, 'The function moves to the heading and measurement basis is removed');
    assert.equal(result.propertyColumns, 1, 'Material properties remain in one column at every panel height');
    assert.doesNotMatch(await inspector(), /计量口径/);
    assert.equal(await page.locator('.iw-inspector .iw-card-head > span').innerText(), '钙钛矿吸光层', 'The selected material function appears in the upper-right heading');
    return result;
  };
  try {
    await page.goto(url + '#conversation/interface', {waitUntil: 'domcontentloaded'});
    await page.locator('#tab-interface').click();
    assert.equal(await page.locator('.iw-layer').count(), 7, 'The actual interface demo uses seven materials');
    assert.deepEqual(await page.locator('.iw-layer strong').allTextContents(), ['Au', 'SnO₂', 'C₆₀', 'FA₀.₉₂Cs₀.₀₈PbI₃', '2PACz', 'NiOx', 'FTO']);
    assert.equal(await pick(3).getAttribute('aria-pressed'), 'true');
    const headingChecks = await page.locator('#iwInspector').evaluate(card => {
      const checks = [];
      const samples = [
        ['FA₀.₉₂Cs₀.₀₈PbI₃', '吸光层'], ['2PACz', '界面修饰层'],
        ['超长材料名称'.repeat(6), '界面修饰层'],
        ['LongMaterialComposition'.repeat(3), 'VeryLongMaterialFunction'.repeat(3)]
      ];
      for (const [name, roleText] of samples) {
      let baselineOffset;
      for (const width of [200, 240, 300, 420]) {
        const probe = card.cloneNode(true);
        probe.removeAttribute('id'); probe.removeAttribute('aria-live');
        probe.style.cssText = `position:fixed;left:0;top:0;width:${width}px;visibility:hidden;`;
        const title = probe.querySelector('h3'), role = probe.querySelector('.iw-card-head > span');
        title.textContent = name; role.textContent = roleText;
        document.body.append(probe);
        const firstLine = element => {
          const range = document.createRange();
          range.setStart(element.firstChild, 0); range.setEnd(element.firstChild, 1);
          return range.getBoundingClientRect();
        };
        const a = firstLine(title), b = firstLine(role);
        baselineOffset ??= a.top - b.top;
        checks.push({width, name, aligned: Math.abs(a.top - b.top - baselineOffset) < 1,
          bounded: title.getBoundingClientRect().right <= role.getBoundingClientRect().left + 1
            && [title, role].every(el => el.scrollWidth <= el.clientWidth + 1)});
        probe.remove();
      }
      }
      return checks;
    });
    assert.ok(headingChecks.every(check => check.aligned && check.bounded), `Card titles and roles retain first-line alignment across wrapping: ${JSON.stringify(headingChecks)}`);
    for (const height of [480,580,720,900,1080,1600]) {
      await page.setViewportSize({width:1920,height});
      await panelFits({allowDetailScroll: height === 480});
    }
    for (const [height, columns] of [[480, 2], [700, 1], [900, 1], [480, 2], [700, 1]]) {
      await page.locator('#panel-interface').evaluate((el, height) => el.style.height = `${height}px`, height);
      await page.waitForFunction(columns => getComputedStyle(document.querySelector('.iw-layout')).gridTemplateColumns.split(' ').length === columns, columns);
      assert.equal((await panelFits()).columns, columns, 'Use stacked content when it fits and side-by-side content when height is limited');
    }
    await page.locator('#panel-interface').evaluate(el => el.style.removeProperty('height'));
    await page.setViewportSize({width:1920,height:1080});
    await noContacts();
    await closedCuboids();
    assert.deepEqual(await page.locator('.iw-layer').evaluateAll(buttons => {
      const thin = buttons.find(b => b.classList.contains('iw-thickness-thin'));
      const thick = buttons.find(b => b.classList.contains('iw-thickness-thick'));
      return {thin:parseFloat(getComputedStyle(thin).height), thick:parseFloat(getComputedStyle(thick).height)};
    }), {thin:54.5, thick:84}, 'Body thickness is 1:2 while cap depth and outer insets are identical');
    assert.deepEqual(await page.locator('#researchInterface .iw-stack').evaluate(el => {
      const css = getComputedStyle(el), buttons = [...el.querySelectorAll('.iw-layer')];
      return { padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft],
        frame: el.closest('.iw-diagram').offsetWidth, height: el.offsetHeight,
        expected: 16 + buttons.reduce((sum, button) => sum + parseFloat(getComputedStyle(button).height), 0) - 17 * (buttons.length - 1) };
    }).then(({height, expected, ...geometry}) => { assert.ok(Math.abs(height - expected) <= .5, 'Each layer reserves its body and cap plus the uniform gap'); return geometry; }),
    {padding:['8px','8px','8px','8px'],frame:380}, 'Trim unused frame space while preserving the original 364px slab width and hover clearance');
    const before = await page.evaluate(() => JSON.stringify(PVKWorkbenchContext.get()));
    await page.mouse.move(0,0); await settled(); await uniformGaps();
    await colors();
    const stableTop = await pick(1).evaluate(el => el.getBoundingClientRect().top);
    await pick(1).hover();
    await page.waitForFunction(() => Number(gsap.getProperty(document.querySelector('[data-iw-pick="layer-3"] .iw-layer-body'),'y')) < -7.99);
    assert.equal(await pick(3).getAttribute('aria-pressed'), 'true', 'Hover never commits selection');
    assert.equal(await pick(1).evaluate(el => el.getBoundingClientRect().top), stableTop, 'Hover keeps hit targets stationary');
    await uniformGaps(true);
    await colors(1);
    assert.ok(Number(await pick(1).locator('.iw-slab-light').evaluate(el => getComputedStyle(el).opacity)) > .35);
    await closedCuboids();
    await page.mouse.move(0,0); await settled();
    await closedCuboids();
    await uniformGaps();
    await colors();
    await pick(2).locator('strong').click();
    await colors(2);
    await settled(); await uniformGaps();
    assert.equal(await pick(2).getAttribute('aria-pressed'), 'true', 'Click restores normal spacing even before the pointer leaves');
    await page.mouse.move(0,0); await pick(2).hover();
    await page.waitForFunction(() => Number(gsap.getProperty(document.querySelector('[data-iw-pick="layer-3"] .iw-layer-body'),'y')) < -7.99);
    await pick(2).click(); await settled(); await uniformGaps();
    await page.mouse.move(0,0); await settled();
    await colors();
    // Opacity follows the pointer independently of selection, without a timer.
    await pick(0).hover(); await colors(0);
    assert.equal(await pick(2).getAttribute('aria-pressed'), 'true', 'Hover colors do not select another material');
    await page.waitForTimeout(3300); await colors(0);
    await pick(6).hover(); await colors(6);
    await page.mouse.move(0,0); await colors();
    assert.match(await inspector(), /2PACz[\s\S]*第 3 层/);
    assert.equal(await pick(2).locator('.iw-slab').evaluate(el => getComputedStyle(el).filter === 'none'), false);
    assert.equal(await pick(2).locator('.iw-selection-outline').evaluateAll(nodes => nodes.every(el => getComputedStyle(el).stroke !== 'rgb(40, 134, 90)')), true);
    for (const index of [0,3,6,2]) {
      await page.evaluate(() => {
        window.__inspectorFrames = new Promise(resolve => {
          document.addEventListener('click', () => {
            const card = document.querySelector('#iwInspector');
            const samples = [];
            const start = performance.now();
            function sample() {
              const rect = card.getBoundingClientRect();
              samples.push({ x: rect.x, y: rect.y, width: rect.width, height: rect.height, transform: getComputedStyle(card).transform });
              if (performance.now() - start < 250) requestAnimationFrame(sample);
              else resolve(samples);
            }
            sample();
          }, { once: true });
        });
      });
      await pick(index).click();
      const frames = await page.evaluate(() => window.__inspectorFrames);
      assert.ok(frames.every(frame => frame.transform === 'none'), 'Material selection never translates the information card');
      for (const key of ['x', 'y', 'width', 'height']) {
        const values = frames.map(frame => frame[key]);
        assert.ok(Math.max(...values) - Math.min(...values) < .1, `Information card ${key} stays stable throughout selection feedback`);
      }
      assert.equal(await pick(index).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.iw-layer[aria-pressed="true"]').count(),1);
      await settled(); await uniformGaps();
    }
    await page.mouse.move(0,0); await settled();
    await pick(0).focus(); await page.keyboard.press('Home');
    assert.equal(await pick(6).evaluate(el => el === document.activeElement),true);
    for (let index=5; index>=0; index--) {
      await page.keyboard.press('ArrowDown');
      assert.equal(await pick(index).getAttribute('aria-pressed'),'true','Keyboard visits only actual materials');
      await noContacts();
      await settled(); await uniformGaps();
    }
    await page.keyboard.press('End'); assert.equal(await pick(0).getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(() => JSON.stringify(PVKWorkbenchContext.get())),before,'Inspection never mutates research data');
    await page.locator('.wp-split').focus(); await page.keyboard.press('End');
    for (const height of [580,720,1080,1600]) await fitted(height);
    await fitted(900); await pick(3).click(); await page.mouse.move(0,0); await settled();
    await screenshot('interface-seven-layers');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches && [...document.querySelectorAll('.iw-slab')].every(el => Number(getComputedStyle(el).opacity) === 1));
    assert.equal(await page.locator('.iw-slab').evaluateAll(nodes => nodes.every(el => Number(getComputedStyle(el).opacity) === 1)), true, 'Reduced motion clears previous hover transitions');
    await pick(1).hover();
    await colors(1);
    assert.equal(await page.locator('.iw-layer-body').evaluateAll(nodes => nodes.every(el => getComputedStyle(el).transform === 'none')),true);
    await pick(2).click(); await page.mouse.move(0,0); await settled(page,true);
    await colors();
    for(const width of [1920,2560,3200]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      assert.equal(await page.locator('#researchInterface').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
      await noContacts();
      await closedCuboids(); await uniformGaps();
    }
    const source = await page.evaluate(()=>PVKDemoCases.get('interface').workbench(9).interfaces[0]);
    const fixture = {...source, id:'fixture-materials', contacts:[{index:1,modifications:[{form:'surface',material:'不显示的接触记录',side:'upper'}]}]};
    fixture.layers[2].thickness={value:1,unit:'nm'};fixture.layers[3].thickness=500;fixture.layers[3].thicknessUnit='nm';
    await render([fixture]); await pick(2).click();
    assert.match(await inspector(),/1 nm/); await pick(3).click(); assert.match(await inspector(),/500 nm/);
    await noContacts(); assert.doesNotMatch(await page.locator('#researchInterface').innerText(),/不显示的接触记录/);
    // A thin top material keeps its full-depth cap while neighboring layers separate.
    fixture.layers[fixture.layers.length - 1].thickness = {value:1,unit:'nm'};
    fixture.layers[1].thickness = {value:1,unit:'nm'};
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:1920,height:580});
    await render([fixture], 'thin-top');
    await page.mouse.move(0,0); await settled(); await uniformGaps();
    await pick(0).hover();
    await page.waitForFunction(() => Number(gsap.getProperty(document.querySelector('#researchInterface .iw-layer-body'),'y')) < -7.99);
    await closedCuboids();
    assert.equal(await page.locator('.iw-layer').first().locator('.iw-slab-top').evaluate(top => {
      const face = top.getBoundingClientRect();
      for (let ancestor = top.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (!/hidden|clip|auto|scroll/.test(getComputedStyle(ancestor).overflowY)) continue;
        const clip = ancestor.getBoundingClientRect();
        if (face.top < clip.top - .5 || face.bottom > clip.bottom + .5) return false;
      }
      return true;
    }), true, 'Hover never clips the perspective cap of a topmost thin material');
    await page.mouse.move(0,0); await settled();
    await uniformGaps();
    await render([{id:'blank-values', layers:[
      {material:'空值检查', thickness:'——', composition:'未报告', ratio:'—'},
      {material:'数值检查', thickness:500}
    ]}], 'blank-values');
    await pick(0).click();
    assert.deepEqual(await page.locator('.iw-properties dd').allTextContents(), ['空值检查', '第 1 层', '', '', ''], 'Missing fields retain their rows with blank values');
    await pick(1).click();
    assert.equal(await page.locator('.iw-properties dd').nth(2).innerText(), '500', 'A missing unit never leaves an empty unit annotation');
    // Archived partial structures stay faithful; no inferred SAM slab or contact inspector.
    const archive = await page.evaluate(()=>PVKInterfaceRun.researchProcess.interfaces);
    await render(archive,'archive');
    assert.equal(await page.locator('#researchInterface select, .iw-object-control, .iw-select-chevron').count(), 0, 'Multiple supplied structures never recreate a selector');
    assert.deepEqual(await page.evaluate(() => Object.keys(PVKInterfaceWorkbench)), ['render'], 'Remove the unused structure switching API');
    assert.equal(await page.locator('.iw-layer').count(),2);await noContacts();
    await render([archive.find(entry => entry.id === 'interface-real-anchoring')], 'archive');
    assert.match(await inspector(),/Perovskite/); await noContacts();
    const touch = await browser.newPage({viewport:{width:1920,height:900},hasTouch:true});
    try {
      await touch.goto(url+'#conversation/interface',{waitUntil:'domcontentloaded'});await touch.locator('#tab-interface').click();
      for (const viewport of [{width:1920,height:900},{width:2560,height:580}]) {
        await touch.setViewportSize(viewport);
        for(const button of await touch.locator('.iw-layer').all()) {
          await button.tap();assert.equal(await button.getAttribute('aria-pressed'),'true');await settled(touch);await noContacts(touch);
        }
      }
    } finally {await touch.close();}
    await render([{id:'mapped',startLayerNumber:3,lower:'NiOx',upper:'钙钛矿'}]);await pick(0).click();assert.match(await inspector(),/第 3 层/);
    await render([{id:'long',layers:[
      {material:'<img src=x onerror="window.__iwXss=1">'+'超长材料'.repeat(20),role:'VeryLongMaterialFunction'.repeat(6)},
      {material:'钙钛矿'}
    ]}]);
    await page.setViewportSize({width:1920,height:900});await pick(0).click();
    assert.equal(await page.locator('#researchInterface img').count(),0);assert.equal(await page.evaluate(()=>window.__iwXss),undefined);
    assert.equal(await page.locator('#researchInterface').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
    assert.equal(await page.locator('.iw-inspector').evaluate(card => [...card.querySelectorAll('header, h3, header > span, .iw-inspector-content, footer, .btn, dd')].every(el => {
      const bounds = card.getBoundingClientRect(), rect = el.getBoundingClientRect();
      return rect.left >= bounds.left && rect.right <= bounds.right + 1 && el.scrollWidth <= el.clientWidth + 1;
    })), true, 'Long material names, unbroken functions, data and the button stay within the card');
    await page.mouse.move(0,0); await settled(); await closedCuboids(); await uniformGaps();
    await render([{id:'empty',layers:[]}]);assert.match(await page.locator('.iw-empty').innerText(),/尚未明确材料层/);assert.match(await inspector(),/0 层/);
    await render([]);assert.match(await page.locator('#researchInterface').innerText(),/暂无界面输出/);
    assert.equal(await page.locator('#researchInterface').evaluate(root =>
      ['iw-layout', 'research-object'].every(name => !root.classList.contains(name))
      && ['data-iw-layout', 'data-research-object', 'data-domain', 'tabindex', 'aria-label'].every(name => !root.hasAttribute(name))), true, 'Empty output clears layout and research metadata from the shared mount');
    await render([{id:'restored',title:'恢复后的结构',lower:'NiOx',upper:'钙钛矿'}], 'restored');
    assert.equal(await page.locator('#panel-interface > #researchInterface.iw-layout > .iw-scene').count(),1);
    assert.equal(await page.locator('#researchInterface .iw-layout, #researchInterface article.research-object').count(),0);
    assert.equal(await page.locator('#researchInterface').getAttribute('data-research-object'),'restored');
    assert.equal(await page.locator('#researchInterface').getAttribute('aria-label'),'恢复后的结构');
    await page.mouse.move(0,0); await settled(); await closedCuboids(); await uniformGaps();
    const empty = await browser.newPage({viewport:{width:1920,height:900},reducedMotion:'reduce'});
    try {
      await empty.addInitScript(() => localStorage.setItem('pvk.conversations.v1', JSON.stringify({version:1,demoCatalogVersion:15,sessions:[{id:'empty',title:'空对话',messages:[],layers:[],files:[]}]})));
      await empty.goto(url+'#conversation/empty', {waitUntil:'domcontentloaded'});
      await empty.locator('#workbenchReopen').click();
      for (const viewport of [{width:1920,height:900},{width:2560,height:720},{width:3440,height:560},{width:1920,height:400}]) {
        await empty.setViewportSize(viewport);
        assert.equal(await empty.locator('#workbenchEmpty .iw-diagram, .iw-placeholder-layer').count(), 0, 'Empty workbenches have no synthetic material diagram');
        assert.equal(await empty.locator('#workbenchEmpty').innerText(), '暂无器件结构');
      }
      assert.equal(await empty.locator('#workbenchEmpty button').count(),0);
    } finally {await empty.close();}
    assert.deepEqual(errors,[]);
    console.log('PASS: stationary inspector through every selection frame, silhouette-aligned cards, centered details, native-size product text, adaptive fitting, cuboid geometry, hover spacing, keyboard, reduced motion, touch, archives and data integrity.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
