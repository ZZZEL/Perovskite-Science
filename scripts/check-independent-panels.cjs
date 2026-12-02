const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.PVK_CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce',hasTouch:true});
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#conversation/stability',{waitUntil:'domcontentloaded'});
  const toggle=page.locator('#subagentToggle'), result=page.locator('#workbenchShell'), agent=page.locator('#subagentPanel');
  const handle=page.locator('#subagentSplit'), resultHandle=page.locator('.wp-split');
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const width=item=>item.evaluate(el=>el.getBoundingClientRect().width);
  const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1,label+': expected '+b+', received '+a);
  const expectWidth=async(item,expected)=>{await settle();near(await width(item),expected,'Pane width');};
  const saved=key=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const openFull=async()=>{await toggle.click();await page.locator('#subagentViewToggle').click();await settle();};
  const drag=async(split,pane,target,end=true)=>{
   const box=await split.boundingBox(),current=await width(pane);
   await page.mouse.move(box.x+box.width/2,box.y+100);await page.mouse.down();
   await page.mouse.move(box.x+box.width/2+current-target,box.y+100,{steps:6});
   if(end)await page.mouse.up();await settle();
  };
  const geometry=async()=>{await settle();return page.evaluate(()=>{
   const box=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {x:r.x,right:r.right,top:r.top,width:r.width,height:r.height};};
   const layout=document.querySelector('.conversation-layout');
   return {main:box('.conversation-center'),agent:box('#subagentPanel'),result:box('#workbenchShell'),total:Math.max(layout.clientWidth,layout.scrollWidth)};
  });};
  const checkLimits=async(both=true)=>{
   const g=await geometry(),usable=g.total-(both?2:1);
   assert.ok(g.main.width>=usable/5-1 && g.main.width<=usable*4/5+1,'Main/right limits are 1:4 through 4:1: '+JSON.stringify(g));
   if(both){
    const share=g.agent.width/(g.agent.width+g.result.width);
    assert.ok(share>=3/8-0.001 && share<=5/8+0.001,'Agent/result limits are 1.5:2.5 through 2.5:1.5');
    assert.ok(g.main.right<=g.agent.x+1 && g.agent.right<=g.result.x+1,'Columns remain ordered and separate');
    near(g.main.top,g.agent.top,'Aligned tops');near(g.agent.top,g.result.top,'Aligned result top');
    near(g.main.height,g.agent.height,'Full-height agents');near(g.agent.height,g.result.height,'Full-height results');
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'No document overflow');return g;
  };
  await expectWidth(result,520);const original=await result.boundingBox();
  await openFull();await expectWidth(agent,320);
  assert.deepEqual(await result.boundingBox(),original,'Expansion preserves result bounds when it fits');await checkLimits();
  const before=await geometry();await drag(resultHandle,result,500);const after=await checkLimits();
  near(after.agent.width,before.agent.width,'Result drag preserves agent width');
  near(after.agent.x-before.agent.x,20,'Agent pane moves with result boundary');await expectWidth(result,500);
  await drag(handle,agent,400);await expectWidth(agent,400);await expectWidth(result,500);
  assert.equal(await saved('pvk.subagents.width.v1'),400);assert.equal(await saved('pvk.workbench.width.v1'),500);
  await page.evaluate(()=>{for(let i=0;i<10;i++)window.PVKWorkbenchShell.refresh();});
  await expectWidth(agent,400);await expectWidth(result,500);
  for(const [split,pane,target,cancel] of [[handle,agent,450,'Escape'],[resultHandle,result,550,'Escape'],[resultHandle,result,550,'pointercancel'],[handle,agent,450,'pointercancel']]){
   await drag(split,pane,target,false);
   if(cancel==='Escape')await page.keyboard.press('Escape');
   else await page.evaluate(()=>document.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true})));
   await page.mouse.up();await expectWidth(agent,400);await expectWidth(result,500);
   assert.equal(await saved('pvk.subagents.width.v1'),400);assert.equal(await saved('pvk.workbench.width.v1'),500);
  }
  for(const key of ['End','Home']){
   await resultHandle.press(key);await expectWidth(result,Number(await resultHandle.getAttribute(key==='Home'?'aria-valuemin':'aria-valuemax')));
   await expectWidth(agent,400);await checkLimits();
  }
  await drag(resultHandle,result,500);await handle.press('End');await expectWidth(result,500);
  const extreme=await checkLimits();near(extreme.main.width,(extreme.total-2)/5,'Main reaches 20%');
  const rightMaximum=extreme.agent.width+extreme.result.width;
  const checkPinned=async()=>{
   const g=await checkLimits();
   near(g.agent.width+g.result.width,rightMaximum,'Internal resize preserves combined maximum');
   near(g.agent.x,extreme.agent.x,'Right area left edge stays fixed');
   near(g.main.width,extreme.main.width,'Main conversation width stays fixed');
   return g;
  };
  for(const target of [560,480]){
   await drag(resultHandle,result,target);await expectWidth(result,target);const g=await checkPinned();
   near(g.agent.width,rightMaximum-target,'Agent absorbs internal width delta');
   near(await saved('pvk.subagents.width.v1'),g.agent.width,'Coupled agent preference saved');
   near(await saved('pvk.workbench.width.v1'),target,'Coupled result preference saved');
  }
  for(const cancel of ['Escape','pointercancel']){
   const previous=await geometry(),agentSaved=await saved('pvk.subagents.width.v1'),resultSaved=await saved('pvk.workbench.width.v1');
   await drag(resultHandle,result,550,false);await checkPinned();
   if(cancel==='Escape')await page.keyboard.press('Escape');
   else await page.evaluate(()=>document.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true})));
   await page.mouse.up();await expectWidth(agent,previous.agent.width);await expectWidth(result,previous.result.width);await checkPinned();
   assert.equal(await saved('pvk.subagents.width.v1'),agentSaved);assert.equal(await saved('pvk.workbench.width.v1'),resultSaved);
  }
  for(const key of ['End','Home','ArrowLeft','ArrowRight','Enter']){
   const previous=await width(result);await resultHandle.press(key);await checkPinned();
   const expected=key==='End'?rightMaximum*5/8:key==='Home'?rightMaximum*3/8:key==='Enter'?520:previous+(key==='ArrowLeft'?16:-16);
   await expectWidth(result,expected);
  }
  const innerTouch=await resultHandle.boundingBox(),innerCdp=await page.context().newCDPSession(page);
  const ix=innerTouch.x+innerTouch.width/2,iy=innerTouch.y+120;
  await innerCdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ix,y:iy}]});
  await innerCdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:ix-32,y:iy}]});
  await innerCdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expectWidth(result,552);await checkPinned();
  await page.evaluate(()=>{for(let i=0;i<10;i++)window.PVKWorkbenchShell.refresh();});await checkPinned();
  await page.reload({waitUntil:'domcontentloaded'});await expectWidth(result,552);await expectWidth(agent,rightMaximum-552);await checkPinned();
  await drag(resultHandle,result,500);await handle.press('End');
  for(let step=0;step<5;step++)await handle.press('ArrowRight');
  // Cross the overall maximum in one gesture, then reverse without moving its left edge.
  const below=await geometry(),savedAgent=await saved('pvk.subagents.width.v1'),savedResult=await saved('pvk.workbench.width.v1');
  await drag(resultHandle,result,rightMaximum*0.6,false);await checkPinned();
  const pointer=await resultHandle.boundingBox();
  await page.mouse.move(pointer.x+pointer.width/2+40,pointer.y+100,{steps:3});await checkPinned();
  await page.keyboard.press('Escape');await page.mouse.up();
  await expectWidth(agent,below.agent.width);await expectWidth(result,below.result.width);
  assert.equal(await saved('pvk.subagents.width.v1'),savedAgent);assert.equal(await saved('pvk.workbench.width.v1'),savedResult);
  await handle.press('Home');await expectWidth(agent,300);await expectWidth(result,500);await checkLimits();
  await page.setViewportSize({width:2560,height:900});await settle();
  await handle.press('End');await expectWidth(agent,500*5/3);await expectWidth(result,500);await checkLimits();
  await drag(handle,agent,400);await handle.press('Enter');await expectWidth(agent,320);await expectWidth(result,500);
  await resultHandle.press('Enter');await expectWidth(result,520);await expectWidth(agent,320);
  // A temporary ratio clamp differs from the saved automatic preference.
  // Cancellation restores the actual width; reset explicitly reapplies auto.
  await toggle.click();await drag(resultHandle,result,800);await openFull();
  await expectWidth(agent,480);await expectWidth(result,800);
  await drag(resultHandle,result,500);await expectWidth(agent,480);
  await drag(handle,agent,520,false);await page.keyboard.press('Escape');await page.mouse.up();
  await expectWidth(agent,480);await expectWidth(result,500);
  await handle.press('Enter');await expectWidth(agent,320);await expectWidth(result,500);
  await resultHandle.press('Enter');await expectWidth(result,520);await expectWidth(agent,320);
  const touch=await handle.boundingBox(),cdp=await page.context().newCDPSession(page);
  const tx=touch.x+touch.width/2,ty=touch.y+120;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx-32,y:ty}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expectWidth(agent,352);await expectWidth(result,520);
  await page.reload({waitUntil:'domcontentloaded'});await expectWidth(agent,352);await expectWidth(result,520);await checkLimits();
  await page.screenshot({path:path.resolve(__dirname,'../previews/independent-panels-2560.png'),animations:'disabled'});
  await page.locator('#workbenchCollapse').click();assert.equal(await result.isVisible(),false);
  await handle.press('Home');let g=await checkLimits(false);near(g.agent.width,(g.total-1)/5,'Agent-only minimum');
  await handle.press('End');g=await checkLimits(false);near(g.agent.width,(g.total-1)*4/5,'Agent-only maximum');
  await handle.press('Enter');await toggle.click();assert.equal(await result.isVisible(),false);
  await page.locator('#workbenchOpen').click();
  for(const key of ['Home','End']){
   await resultHandle.press(key);g=await checkLimits(false);near(g.result.width,(g.total-1)*(key==='Home'?0.2:0.8),'Result-only endpoint');
  }
  await resultHandle.press('Enter');await expectWidth(result,520);await openFull();await expectWidth(agent,320);await expectWidth(result,520);
  for(const viewportWidth of [1600,1200,1101,1024,907,533,375,320]){
   await page.setViewportSize({width:viewportWidth,height:720});await checkLimits();
  }
  await page.setViewportSize({width:1600,height:900});await expectWidth(agent,320);await expectWidth(result,520);
  await page.screenshot({path:path.resolve(__dirname,'../previews/independent-panels-1600.png'),animations:'disabled'});
  await page.locator('#subagentViewToggle').click();assert.equal(await agent.getAttribute('data-mode'),'overview');await expectWidth(result,520);
  await page.locator('#subagentViewToggle').click();await expectWidth(result,520);await expectWidth(agent,320);
  assert.deepEqual(errors,[]);
  console.log('PASS: 1:4 outer limits, 1.5:2.5 inner limits, independent pushing and pinned internal redistribution at maximum, pointer/touch/keyboard/reset/cancellation, saved widths, visibility and responsive columns down to 320px.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
