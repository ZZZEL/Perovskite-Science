const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
(async () => {
 const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true});
 try {
  const page = await browser.newPage({viewport:{width:1920,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#conversation/interface');
  const entry=page.locator('#workbenchAgentToggle');
  if (!(await entry.isVisible())) await page.locator('#workbenchReopen').click();
  await entry.waitFor({state:'visible'});
  assert.equal((await entry.innerText()).trim(),'智能体');
  assert.equal(await entry.locator('.agent-stack-avatar').count(),3);
  assert.equal(await page.locator('.workbench-agent-entry .workbench-tab-close').count(),0);
  const initial=await page.evaluate(()=>{
   const e=document.querySelector('#workbenchAgentToggle'),n=document.querySelector('.workbench-navigation'),d=document.querySelector('.workbench-agent-divider'),h=document.querySelector('.workbench-header');
   const rect=x=>{const r=x.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
   return {entry:rect(e),divider:rect(d),nav:rect(n),header:rect(h),font:getComputedStyle(e).font,tabFont:getComputedStyle(document.querySelector('.workbench-tab:not([hidden])')).font};
  });
  assert.ok(initial.entry[0]<initial.divider[0]&&initial.divider[0]<initial.nav[0]);
  assert.equal(initial.entry[3],28);assert.equal(initial.font,initial.tabFont);
  const tabFonts = await page.locator('.workbench-tab').evaluateAll(nodes => nodes.map(node => {
    const css = getComputedStyle(node); return [css.fontSize, css.lineHeight, css.fontWeight];
  }));
  assert.ok(tabFonts.length >= 2);
  tabFonts.forEach(font => assert.deepEqual(font, ['14px', '20px', '400']));
  await page.locator('#tab-interface').click();
  const selected=await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab');
  await entry.press('Enter');
  assert.equal(await page.locator('#subagentPanel').isVisible(),true);
  await page.locator('#tab-interface').press('Enter');
  assert.equal(await page.locator('#tab-interface').evaluate(e=>document.activeElement===e),true);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await entry.click(); await page.waitForFunction(()=>!document.querySelector('[data-disclosure-transition]'));
  await page.locator('#tab-interface').click(); await page.waitForFunction(()=>!document.querySelector('[data-disclosure-transition]'));
  assert.equal(await page.locator('#tab-interface').evaluate(e=>document.activeElement===e),true);
  assert.equal(await page.locator('.workbench-tab.active').getAttribute('data-workbench-tab'),selected);
  const fixed=await page.evaluate(()=>{
   const n=document.querySelector('.workbench-navigation'),e=document.querySelector('#workbenchAgentToggle');
   const before=e.getBoundingClientRect().x;const extra=document.createElement('span');extra.style.cssText='display:block;flex:none;width:2000px';n.append(extra);n.scrollLeft=500;
   const result={before,after:e.getBoundingClientRect().x,scroll:n.scrollLeft};extra.remove();return result;
  });
  assert.ok(fixed.scroll>0);assert.equal(fixed.before,fixed.after);
  await page.screenshot({path:path.resolve(__dirname,'../previews/workbench-agent-entry.png')});
  const live = await browser.newPage({viewport:{width:1920,height:900},reducedMotion:'no-preference'});
  live.on('pageerror',error=>errors.push(error.message));
  await live.addInitScript(()=>localStorage.setItem('pvk.conversations.v1',JSON.stringify({version:1,demoCatalogVersion:15,sessions:[{
    id:'avatar-test',title:'头像运行状态',messages:[],layers:[],files:[],workbench:{tabs:[],open:true,emptyOpen:true},
    subagents:[{id:'data',state:'running',messages:[]},{id:'composition',state:'done',messages:[]},{id:'interface',state:'queued',messages:[]}]
  }]})));
  await live.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#conversation/avatar-test');
  const liveEntry=live.locator('#workbenchAgentToggle');
  await liveEntry.waitFor({state:'visible'});
  await live.evaluate(()=>PVKResearch.update({interfaces:[{id:'avatar-device',layers:[{material:'FTO',kind:'substrate'},{material:'Au',role:'金属电极'}]}]}));
  await live.waitForFunction(()=>document.querySelector('#workbenchAgentToggle').dataset.avatarMotion==='running');
  const snapshot=()=>liveEntry.evaluate(el=>[...el.querySelectorAll('.agent-stack-avatar')].map(n=>{
   const ring=getComputedStyle(n,'::after'),glyph=getComputedStyle(n.querySelector('svg'));
   return {state:n.dataset.state,animation:ring.animationName,play:ring.animationPlayState,transform:ring.transform,glyph:glyph.transform,width:n.getBoundingClientRect().width,
     borderWidth:ring.borderTopWidth,borderStyle:ring.borderTopStyle,borderColor:ring.borderTopColor};
  }));
  const first=await snapshot();
  assert.deepEqual(first.map(n=>n.state),['running','done','queued']);
  assert.equal(first[0].animation,'spin-rot');assert.equal(first[0].play,'running');
  assert.ok(parseFloat(first[0].borderWidth) > 0 && first[0].borderStyle === 'solid', 'Running rim must actually paint: ' + JSON.stringify(first[0]));
  assert.ok(first.slice(1).every(n=>n.animation==='none'));
  await live.waitForTimeout(100);
  const second=await snapshot();assert.notEqual(first[0].transform,second[0].transform);assert.equal(second[0].glyph,'none');
  await liveEntry.click();await live.waitForFunction(()=>!document.querySelector('[data-disclosure-transition]'));
  assert.equal((await snapshot())[0].play,'running','Active agent tab keeps visible avatars running');
  await live.locator('#tab-interface').click();
  assert.equal((await snapshot())[0].play,'running');
  await live.emulateMedia({reducedMotion:'reduce'});
  assert.equal((await snapshot())[0].animation,'none');
  await live.emulateMedia({reducedMotion:'no-preference'});
  await live.evaluate(()=>{const session=window.avatarFixture ||= JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(s=>s.id==='avatar-test');session.subagents[0].state='done';PVKSubagents.setConversation(session)});
  assert.equal((await snapshot())[0].animation,'none','Completion removes the rotating rim');
  assert.equal((await snapshot())[0].width,first[0].width);
  await live.evaluate(()=>{const session=window.avatarFixture ||= JSON.parse(localStorage.getItem('pvk.conversations.v1')).sessions.find(s=>s.id==='avatar-test');session.subagents[1].state='running';PVKSubagents.setConversation(session)});
  assert.equal((await snapshot())[1].animation,'spin-rot','Next agent owns its own running rim');
  await live.locator('.workbench-header').screenshot({path:path.resolve(__dirname,'../previews/workbench-agent-running.png')});
  await live.close();
  assert.deepEqual(errors,[]);
  console.log('PASS: fixed entry, reused avatars, independent live rotating rims, stationary glyphs, completion, reduced motion, covered pause, focus and result selection.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
