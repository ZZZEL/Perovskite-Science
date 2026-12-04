(function () {
  'use strict';
  const C = window.PVKExperimentCore, KEY = 'pvk.experiment-platform.v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const makeId = () => crypto.randomUUID();
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
  if (!state || !Array.isArray(state.threads) || !Array.isArray(state.files)) state = { threads: [], files: [], activeId: null, migrated: false };
  const host = document.getElementById('agentView');
  let context={},historyMenu=null,historyTrigger=null;
  const shortTitle=title=>{const chars=Array.from(title);return chars.length>22?chars.slice(0,22).join('')+'…':title;};
  function closeHistoryMenu(restore=false){if(historyMenu){if(historyMenu.matches(':popover-open'))historyMenu.hidePopover();historyMenu.remove();historyMenu=null;}if(historyTrigger){historyTrigger.setAttribute('aria-expanded','false');historyTrigger.closest('.sess-row')?.classList.remove('is-menu-open');if(restore)historyTrigger.focus();}historyTrigger=null;}
  function showHistoryMenu(trigger){closeHistoryMenu();historyTrigger=trigger;trigger.setAttribute('aria-expanded','true');trigger.closest('.sess-row').classList.add('is-menu-open');historyMenu=document.createElement('div');historyMenu.className='pl-menu session-menu';historyMenu.setAttribute('role','menu');historyMenu.setAttribute('aria-label','对话操作');historyMenu.innerHTML=`<button type="button" class="pl-mi" role="menuitem" data-agent-action="rename-thread" data-id="${trigger.dataset.id}">${icon('edit')}重命名</button><button type="button" class="pl-mi session-delete" role="menuitem" data-agent-action="delete-thread" data-id="${trigger.dataset.id}">${icon('trash')}删除</button>`;host.append(historyMenu);window.REEDropdown.place(historyMenu,trigger);historyMenu.querySelector('button').focus();}
  const current = () => state.threads.find(t => t.id === state.activeId);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) { window.ExperimentPlatform?.toast('本机存储空间不足，请导出需要保留的结果。'); } }
  function newThread(taskId = null) {
    const p = C.plan(taskId), thread = { id: makeId(), taskId, title: p?.title || '新对话', messages: [], draft: '', createdAt:Date.now() };
    state.threads.unshift(thread); state.activeId = thread.id; save(); return thread;
  }
  // Experiment history stays isolated from research conversations.
  function selectedTask(t) { return C.plan(t?.taskId); }
  function taskSummary(p){if(!p)return '描述实验目标，或关联任务以查看工艺、进度和结果。';const r=C.latestRun(p.id);return `「${p.title}」· ${C.sampleDefinitions(r?.snapshot||p).length} 个样品。${r?({queued:'排队中',running:'执行中',paused:'已暂停',done:'已完成',partial:'部分完成',cancelled:'已停止'})[r.status]||r.status:'待提交'}`;}
  const pending=new Set();
  async function respond(t,text){const p=selectedTask(t)||(context.creating?context.draft:null);return window.ExperimentRuntime.agent({text,threadId:t.id,plan:p?C.clone(p):null,messages:C.clone(t.messages),sampleId:context.sampleId});}
  const icon=name=>{
    const paths={'arrow-up':'<path d="M12 19V5m-6 6 6-6 6 6"/>',expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',minimize:'<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m13 5v-5h5"/>',link:'<path d="m10 13 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 6a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/>'};
    return paths[name]?`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`:window.REEVisuals.icon(name);
  };
  function syncControls(){
    const button=host.querySelector('[data-agent-panel="expand"]'),expanded=host.classList.contains('is-expanded');
    if(button){button.setAttribute('aria-label',expanded?'收起实验 Agent':'展开实验 Agent');button.title=button.getAttribute('aria-label');button.setAttribute('aria-expanded',String(expanded));button.innerHTML=icon(expanded?'minimize':'expand');}
  }
  function fitInput(){const input=host.querySelector('#agentInput');if(input){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';}}
  function render() {
    closeHistoryMenu();
    let t = current();if (!t) t = newThread();
    const contextLabel=context.creating&&!t.taskId?'正在编辑的实验草稿':t.taskId===context.taskId?[context.sampleName,({config:'任务配置单',run:'执行记录',results:'数据与分析'})[context.tab]].filter(Boolean).join(' · '):'';
    host.innerHTML = `<header class="xp-panel-toolbar"><div class="xp-panel-title"><h2 id="experimentAgentTitle">实验 Agent</h2><details class="xp-agent-info"><summary aria-label="关于实验 Agent" title="关于实验 Agent">${icon('info')}</summary><p>根据目标生成工艺建议，并结合任务进度和结果进行分析。建议经确认后提交。当前预览使用测试响应适配器。</p></details></div><div class="lab-actions"><button type="button" class="icon-btn" data-agent-action="new" aria-label="新建对话" title="新建对话">${icon('plus')}</button><button type="button" class="icon-btn" data-agent-action="history" aria-label="对话记录" title="对话记录" aria-controls="agentThreadHistory" aria-expanded="${host.classList.contains('is-history-open')}">${icon('history')}</button><button type="button" class="icon-btn" data-agent-panel="expand"></button><button type="button" class="icon-btn" data-agent-panel="close" aria-label="关闭实验 Agent" title="关闭">${icon('close')}</button></div></header>
      <div class="xp-agent-layout"><aside class="xp-threads" id="agentThreadHistory" aria-label="实验 Agent 对话"><div class="sb-history-head"><h3 class="sb-label sb-history-title">最近对话</h3></div><nav class="xp-thread-list sess-list" aria-label="对话记录">${state.threads.map(x => `<div class="sess-row ${x.id===t.id?'active':''}"><button class="sess-item xp-thread" type="button" data-agent-action="thread" data-id="${x.id}" aria-current="${x.id === t.id}" title="${esc(x.title)}"><span class="sess-t">${esc(x.title)}</span></button><button class="sess-more" type="button" data-agent-action="thread-menu" data-id="${x.id}" aria-label="${esc(x.title)}的操作" title="对话操作" aria-haspopup="menu" aria-expanded="false">${icon('more-horizontal')}</button></div>`).join('')}</nav></aside><div class="xp-agent-main"><div class="xp-agent-stream" role="log" aria-label="实验对话" aria-live="polite"><div class="xp-agent-reading">${t.messages.length ? t.messages.map((m,i) => `<article class="xp-agent-message" data-role="${m.role}"><h3 ${m.role==='user'?'class="sr-only"':''}>${m.role === 'user' ? '你' : '实验 Agent'}${m.historical ? ' · 历史记录' : ''}</h3><div class="xp-message-content">${String(m.text||'').split(/\n\s*\n/).map(text=>`<p>${esc(text)}</p>`).join('')}</div>${m.proposal ? `<div class="xp-agent-proposal"><button class="btn btn-sm" type="button" data-agent-action="configure" data-index="${i}">采纳工艺建议</button></div>` : ''}${m.taskId && C.plan(m.taskId) ? `<a class="btn btn-ghost btn-sm" href="#experiments/${encodeURIComponent(m.taskId)}/config">查看实验任务</a>` : ''}</article>`).join('') : `<div class="xp-agent-empty"><h3>从实验目标开始</h3><p>讨论工艺、准备配方，或关联任务查看执行与结果。</p><div class="xp-agent-suggestions">${['准备样品配方草稿','复核关联实验的结果','查看关联任务的工艺条件'].map(text => `<button class="xp-agent-suggestion" type="button" data-agent-action="suggest" data-text="${text}">${text}${icon('arrow')}</button>`).join('')}</div></div>`}${pending.has(t.id)?'<p class="lab-muted" role="status">正在生成建议…</p>':''}</div></div>
      <footer class="xp-agent-composer"><form id="agentForm" class="xp-agent-input-box"><label class="sr-only" for="agentInput">实验问题</label><textarea id="agentInput" rows="2" maxlength="3000" placeholder="描述目标，或询问实验的配置、进度与结果" required>${esc(t.draft)}</textarea><div class="xp-agent-composer-footer"><label class="xp-agent-task-picker" for="agentTask">${icon('link')}<span class="sr-only">关联任务</span><select id="agentTask" aria-label="关联任务" title="关联任务"><option value="">关联任务</option>${C.state.plans.map(p => `<option value="${esc(p.id)}" title="${esc(p.title)}" ${p.id === t.taskId ? 'selected' : ''}>${esc(shortTitle(p.title))}</option>`).join('')}</select></label><button class="btn btn-sm xp-agent-send" ${pending.has(t.id)?'disabled':''} type="submit" aria-label="发送" title="发送">${icon('arrow-up')}</button></div></form>${contextLabel?`<p class="xp-composer-context lab-muted">${esc(contextLabel)}</p>`:''}</footer></div></div>`;
    host.setAttribute('role','dialog');host.setAttribute('aria-modal','false');host.setAttribute('aria-labelledby','experimentAgentTitle');
    syncControls();fitInput();
    const stream = host.querySelector('.xp-agent-stream'); stream.scrollTop = t.messages.length ? stream.scrollHeight : 0;
  }
  async function send(text){text=text.trim();if(!text)return;const t=current()||newThread();if(pending.has(t.id))return;if(!t.messages.length&&!t.taskId)t.title=text.slice(0,24);t.messages.push({role:'user',text});t.draft='';pending.add(t.id);save();render();try{const reply=await respond(t,text);if(state.threads.includes(t))t.messages.push({role:'assistant',...reply});}catch(e){if(state.threads.includes(t))t.messages.push({role:'assistant',text:'请求未完成：'+e.message+'。可以重试。'});}finally{pending.delete(t.id);save();if(current()?.id===t.id){render();host.querySelector('#agentInput')?.focus({preventScroll:true});}}}
  host.addEventListener('submit', e => { if (e.target.id !== 'agentForm') return; e.preventDefault(); send(host.querySelector('#agentInput').value); });
  host.addEventListener('input', e => { if (e.target.id === 'agentInput') { current().draft=e.target.value; save();fitInput(); } });
  host.addEventListener('keydown',e=>{if(e.target.id==='agentInput'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();host.querySelector('#agentForm').requestSubmit();}});
  host.addEventListener('change', e => { if (e.target.id === 'agentTask') { current().taskId=e.target.value || null;e.target.title=current().taskId?'关联任务：'+C.plan(current().taskId).title:'关联任务'; save();const hint=host.querySelector('.xp-composer-context');if(hint)hint.hidden=!!e.target.value&&e.target.value!==context.taskId; } });
  host.addEventListener('click', e => {
    const b=e.target.closest('[data-agent-action]'); if(!b) return;
    if(b.dataset.agentAction==='thread-menu'){showHistoryMenu(b);return;}
    if(b.dataset.agentAction==='rename-thread'){const t=state.threads.find(x=>x.id===b.dataset.id);closeHistoryMenu(true);const name=window.prompt('对话名称',t.title);if(name?.trim()){t.title=name.trim().slice(0,100);save();render();}return;}
    if(b.dataset.agentAction==='delete-thread'){const t=state.threads.find(x=>x.id===b.dataset.id);closeHistoryMenu(true);if(window.confirm('删除对话“'+t.title+'”？实验任务和数据不会受到影响。')){state.threads=state.threads.filter(x=>x!==t);if(state.activeId===t.id)state.activeId=state.threads[0]?.id||null;save();render();}return;}
    if(b.dataset.agentAction==='new'){ newThread(); render(); host.querySelector('#agentInput').focus(); }
    if(b.dataset.agentAction==='history'){host.classList.toggle('is-history-open');b.setAttribute('aria-expanded',String(host.classList.contains('is-history-open')));}
    if(b.dataset.agentAction==='thread'){ state.activeId=b.dataset.id;host.classList.remove('is-history-open');save(); render(); }
    if(b.dataset.agentAction==='suggest')send(b.dataset.text);
    if(b.dataset.agentAction==='configure'){const draft=current().messages[Number(b.dataset.index)]?.proposal;if(draft){window.ExperimentPlatform.closeAgent();window.PVKExperiments.createFromAgent(C.clone(draft));}}
  });
  document.addEventListener('pointerdown',e=>{if(historyMenu&&!historyMenu.contains(e.target)&&!historyTrigger?.contains(e.target))closeHistoryMenu();});
  host.addEventListener('keydown',e=>{if(historyMenu&&e.key==='Escape'){e.preventDefault();e.stopPropagation();closeHistoryMenu(true);}else if(historyMenu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=[...historyMenu.querySelectorAll('[role=menuitem]')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();}else if(historyMenu&&e.key==='Tab')closeHistoryMenu();});
  window.addEventListener('resize',()=>closeHistoryMenu());
  window.PVKExperimentAgent = {
    closeHistoryMenu,detachTask(id){state.threads.forEach(t=>{if(t.taskId===id)t.taskId=null;});if(context.taskId===id)context={};save();if(!host.hidden)render();},
    render,syncControls, files:()=>state.files,getContext:()=>context,setContext(next,force=false){const changed=next.taskId!==context.taskId;context={...next};let t=current();if(force||changed||!t){t=state.threads.find(x=>x.taskId===(next.taskId||null))||newThread(next.taskId||null);state.activeId=t.id;}save();render();},
    discuss(p) { let t=state.threads.find(x=>x.taskId===p.id);if(!t)t=newThread(p.id);state.activeId=t.id;if(!t.messages.length)t.messages.push({role:'assistant',text:taskSummary(p),taskId:p.id});save();window.ExperimentPlatform.openAgent(p); },
    record(p,text) { let t=state.threads.find(x=>x.taskId===p.id || x.id===p.source?.agentThreadId);if(!t)t=newThread(p.id);t.taskId=p.id;t.title=p.title;t.messages.push({role:'assistant',text,taskId:p.id});save();if(!host.hidden)render(); },
    publish(p,r,content) { if(!state.files.some(f=>f.runId===r.id)){state.files.unshift({id:makeId(),taskId:p.id,runId:r.id,name:p.title+'-'+r.id+'.csv',source:C.resultType(r),content,createdAt:Date.now()});save();} }
  };
})();
