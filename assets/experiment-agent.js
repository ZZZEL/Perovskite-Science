(function () {
  'use strict';
  const C=window.PVKExperimentCore, F=window.ExperimentAgentFlow, KEY='pvk.experiment-platform.v1';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Update known demo wording at render time; keep saved conversations and user text intact.
  const displayText=(value,role)=>role==='user'?String(value||''):String(value||'')
    .replaceAll('振荡参数（归属待确认）','振荡参数').replaceAll('振荡（归属待确认）','振荡参数')
    .replaceAll('旋涂 A/B/C 程序语义和振荡参数归属待设备方确认，','')
    .replaceAll('未指定的设备参数使用演示默认值','未指定的工艺参数使用演示默认值')
    .replaceAll('设备接口中的参数完全相同。','所记录的工艺参数完全相同。')
    .replaceAll('示例结果由预览适配器生成。','当前为设备演示数据，并非仪器实测。')
    .replaceAll('这些结果由预览适配器生成，参数与数值的对应关系只用于演示分析流程，不能作为材料机理或因果证据。','这些是演示数据，仅供体验分析流程，不能作为材料机理或因果证据。');
  let state;try{state=JSON.parse(localStorage.getItem(KEY));}catch{}
  if(!state||!Array.isArray(state.threads)||!Array.isArray(state.files))state={threads:[],files:[],activeId:null};
  const host=document.getElementById('agentView'),historyPanel=document.getElementById('agentThreadHistory'),pending=new Set();
  let context={},historyMenu=null,historyTrigger=null,historyOpen=false;
  const icon=name=>window.REEVisuals.icon(name==='arrow-up'?'arrow':name==='link'?'file':name),current=()=>state.threads.find(t=>t.id===state.activeId);
  const shortTitle=title=>Array.from(title).length>22?Array.from(title).slice(0,22).join('')+'…':title;
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{window.ExperimentPlatform?.toast('本机存储空间不足，请导出需要保留的结果。');}}
  function newThread(taskId=null,activate=true){const t={id:crypto.randomUUID(),taskId,title:C.plan(taskId)?.title||'新建对话',messages:[],draft:'',createdAt:Date.now(),targets:[],linkedTaskIds:[]};state.threads.unshift(t);if(activate)state.activeId=t.id;save();return t;}
  function closeHistoryMenu(restore=false){if(historyMenu){if(historyMenu.matches(':popover-open'))historyMenu.hidePopover();historyMenu.remove();historyMenu=null;}if(historyTrigger){historyTrigger.setAttribute('aria-expanded','false');historyTrigger.closest('.sess-row')?.classList.remove('is-menu-open');if(restore)historyTrigger.focus();}historyTrigger=null;}
  function showHistoryMenu(trigger){closeHistoryMenu();historyTrigger=trigger;trigger.setAttribute('aria-expanded','true');trigger.closest('.sess-row').classList.add('is-menu-open');historyMenu=document.createElement('div');historyMenu.className='pl-menu session-menu';historyMenu.setAttribute('role','menu');historyMenu.setAttribute('aria-label','对话操作');historyMenu.innerHTML=`<button type="button" class="pl-mi" role="menuitem" data-agent-action="rename-thread" data-id="${trigger.dataset.id}">${icon('edit')}重命名</button><button type="button" class="pl-mi session-delete" role="menuitem" data-agent-action="delete-thread" data-id="${trigger.dataset.id}">${icon('trash')}删除</button>`;document.body.append(historyMenu);window.REEDropdown.place(historyMenu,trigger);historyMenu.querySelector('button').focus();}
  const latestProposal=t=>[...t.messages].reverse().find(m=>m.proposal&&(m.scopeTaskId??null)===(t.taskId??null))?.proposal||null;
  function taskPlan(t){const p=C.plan(t.taskId),r=C.run(t.runId)||p&&C.latestRun(p.id);return p?{...C.clone(r?.snapshot||p),id:p.id}:null;}
  function draftFor(t){const page=window.PVKExperiments?.context?.();return t.usePageDraft?(t.caseBaseline?t.pageDraft:page?.creating?page.draft:t.pageDraft):null;}
  function targetsFor(t){if(t.targets?.length)return t.targets;const r=C.run(t.runId)||t.taskId&&C.latestRun(t.taskId);return r?.samples.map(s=>({runId:r.id,sampleId:s.id}))||[];}
  function requestFor(t,text){const proposal=t.selectedProposal||latestProposal(t),pageDraft=draftFor(t),signature=pageDraft?JSON.stringify(pageDraft):null;const draft=pageDraft&&(!proposal||signature!==t.lastDraftSignature)?pageDraft:null;t.lastDraftSignature=signature;const selection=F.selectAnalysisTargets(text,targetsFor(t),t.runId||C.latestRun(t.taskId)?.id);if(!selection.error&&F.classify(text)==='analyze')t.targets=selection.targets;return {schema:'pvk.experiment.agent-request.v1',text,intent:t.nextIntent||undefined,threadId:t.id,
    plan:taskPlan(t),draft,proposal:t.preferRecord?null:C.clone(proposal),messages:C.clone(t.messages),
    selectionError:selection.error,records:selection.error?[]:F.capture(targetsFor(t)),pendingAdjustment:t.pendingAdjustment,sampleId:targetsFor(t)[0]?.sampleId,runId:t.runId||null};}
  function fitInput(){const i=host.querySelector('#agentInput');if(i){i.style.height='auto';i.style.height=Math.min(i.scrollHeight,120)+'px';}}
  function configurationSheet(m){
    if(m.launchDraft)return '';
    const d=m.proposal||m.configuration;if(!d)return '';
    const changes=m.changes?.length?`<p class="xp-agent-change-summary">${m.changes.map(c=>`${esc(c.sample)}的${esc(c.label)}：${esc(c.before)} → ${esc(c.after)} ${esc(c.unit)}`).join('；')}。</p>`:'';
    return `<div class="xp-agent-configuration">${changes}${window.ExperimentDeviceUI.review(d)}</div>`;
  }
  function go(t=current()){if(t)window.ExperimentPlatform.navigate('#agent/'+encodeURIComponent(t.id));}
  function syncHistoryVisibility(){
    const visible=historyOpen&&!host.hidden,panel=historyPanel,toggle=host.querySelector('[data-agent-action="toggle-history"]');
    panel.hidden=!visible;document.getElementById('appShell').dataset.historyOpen=String(visible);
    if(toggle){toggle.innerHTML=icon(visible?'chevron-left':'history');toggle.setAttribute('aria-expanded',String(visible));toggle.setAttribute('aria-label',visible?'收起历史对话':'显示历史对话');toggle.title=visible?'收起历史对话':'显示历史对话';}
  }
  function renderHistory(){syncHistoryVisibility();const t=current(),previousList=historyPanel.querySelector('.xp-thread-list'),scrollTop=previousList?.scrollTop||0,previousId=previousList?.querySelector('[aria-current="true"]')?.dataset.id;historyPanel.innerHTML=`<div class="sb-history-head"><h3 class="sb-label sb-history-title">历史对话</h3></div><nav class="xp-thread-list sess-list" aria-label="历史对话">${state.threads.map(x=>`<div class="sess-row ${x.id===t?.id&&!host.hidden?'active':''}"><button class="sess-item xp-thread" type="button" data-agent-action="thread" data-id="${x.id}" aria-current="${x.id===t?.id&&!host.hidden}" title="${esc(x.title)}"><span class="sess-t">${esc(x.title)}</span></button><button class="sess-more" type="button" data-agent-action="thread-menu" data-id="${x.id}" aria-label="${esc(x.title)}的操作" title="对话操作" aria-haspopup="menu" aria-expanded="false">${icon('more-horizontal')}</button></div>`).join('')}</nav>`;const restore=()=>{if(historyPanel.hidden||!historyPanel.isConnected)return;const list=historyPanel.querySelector('.xp-thread-list');list.scrollTop=scrollTop;if(t?.id!==previousId)list.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});};restore();return restore;}
  function render(){closeHistoryMenu();const t=current()||newThread(),restoreHistory=renderHistory();
    host.innerHTML=`<header class="xp-panel-toolbar"><div class="xp-panel-title"><button class="icon-btn xp-history-toggle" type="button" data-agent-action="toggle-history" aria-controls="agentThreadHistory" aria-expanded="${historyOpen}" aria-label="${historyOpen?'收起历史对话':'显示历史对话'}" title="${historyOpen?'收起历史对话':'显示历史对话'}">${icon(historyOpen?'chevron-left':'history')}</button><h1 id="experimentAgentTitle">实验智能体</h1></div></header>
    <div class="xp-agent-layout">
    <div class="xp-agent-main"><div class="xp-agent-stream" role="log" aria-label="实验对话" aria-live="polite"><div class="xp-agent-reading">
    ${!t.messages.length?'<div class="xp-agent-empty"><h2>从配方生成可执行工艺，用实验结果指导优化。</h2></div>':''}
    ${t.messages.map(m=>{return `<article class="xp-agent-message message-row" data-role="${m.role}"><h3 class="sr-only">${m.role==='user'?'你':'实验 Agent'}${m.historical?' · 历史记录':''}${m.intent?` · ${esc(m.accepted?'采纳工艺':F.titles[m.intent]||m.intent)}`:''}</h3><div class="xp-message-content ${m.role==='user'?'chat-bubble-user':'conversation-prose'}">${displayText(m.text,m.role).split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('')}${(m.sections||[]).map(s=>`<section class="xp-agent-analysis-section"><h4>${esc(s.title)}</h4><p>${esc(displayText(s.text,m.role))}</p></section>`).join('')}</div>${configurationSheet(m)}</article>`;}).join('')}
    ${pending.has(t.id)?'<p class="lab-muted" role="status">正在处理…</p>':''}</div></div>
    <footer class="xp-agent-composer composer"><div class="xp-agent-composer-inner">${caseControls(t)}<form id="agentForm" class="xp-agent-input-box cmdbox"><label class="sr-only" for="agentInput">实验问题</label><textarea id="agentInput" class="cmd-input" rows="2" maxlength="3000" placeholder="输入配方、调整要求、发起实验或分析问题" required>${esc(t.draft)}</textarea><div class="xp-agent-composer-footer cmd-tools"><label class="xp-agent-task-picker" for="agentTask">${icon('link')}<span class="sr-only">关联任务</span><select id="agentTask" aria-label="关联任务" title="关联任务"><option value="">关联任务</option>${C.state.plans.map(p=>`<option value="${p.id}" ${p.id===t.taskId?'selected':''}>${esc(shortTitle(p.title))}</option>`).join('')}</select></label><button class="btn xp-agent-send cmd-send" ${pending.has(t.id)||!t.draft.trim()?'disabled':''} type="submit" aria-label="发送" title="发送">${icon('arrow-up')}</button></div></form></div></footer></div></div>`;
    host.querySelector('.xp-agent-layout').prepend(historyPanel);syncHistoryVisibility();restoreHistory();host.setAttribute('aria-labelledby','experimentAgentTitle');fitInput();const stream=host.querySelector('.xp-agent-stream');stream.scrollTop=t.messages.length?stream.scrollHeight:0;
  }
  async function send(text){text=text.trim();if(!text)return;const t=current()||newThread();if(pending.has(t.id))return;
    const caseStep=t.demoCase?.steps[t.demoCase.cursor],caseMatch=caseStep?.text===text;
    if(t.demoCase&&!caseMatch)delete t.demoCase;
    const scopeTaskId=t.taskId??null,req=requestFor(t,text);t.analysisActive=(req.intent||F.classify(text))==='analyze';delete t.nextIntent;if(!t.messages.length&&!t.taskId&&!t.demoCase)t.title=text.slice(0,24);
    const summary=req.records.map(x=>x.taskTitle+' / '+x.sampleName).join('；');
    t.messages.forEach(m=>{if(m.launchDraft&&!m.launchState)m.launchState='superseded';});
    t.messages.push({role:'user',text,contextSummary:F.classify(text)==='analyze'?summary:undefined});req.messages=C.clone(t.messages);t.draft='';pending.add(t.id);save();render();
    let launchReply=null;
    try{const reply=req.selectionError?{intent:'analyze',text:req.selectionError}:await window.ExperimentRuntime.agent(req);if(reply.proposal){delete t.selectedProposal;delete t.preferRecord;t.usePageDraft=false;}if(reply.intent==='analyze')t.preferRecord=true;if(reply.launchDraft)launchReply=reply;if(reply.pendingAdjustment)t.pendingAdjustment=reply.pendingAdjustment;else delete t.pendingAdjustment;if(reply.accepted){t.selectedProposal=C.clone(req.draft||req.proposal||req.plan);delete t.preferRecord;}if(state.threads.includes(t))t.messages.push({role:'assistant',...reply,scopeTaskId,contextSummary:reply.intent==='analyze'?summary:undefined});
      if(caseMatch&&t.demoCase&&reply[caseStep.expect]){
        t.demoCase.cursor++;const next=t.demoCase.steps[t.demoCase.cursor];
        if(next&&!t.draft.trim()){t.draft=next.text;t.nextIntent=next.intent;}
      }else if(caseMatch&&!t.draft.trim()){t.draft=text;t.nextIntent=caseStep.intent;}
    }
    catch(e){if(state.threads.includes(t)){t.messages.push({role:'assistant',text:'请求未完成：'+e.message+'。可以重试。'});if(caseMatch&&!t.draft.trim()){t.draft=text;t.nextIntent=caseStep.intent;}}}
    finally{pending.delete(t.id);save();if(current()?.id===t.id){render();if(launchReply&&!host.hidden)window.PVKExperiments.createFromAgent(launchReply.launchDraft,{review:true,preferredMode:launchReply.launchMode});else host.querySelector('#agentInput')?.focus({preventScroll:true});}}
  }
  function fill(t,text,intent){t.draft=text;t.nextIntent=intent;t.analysisActive=intent==='analyze';save();render();host.querySelector('#agentInput')?.focus();}
  function caseControls(t){
    const demo=t.demoCase,active=demo&&demo.cursor<demo.steps.length;
    return `<nav class="xp-agent-cases" aria-label="实验快捷提问">${window.ExperimentAgentCases.list.map(c=>`<button class="case-card xp-agent-case" type="button" data-agent-action="example" data-intent="${c.id}" aria-pressed="${active&&demo.id===c.id?'true':'false'}" ${pending.has(t.id)?'disabled':''}>${esc(c.label)}${icon('arrow-up-right')}</button>`).join('')}</nav>`;
  }
  function example(kind){
    const currentThread=current();if(pending.has(currentThread?.id))return;
    const base=currentThread&&(currentThread.selectedProposal||latestProposal(currentThread)||draftFor(currentThread)||taskPlan(currentThread));
    const spec=window.ExperimentAgentCases.prepare(kind,base,currentThread?.taskId);
    if(spec?.error){window.ExperimentPlatform.toast(spec.error);return;}if(!spec)return;
    const t=currentThread&&!currentThread.messages.length?currentThread:newThread();
    t.taskId=spec.taskId||null;t.runId=spec.runId||null;t.targets=C.clone(spec.targets||[]);
    if(kind==='analyze'&&!t.taskId){
      t.demoCase={...spec,cursor:0};t.title=spec.title;t.draft='';t.usePageDraft=false;t.pageDraft=null;delete t.selectedProposal;delete t.preferRecord;delete t.pendingAdjustment;delete t.caseBaseline;delete t.nextIntent;save();go(t);
      host.querySelector('#agentTask')?.focus({preventScroll:true});return;
    }
    t.demoCase={...spec,cursor:0};delete t.demoCase.baseline;t.title=spec.title;
    t.usePageDraft=!!spec.baseline;t.pageDraft=spec.baseline?C.clone(spec.baseline):null;t.caseBaseline=!!spec.baseline;
    delete t.selectedProposal;delete t.preferRecord;delete t.pendingAdjustment;
    fill(t,spec.steps[0].text,spec.steps[0].intent);go(t);
  }
  host.addEventListener('submit',e=>{if(e.target.id==='agentForm'){e.preventDefault();send(host.querySelector('#agentInput').value);}});
  host.addEventListener('input',e=>{if(e.target.id==='agentInput'){const t=current();t.draft=e.target.value;delete t.nextIntent;if(t.demoCase){const step=t.demoCase.steps[t.demoCase.cursor];if(e.target.value.trim()!==step?.text){delete t.demoCase;host.querySelectorAll('.xp-agent-case').forEach(b=>b.setAttribute('aria-pressed','false'));}}save();fitInput();const sendButton=host.querySelector('.xp-agent-send');sendButton.disabled=pending.has(t.id)||!t.draft.trim();}});
  host.addEventListener('change',e=>{const t=current();if(e.target.id==='agentTask'){const analysisCase=t.demoCase?.id==='analyze';t.messages.forEach(m=>{if(m.launchDraft&&!m.launchState)m.launchState='superseded';});t.taskId=e.target.value||null;t.runId=null;t.targets=[];t.analysisActive=false;t.usePageDraft=false;delete t.demoCase;delete t.caseBaseline;delete t.selectedProposal;delete t.preferRecord;delete t.pendingAdjustment;delete t.nextIntent;if(analysisCase&&t.taskId){const spec=window.ExperimentAgentCases.prepare('analyze',null,t.taskId);t.demoCase={...spec,cursor:0};t.draft=spec.steps[0].text;t.nextIntent='analyze';}save();render();}});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-agent-action]');if(!b)return;const action=b.dataset.agentAction,t=current();
    if(action==='toggle-history'){historyOpen=!historyOpen;closeHistoryMenu();syncHistoryVisibility();return;}
    if(action==='example'){example(b.dataset.intent);return;}
    if(action==='thread-menu'){showHistoryMenu(b);return;}
    if(action==='rename-thread'){const x=state.threads.find(x=>x.id===b.dataset.id);closeHistoryMenu(true);const name=window.prompt('对话名称',x.title);if(name?.trim()){x.title=name.trim().slice(0,100);save();render();}return;}
    if(action==='delete-thread'){const x=state.threads.find(x=>x.id===b.dataset.id);closeHistoryMenu(true);if(window.confirm('删除对话“'+x.title+'”？实验任务和数据不会受到影响。')){state.threads=state.threads.filter(y=>y!==x);if(state.activeId===x.id)state.activeId=state.threads[0]?.id||newThread().id;save();go();}return;}
    if(action==='new'){e.preventDefault();const fresh=newThread();go(fresh);host.querySelector('#agentInput')?.focus();}
    if(action==='thread'){e.preventDefault();state.activeId=b.dataset.id;save();go();}
    if(action==='suggest')send(b.dataset.text);
  });
  document.addEventListener('pointerdown',e=>{if(historyMenu&&!historyMenu.contains(e.target)&&!historyTrigger?.contains(e.target))closeHistoryMenu();});
  document.addEventListener('keydown',e=>{if(e.target.id==='agentInput'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();host.querySelector('#agentForm').requestSubmit();}if(historyMenu&&e.key==='Escape'){e.preventDefault();e.stopPropagation();closeHistoryMenu(true);}else if(historyMenu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=[...historyMenu.querySelectorAll('[role=menuitem]')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();}else if(historyMenu&&e.key==='Tab')closeHistoryMenu();});
  window.addEventListener('resize',()=>closeHistoryMenu());
  window.PVKExperimentAgent={render,renderHistory,closeHistoryMenu,
    route(id){if(id==='new')newThread();else if(id){const found=state.threads.find(t=>t.id===id);if(found)state.activeId=found.id;}const t=current()||newThread();save();if(location.hash!=='#agent/'+t.id)history.replaceState(null,'','#agent/'+t.id);render();},
    currentId:()=>current()?.id,
    go,
    files:()=>state.files,getContext:()=>context,
    detachTask(id){state.threads.forEach(t=>{if(t.taskId===id){t.taskId=null;t.runId=null;t.targets=[];}});if(context.taskId===id)context={};save();if(!host.hidden)render();else renderHistory();},
    setContext(next,force=false){context={...next};let t=current();if(force||!t){t=state.threads.find(x=>(x.taskId||null)===(next.taskId||null)||(next.taskId&&(x.linkedTaskIds||[]).includes(next.taskId)))||newThread(next.taskId||null);if(next.taskId&&t.taskId!==next.taskId){delete t.selectedProposal;delete t.preferRecord;t.targets=[];t.runId=null;}if(next.taskId)t.taskId=next.taskId;state.activeId=t.id;t.usePageDraft=!!next.creating;if(next.creating)t.pageDraft=C.clone(next.draft);if(next.runId)t.runId=next.runId;if(next.taskId&&next.sampleId)t.targets=[{runId:next.runId||C.latestRun(next.taskId)?.id,sampleId:next.sampleId}];}save();render();},
    openAnalysis(targets){const refs=targets.filter(x=>C.run(x.runId)?.samples.some(s=>s.id===x.sampleId));if(!refs.length)return;const t=newThread(C.run(refs[0].runId).planId);t.runId=refs[0].runId;t.targets=C.clone(refs);t.title=refs.length>1?'样品对比分析':'样品结果解读';fill(t,refs.length>1?'对比所选样品的参数与结果，解读可能原因并给出建议。':'解读所选样品的实验结果、可能原因并给出建议。','analyze');go(t);},
    discuss(p){window.ExperimentPlatform.openAgent(p);},
    record(p,text){if(!p)return;let t=state.threads.find(x=>x.id===p.source?.agentThreadId)||state.threads.find(x=>x.taskId===p.id);if(!t)t=newThread(p.id,false);t.linkedTaskIds=[...new Set([...(t.linkedTaskIds||[]),p.id])];t.messages.push({role:'assistant',text,taskId:p.id});save();if(!host.hidden)render();else renderHistory();},
    publish(p,r,content){if(!state.files.some(f=>f.runId===r.id)){state.files.unshift({id:crypto.randomUUID(),taskId:p.id,runId:r.id,name:p.title+'-'+r.id+'.csv',source:C.resultType(r),content,createdAt:Date.now()});save();}}
  };
})();
