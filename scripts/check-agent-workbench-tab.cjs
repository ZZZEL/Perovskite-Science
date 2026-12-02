const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,ignoreDefaultArgs:['--hide-scrollbars']});
 try {
  const page=await browser.newPage({viewport:{width:1920,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  await page.goto(url+'#conversation/interface');
  if(!await page.locator('#workbenchAgentToggle').isVisible())await page.locator('#workbenchReopen').click();
  const rect=async selector=>page.locator(selector).evaluate(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
  const shell=await rect('#workbenchShell'),header=await rect('.workbench-header');
  const checkSidebar=async()=>{
   await page.waitForFunction(()=>document.querySelector('#workbenchShell').getBoundingClientRect().bottom===innerHeight);
   const g=await page.evaluate(()=>{
    const rect=n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width}};
    const shell=document.querySelector('#workbenchShell'),layout=document.querySelector('.conversation-layout.chat-page'),split=document.querySelector('.wp-split');
    const s=getComputedStyle(shell);
    return {shell:rect(shell),layout:rect(layout),split:rect(split),height:innerHeight,
     radius:s.borderRadius,shadow:s.boxShadow,borders:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth]};
   });
   assert.equal(g.shell.top,0);assert.equal(g.shell.bottom,g.height);
   assert.equal(g.shell.right,g.layout.right);assert.equal(g.shell.right,1920===await page.evaluate(()=>innerWidth)?1920:2560);
   assert.equal(g.radius,'0px');assert.equal(g.shadow,'none');assert.deepEqual(g.borders,['0px','0px','0px','0px']);
   assert.equal(g.split.width,1);assert.equal(g.split.top,g.shell.top);assert.equal(g.split.bottom,g.shell.bottom);
   assert.equal(g.split.right,g.shell.left);
  };
  await checkSidebar();
  const agentTab=await rect('#workbenchAgentToggle'),resultTab=await rect('#tab-interface');
  assert.equal(agentTab[3],resultTab[3], 'Agent and result tabs must have the same button height');
  assert.equal(agentTab[1],resultTab[1], 'Agent and result tabs must align vertically');
  assert.equal(agentTab[3],28);
  const checkTabAlignment=async()=>{
   const aligned=await page.evaluate(()=>{
    const a=document.querySelector('#workbenchAgentToggle');
    const top=a.getBoundingClientRect().top;
    const labelTop=a.querySelector('span').getBoundingClientRect().top;
    return [...document.querySelectorAll('.workbench-tab-item:not([hidden]) > .workbench-tab:not([hidden])')].every(n=>
     Math.abs(n.getBoundingClientRect().top-top)<.1 &&
     Math.abs(n.querySelector('.workbench-tab-label').getBoundingClientRect().top-labelTop)<.1);
   });
   assert.equal(aligned,true,'Button backgrounds and label line boxes share the same top edge');
   const insets=await page.evaluate(()=>{
    const h=document.querySelector('.workbench-header'),a=document.querySelector('#workbenchAgentToggle');
    const r=h.getBoundingClientRect(),t=a.getBoundingClientRect();
    return [r.height,t.top-r.top,r.bottom-parseFloat(getComputedStyle(h).borderBottomWidth)-t.bottom];
   });
   assert.deepEqual(insets,[37,4,4],'Compact tab header has equal 4px insets and no extra bottom strip');
  };
  await checkTabAlignment();
  await page.evaluate(()=>{
   const n=document.createElement('span');n.id='test-tab-overflow';n.style.cssText='display:block;flex:none;width:2000px';
   document.querySelector('.workbench-navigation').append(n);
  });
  await checkTabAlignment();
  const scrollable=await page.locator('.workbench-navigation').evaluate(n=>{
   n.scrollLeft=100;return {scroll:n.scrollLeft,bar:getComputedStyle(n).scrollbarWidth,width:n.clientWidth,content:n.scrollWidth};
  });
  assert.ok(scrollable.scroll>0&&scrollable.bar==='none','Overflow tabs remain scrollable without reserving a scrollbar row: '+JSON.stringify(scrollable));
  await page.locator('#test-tab-overflow').evaluate(n=>n.remove());
  await page.locator('.workbench-navigation').evaluate(n=>{n.scrollLeft=0});
  const avatarSizes=await page.locator('.workbench-agent-avatars .agent-stack-avatar').evaluateAll(nodes=>nodes.map(n=>{
   const r=n.getBoundingClientRect();return [r.width,r.height];
  }));
  assert.deepEqual(avatarSizes,[[20,20],[20,20],[20,20]], 'Header avatars match the shared 20px label line box');
  await page.locator('#workbenchAgentToggle').click();
  assert.equal(await page.locator('#subagentPanel').isVisible(),true);
  assert.equal(await page.locator('#workbenchPane > #subagentPanel').count(),1);
  assert.equal(await page.locator('#subagentClose').count(),0);
  assert.equal(await page.locator('.workbench-header').isVisible(),true);
  assert.equal(await page.locator('.workbench-tab[aria-selected="true"]').count(),1);
  assert.equal(await page.locator('#workbenchAgentToggle').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#workbenchShell').evaluate(n=>n.inert),false);
  assert.deepEqual(await rect('#workbenchShell'),shell);assert.deepEqual(await rect('.workbench-header'),header);
  const agent=await rect('#subagentPanel');assert.ok(agent[1]>=header[1]+header[3]);
  assert.ok(agent[1]+agent[3]<=shell[1]+shell[3]);
  const spacing = await page.evaluate(() => {
   const style = selector => getComputedStyle(document.querySelector(selector));
   const padding = selector => { const s = style(selector); return [s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft]; };
   return {pane:padding('#workbenchPane'),tab:padding('.workbench-agent-entry'),
    transcript:padding('.subagent-conversation'),
    main:padding('#chatStream .chat-bubble-user'),request:padding('.subagent-message.is-request .subagent-message-bubble'),
    reply:padding('.subagent-message.is-ai .subagent-message-bubble'),
    messageGap:style('.subagent-message').gap,streamGap:style('.subagent-stream').gap,
    nextCall:style('.subagent-stream > .is-ai + .is-request').marginTop,
    mainGap:style('#chatStream > .message-row').gap};
  });
  assert.deepEqual(spacing.pane, spacing.tab);
  assert.deepEqual(spacing.pane, ['4px','4px','4px','4px']);
  assert.deepEqual(spacing.transcript, ['0px','12px','0px','12px']);
  assert.equal(parseFloat(spacing.pane[1]) + parseFloat(spacing.transcript[1]), 16);
  assert.equal(parseFloat(spacing.pane[3]) + parseFloat(spacing.transcript[3]), 16);
  assert.deepEqual(spacing.request, spacing.main);
  assert.deepEqual(spacing.reply, spacing.main);
  assert.equal(spacing.messageGap, '4px');assert.equal(spacing.mainGap, '8px');
  assert.equal(spacing.streamGap, '16px');assert.equal(spacing.nextCall, '16px');
  await page.screenshot({path:path.resolve(__dirname,'../previews/agent-workbench-tab.png')});
  await page.setViewportSize({width:1920,height:480});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const selectedScope=await page.locator('.subagent-stream').getAttribute('data-scope');
  const agentScroll=await page.locator('.subagent-conversation').evaluate(n=>{n.scrollTop=90;return n.scrollTop});
  assert.ok(agentScroll>0, 'Use an overflowing transcript to verify scroll restoration');
  await page.locator('#tab-interface').click();
  await page.waitForFunction(()=>!document.querySelector('#subagentPanel').classList.contains('active'));
  assert.equal(await page.locator('#subagentPanel').isVisible(),false);
  assert.equal(await page.locator('#panel-interface').isVisible(),true);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#workbenchPane')).padding==='16px');
  assert.equal(await page.locator('#workbenchPane').evaluate(n=>getComputedStyle(n).padding),'16px',await page.locator('#workbenchPane').evaluate(n=>JSON.stringify([...n.children].map(p=>({id:p.id,cls:p.className,hidden:p.hidden})))));
  assert.equal(await page.locator('#composerAgentPanel').count(),0);
  await page.locator('#workbenchAgentToggle').click();
  assert.equal(await page.locator('.subagent-stream').getAttribute('data-scope'),selectedScope);
  assert.equal(await page.locator('.subagent-conversation').evaluate(n=>n.scrollTop),agentScroll);
  await page.setViewportSize({width:1920,height:900});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.locator('#workbenchAgentToggle').press('ArrowRight');
  assert.equal(await page.locator('#tab-interface').getAttribute('aria-selected'),'true');
  await page.locator('#tab-interface').press('Home');
  assert.equal(await page.locator('#workbenchAgentToggle').getAttribute('aria-selected'),'true');
  await page.locator('#workbenchAgentToggle').press('Delete');assert.equal(await page.locator('#workbenchAgentToggle').isVisible(),true);
  const collapseRect=await rect('#workbenchCollapse');
  await page.locator('#workbenchCollapse').click();
  assert.equal(await page.locator('#workbenchShell').isVisible(),false);
  assert.deepEqual(await rect('#workbenchReopen'),collapseRect,'Reopen control stays in the same screen position');
  await page.locator('#workbenchReopen').click();
  await page.locator('#subagentPanel').waitFor({state:'visible'});
  assert.equal(await page.locator('#subagentPanel').isVisible(),true);
  assert.deepEqual(await rect('#workbenchShell'),shell);
  await page.reload();
  await page.locator('.view-conversation.active').waitFor();
  const restored=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(s=>s.id==='interface');return {tab:s.tab,workbench:s.workbench,agent:s.subagentWorkbench,active:[...document.querySelectorAll('.workbench-tab.active')].map(n=>n.dataset.workbenchTab)}});
  restored.geometry=await page.locator('#subagentPanel').evaluate(n=>{const a=[];while(n){const c=getComputedStyle(n),r=n.getBoundingClientRect();a.push([n.id,n.className,n.hidden,c.display,c.visibility,r.width,r.height]);n=n.parentElement}return a});
  assert.equal(await page.locator('#subagentPanel').isVisible(),true,JSON.stringify(restored));
  for(const [width,height] of [[1920,480],[2560,1200]]) {
   await page.setViewportSize({width,height});
   const fits=await page.evaluate(()=>{const a=document.querySelector('#subagentPanel').getBoundingClientRect(),h=document.querySelector('.workbench-header').getBoundingClientRect(),s=document.querySelector('#workbenchShell').getBoundingClientRect();return a.height>0&&a.y>=h.bottom&&a.bottom<=s.bottom&&document.documentElement.scrollWidth<=innerWidth});
   assert.equal(fits,true);
   await checkSidebar();
  }
  await page.setViewportSize({width:1920,height:900});
  const split=page.locator('.wp-split');
  const beforeResize=await rect('#workbenchShell');
  const handle=await split.boundingBox();
  await page.mouse.move(handle.x+handle.width/2,handle.y+100);
  await page.mouse.down();await page.mouse.move(handle.x-80,handle.y+100,{steps:8});await page.mouse.up();
  assert.ok((await rect('#workbenchShell'))[2]>beforeResize[2]+60,'Dragging the left boundary resizes the sidebar');
  await checkSidebar();
  const afterDrag=(await rect('#workbenchShell'))[2];
  await split.press('ArrowLeft');assert.ok((await rect('#workbenchShell'))[2]>afterDrag);
  await split.press('Enter');assert.equal((await rect('#workbenchShell'))[2],640);
  await page.locator('#tab-interface').click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#workbenchAgentToggle').click();
  await page.waitForFunction(()=>!document.querySelector('[data-disclosure-transition]'));
  assert.equal(await page.locator('.workbench-header').isVisible(),true);
  await page.locator('#tab-interface').click();
  await page.locator('#workbenchAgentToggle').click();
  assert.equal(await page.locator('#workbenchAgentToggle').getAttribute('aria-selected'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS: embedded agent tab, persistent header, one selection, preserved scope/scroll/width, keyboard, collapse/reopen, reload, desktop/short height and no composer diagram.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
