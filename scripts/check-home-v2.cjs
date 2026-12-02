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

    for (const [width, height] of [[990,600],[1024,580],[1280,720],[1440,900],[1751,800],[1920,1080],[1920,900],[1920,720],[1920,580],[1920,400],[1920,300],[2560,1440],[3440,900]]) {
      await page.setViewportSize({width,height});
      await page.goto(url+'#home-v2');
      await page.waitForFunction(()=>document.querySelector('#intro-home-v2 #homeForm'));
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
      const layout=await page.evaluate(()=>{
        const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};};
        return {cards:r('.home-v2-cards'),cases:r('.home-v2-cases'),input:r('#homeForm .cmdbox'),overview:r('.home-v2-overview'),sidebar:r('#sidebar'),stage:document.querySelector('#intro-home-v2').scrollHeight,overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(layout.overflow,false);assert.equal(layout.stage,height);
      const available=width-layout.sidebar.right-2*(width<=1250?16:32);
      assert.equal(layout.input.width,Math.min(720,available));assert.equal(layout.cards.width,Math.min(1040,available));
      assert.equal(await page.locator('.home-v2-cards').evaluate(n=>getComputedStyle(n).gap),'8px','Card gap matches case-to-input gap');
      assert.ok(layout.cards.height <= 264, 'Introduction stays shallow');
      assert.ok(Math.abs((layout.cards.left+layout.cards.right-layout.input.left-layout.input.right)/2)<1, 'Introduction and input share a center');
      assert.ok(await page.locator('.home-v2-card').evaluateAll(ns=>ns.every(n=>{const s=getComputedStyle(n);return s.backgroundColor!=='rgba(0, 0, 0, 0)'&&parseFloat(s.borderTopWidth)===1&&parseFloat(s.borderRadius)>0;})), 'Two bounded tinted cards');
      assert.ok(await page.locator('.home-v2').evaluate(n=>getComputedStyle(n).backgroundImage==='none'&&getComputedStyle(n).backgroundColor===getComputedStyle(document.body).backgroundColor), 'V2 retains the plain V1 canvas');
      assert.equal(await page.locator('.home-v2-device-note').count(),0,'No illustrative footnote');
      assert.ok(Math.abs(layout.input.bottom-height+12)<1,'Input stays 12px above viewport bottom');
      assert.ok(Math.abs(layout.input.top-layout.cases.bottom-8)<1,'Cases precede input by 8px');
      assert.ok(Math.abs((layout.cards.left+layout.cards.right)/2-(layout.sidebar.right+width)/2)<1,'Centered beside sidebar');
      assert.ok(layout.overview.bottom<=layout.cases.top,'Scrollable introduction remains above input dock');
      assert.equal(await page.locator('#homeInput').count(),1);assert.equal(await page.locator('.case-grid').count(),1);
      assert.equal(await page.locator('#intro-home-v2 [data-home-example]').count(),3);
      assert.equal(await page.locator('#intro-home-v2 .hero-logo').count(),0);
      assert.equal(await page.locator('.home-v2-overview :is(button,a,input,[tabindex="0"])').count(),0,'Introduction is passive');
      assert.ok(await page.locator('.home-v2 .case-card').evaluateAll(ns=>ns.every(n=>{
        const s=getComputedStyle(n),i=getComputedStyle(document.querySelector('#homeInput'));
        return s.font===i.font&&s.color===i.color&&s.paddingTop==='8px'&&s.paddingLeft==='12px';
      })),'Case and input share typography/color/padding');
      assert.ok(await page.locator('.home-v2-agent-description').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).fontSize==='12px')));
      assert.ok(await page.locator('.home-v2-card h3').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).fontSize==='16px')));
      assert.equal(await page.locator('.home-v2-card-heading p').count(),0,'Each card has only its single title');
      assert.ok(await page.locator('.home-v2-card').evaluateAll(cards=>cards.every(card=>{
        const box=card.getBoundingClientRect();
        const group=card.querySelector('.intro-agent-team,.intro-device-body').getBoundingClientRect();
        const title=card.querySelector('h3').getBoundingClientRect();
        return Math.abs(group.left+group.width/2-box.left-box.width/2)<1
          && Math.abs(group.top+group.height/2-box.top-box.height/2)<1
          && title.bottom<group.top;
      })), 'Both content groups center in the entire card and clear the title');
      assert.ok(await page.locator('.home-v2-card').evaluateAll(cards=>cards.every(card=>{
        const header=card.querySelector('header'),group=card.querySelector('.intro-agent-team,.intro-device-body');
        const before=group.getBoundingClientRect();header.style.display='none';
        const after=group.getBoundingClientRect();header.style.display='';
        return before.x===after.x&&before.y===after.y;
      })), 'Header occupancy does not move either content group');

      assert.ok(await page.locator('.home-v2 .intro-agent').evaluateAll(ns=>ns.every(n=>{
        const p=n.querySelector('.agent-pill').getBoundingClientRect(),d=n.querySelector('p').getBoundingClientRect(),r=n.getBoundingClientRect();
        return p.left>=r.left&&p.right<=r.right+1&&d.bottom<=r.bottom+1
          && d.top>=p.bottom && Math.abs(d.left-p.left)<1;
      })),'Names and descriptions fit their nodes');
      assert.ok(await page.locator('.intro-agent-team').evaluate(team=>{
        const central=team.querySelector('.intro-agent--central').getBoundingClientRect();
        const children=[...team.querySelectorAll('.intro-agent:not(.intro-agent--central)')].map(n=>n.getBoundingClientRect());
        return children.every(r=>r.left>central.right)&&children.every((r,i)=>!i||r.top>=children[i-1].bottom);
      }),'Agent columns and descriptions never overlap');
      await verifyDeviceLink(page);
      assert.ok(await page.locator('.home-v2-card').evaluateAll(cards=>cards.every(card=>{
        const c=card.getBoundingClientRect();
        return [...card.querySelectorAll('.agent-pill,.home-v2-agent-description,.intro-layer-labels span,[data-intro-layer]')].every(n=>{
          const b=n.getBoundingClientRect();return b.left>=c.left&&b.right<=c.right&&b.top>=c.top&&b.bottom<=c.bottom;
        });
      })), 'Node text and larger layers stay inside each card');
      assert.ok(await page.locator('.intro-device-link path').evaluate(n=>parseFloat(getComputedStyle(n).opacity)<=.3),'Leader stays subdued');

      // Check against the darkest card tint, also conservative for the plain canvas.
      const contrasts=await page.locator('.home-v2-subtitle,.home-v2-card-heading p,.home-v2-agent-description,.home-v2 .agent-pill-name,.home-v2 .intro-layer-labels span,.home-v2-device-note').evaluateAll(ns=>ns.map(n=>{
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'); canvas.width=canvas.height=1; ctx.fillStyle=getComputedStyle(n).color;ctx.fillRect(0,0,1,1);
        const linear=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
        const rgb=[...ctx.getImageData(0,0,1,1).data].slice(0,3).map(linear);
        const bg=[243,249,246].map(linear),background=.2126*bg[0]+.7152*bg[1]+.0722*bg[2];
        return {text:n.textContent,ratio:(background+.05)/(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]+.05)};
      }));
      assert.ok(contrasts.every(c=>c.ratio>=4.7),JSON.stringify(contrasts));
      if(height===300){
        const overview=page.locator('.home-v2-overview');assert.ok(await overview.evaluate(n=>n.scrollHeight>n.clientHeight));
        const before=layout.input.top;await overview.evaluate(n=>n.scrollTop=n.scrollHeight);
        assert.equal((await page.locator('#homeForm .cmdbox').boundingBox()).y,before,'Reading overflow never moves input');
      }
      if(width===1920&&height===900) await page.screenshot({path:path.resolve(__dirname,'../previews/home-v2-redesign.png')});
      console.log(width+'x'+height+': aligned, bottom-pinned, readable');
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

    const playback=await browser.newPage({viewport:{width:1920,height:900},reducedMotion:'no-preference'});
    playback.on('pageerror',e=>errors.push(e.message));await playback.clock.install();
    await playback.goto(url+'#home-v2');await playback.clock.runFor(100);
    const layer=()=>playback.locator('.home-v2 .intro-topic.is-active').getAttribute('data-intro-topic');
    const text=await playback.locator('.home-v2-agent-description').allTextContents();
    assert.equal(await layer(),'metal');await playback.clock.runFor(900);assert.equal(await layer(),'electron');
    await playback.clock.runFor(900);assert.equal(await layer(),'perovskite');await verifyDeviceLink(playback);
    await playback.clock.runFor(900);assert.equal(await layer(),'hole');await playback.clock.runFor(900);assert.equal(await layer(),'transparent');
    await playback.clock.runFor(900);assert.equal(await layer(),'perovskite');await playback.clock.runFor(10000);assert.equal(await layer(),'perovskite','Intro ends in a stationary state');
    assert.deepEqual(await playback.locator('.home-v2-agent-description').allTextContents(),text);
    assert.ok(await playback.locator('.home-v2 .agent-route-packet').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).opacity==='0')),'No infinite transmission');
    await playback.goto(url+'#home-v2');await playback.clock.runFor(100);await playback.locator('#homeInput').focus();await playback.clock.runFor(10000);assert.equal(await layer(),'perovskite','Editing settles the introduction');
    await playback.goto(url+'#home-v2');await playback.clock.runFor(100);await playback.emulateMedia({reducedMotion:'reduce'});await playback.clock.runFor(5000);assert.equal(await layer(),'perovskite');
    await playback.emulateMedia({reducedMotion:'no-preference'});await playback.goto(url+'#home-v2');await playback.clock.runFor(100);
    await playback.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
    await playback.clock.runFor(10000);assert.equal(await layer(),'perovskite','Background settles motion');
    await playback.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
    await playback.clock.runFor(10000);assert.equal(await layer(),'perovskite');
    await playback.evaluate(()=>window.scrollTo(0,innerHeight));await playback.clock.runFor(100);await playback.waitForFunction(()=>document.querySelector('.view-home #homeForm'));
    await playback.evaluate(()=>window.scrollTo(0,0));await playback.clock.runFor(100);await playback.waitForFunction(()=>document.querySelector('#intro-home-v2 #homeForm'));
    assert.equal(await layer(),'perovskite','Returning does not replay introduction');
    assert.ok(await playback.locator('.home-v2 .intro-agent-team').evaluate(team=>{
      const central=team.querySelector('.agent-route-primary').getBoundingClientRect();
      return [...team.querySelectorAll('.agent-route-wire')].every(w=>{
        const a=w.getPointAtLength(0).matrixTransform(w.getScreenCTM()),z=w.getPointAtLength(w.getTotalLength()).matrixTransform(w.getScreenCTM());
        const b=team.querySelector('.agent-pill[data-agent-identity="'+w.dataset.routeWire+'"]').getBoundingClientRect();
        return Math.abs(a.x-central.right)<1&&Math.abs(a.y-central.top-central.height/2)<1&&Math.abs(z.x-b.left)<1&&Math.abs(z.y-b.top-b.height/2)<1;
      });
    }),'Connectors stay attached');
    assert.deepEqual(errors,[]);
    console.log('PASS: passive V2, contrast, bottom dock, shared draft/cases, sidebar and finite/reduced motion.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
