(function () {
  'use strict';
  const C=window.PVKExperimentCore, R=window.ExperimentRecords, W=window.ExperimentWorkflows, D=window.ExperimentDeviceUI, root=document.querySelector('[data-view-panel="experiments"]');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={queued:'排队中',running:'执行中',paused:'已暂停',done:'已完成',partial:'部分完成',failed:'异常',cancelled:'已取消',waiting:'等待中',draft:'未执行',pending:'待执行'};
  const badge=s=>`<span class="lab-badge" data-state="${s}">${labels[s]||esc(s)}</span>`;
  const mode=m=>m==='real'?'湿试验':'模拟实验';
  const intent=p=>p.executionIntent||p.mode||'simulation';
  const resultLabel=r=>({'device-preview':'表征结果',measured:'历史实测记录',simulation:'模拟结果',demonstration:'演示结果',unverified:'来源未确认'}[C.resultType(r)]);
  const runLabel=r=>window.ExperimentRuntime.device(r)?'湿试验':R.manual(r)?'湿试验 · 人工记录':C.resultType(r)==='demonstration'?'设备演示':C.resultType(r)==='simulation'?'模拟实验':'来源未确认';
  const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
  const button=(act,text,extra='',primary=false)=>`<button type="button" class="btn ${primary?'':'btn-ghost'} btn-sm" data-lab-action="${act}" ${extra}>${text}</button>`;
  const fmt=(t,precise=false)=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',...(precise?{second:'2-digit'}:{}),hour12:false});
  let selectedPlan=null,tab='config',selectedSample=null,selectedStep=null,query='',filter='all',modeFilter='all',error='',scene=null;
  let previousView='',previousScroll=0,menu=null,menuTrigger=null;
  const DRAFT_KEY='pvk.experiment.create-draft.v1';
  let creating=false,creationDraft=null,laboratoryOnly=false;
  // Replay is a transient view of a historical simulation, never a new run or device command.
  let replay=null;
  const canReplay=r=>r?.mode==='simulation'&&!R.manual(r)&&['done','partial','failed'].includes(r.status);
  const viewRun=r=>replay&&r&&replay.sourceId===r.id?replay.run:r;
  function beginReplay(r){
    if(!canReplay(r))return;
    const run=C.clone(r);Object.assign(run,{status:'running',offset:0,anchor:Date.now(),speed:1});
    replay={sourceId:r.id,run};selectedSample=null;selectedStep=null;refreshLive();
  }
  function stashDraft(){try{sessionStorage.setItem(DRAFT_KEY,JSON.stringify(creationDraft));}catch(_){}}
  function clearDraft(){creationDraft=null;try{sessionStorage.removeItem(DRAFT_KEY);}catch(_){}}
  function restoreDraft(){
    if(creationDraft)return;
    try{const value=JSON.parse(sessionStorage.getItem(DRAFT_KEY));if(value?.parameters&&(value.samples?.length||value.groups?.length))creationDraft=value;}catch(_){}
    creationDraft ||= C.prepareDraft();
    if(!C.isDevicePlan(creationDraft)){creationDraft=C.prepareDraft({},creationDraft);creationDraft.legacyReuse=true;}
    creationDraft.samples ||= C.sampleDefinitions(creationDraft);
    if(!creationDraft.unifiedCreation){delete creationDraft.mode;delete creationDraft.executionIntent;creationDraft.unifiedCreation=true;}
    if(!['simulation','real'].includes(creationDraft.executionIntent))creationDraft.uiStep=0;
  }
  function beginCreation(source={},parent,{review=false,preferredMode=null}={}){
    if(!parent&&!Object.keys(source).length)restoreDraft();else creationDraft=C.prepareDraft(source,parent);
    if(parent||Object.keys(source).length){delete creationDraft.mode;delete creationDraft.executionIntent;}
    creationDraft.unifiedCreation=true;editingSample=null;
    if(['simulation','real'].includes(preferredMode))creationDraft.mode=creationDraft.executionIntent=preferredMode;
    if(review&&C.isDevicePlan(creationDraft)&&!creationDraft.legacyReuse&&['simulation','real'].includes(creationDraft.executionIntent))creationDraft.uiStep=2;
    stashDraft();history.pushState(null,'','#experiments/new');window.PerovskiteDemo.showView('experiments',false);root.scrollTop=0;
  }
  const icon=name=>window.REEVisuals.icon(name);
  const menuButton=(kind,text,primary=false)=>kind==='task'?`<button type="button" class="icon-btn" data-lab-action="menu" data-menu="task" aria-label="更多" title="更多" aria-haspopup="menu" aria-expanded="false">${icon('more-horizontal')}</button>`:button('menu',text+icon('chevron-down'),`data-menu="${kind}" aria-haspopup="menu" aria-expanded="false"`,primary);
  const hasResults=r=>!!r?.samples?.some(s=>R.manual(r)?(s.measurements||[]).length>0:C.hasSampleResult(r,s));
  function downloadButton(r){return button('menu','下载数据'+icon('chevron-down'),`data-menu="export" aria-haspopup="menu" aria-expanded="false" ${hasResults(r)?'':'disabled title="暂无可下载的结果数据"'}`);}
  function syncDownload(r){const control=root.querySelector('[data-menu="export"]');if(!control)return;control.disabled=!hasResults(r);if(control.disabled)control.title='暂无可下载的结果数据';else control.removeAttribute('title');}
  function reuseConfiguration(p,r,{review=false}={}){
    const source={...C.clone(r?.snapshot||p),id:p.id};
    beginCreation({},source,{review});
  }
  function provenance(r){const device=window.ExperimentRuntime.device(r),historical=R.manual(r)||C.resultType(r)==='demonstration';return `<details class="lab-provenance"><summary>${device?'设备演示数据':historical?'历史记录':'模拟计算'}${icon('info')}</summary><div class="lab-provenance-detail"><p>${device?'当前为设备演示数据，用于体验实验执行与结果查看，并非仪器实测。':historical?'保留原始历史记录及数据来源，不会转为新的设备测量记录。':'结果来自模拟计算，不能替代实测数据。'}</p></div></details>`;}
  function closeMenu(restore=false){const trigger=menuTrigger;menu?.remove();menu=null;menuTrigger=null;trigger?.setAttribute('aria-expanded','false');trigger?.removeAttribute('aria-controls');if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});}
  function openMenu(trigger,last=false){
    const same=trigger===menuTrigger;closeMenu();if(same)return;
    const {p,r}=current(),kind=trigger.dataset.menu;if(kind==='export'&&!hasResults(r))return;
    const items=kind==='export'?[['export-csv','样品结果 · CSV'],['export-json','完整记录 · JSON']]:[['clone-task','复用配置'],
      ...(!p.deletedAt?[['delete-task','删除']]:[])
    ];
    const active=C.state.runs.some(x=>x.planId===p.id&&['queued','running','paused'].includes(x.status));
    menu=document.createElement('div');menu.id='labActionMenu';menu.className='pl-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label',kind==='export'?'下载数据':'任务操作');
    menu.innerHTML=items.map(([a,t])=>`${a==='delete-task'?'<div class="at-gap-line" role="separator"></div>':''}<button class="pl-mi${a==='delete-task'?' lab-menu-danger':''}" type="button" role="menuitem" data-lab-action="${a}" ${a==='delete-task'?`data-id="${esc(p.id)}" ${active?'disabled title="任务尚未结束，无法删除"':''}`:''}>${kind==='task'?icon(a==='clone-task'?'refresh':a==='delete-task'?'trash':'close'):''}${esc(t)}</button>`).join('');
    document.body.append(menu);menuTrigger=trigger;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',menu.id);window.REEDropdown.place(menu,trigger);
    const options=menu.querySelectorAll('button:not(:disabled)');options[last?options.length-1:0]?.focus();
  }
  function current(){const p=creating?creationDraft:C.plan(selectedPlan);return {p,r:!creating&&p?C.run(p.selectedRun):null};}
  function navigate(planId,view='config',replace=false){
    const form=document.getElementById('labPlanForm');
    if(form&&!creating&&!form.reportValidity())return;
    if(form)saveForm();
    view=view==='plan'?'config':view;
    const url=planId?`#experiments/${encodeURIComponent(planId)}/${view}`:'#experiments';
    history[replace?'replaceState':'pushState'](null,'',url);
    window.PerovskiteDemo.showView('experiments',false);
  }
  function route(){
    replay=null;
    if(!location.hash.startsWith('#experiments')){dispose();return;}
    laboratoryOnly=false;
    if(location.hash==='#experiments/laboratory'){modeFilter='real';history.replaceState(null,'','#experiments');}
    const creationRoute=location.hash.match(/^#experiments\/new(?:\/(simulation|real))?$/);
    creating=!!creationRoute;
    if(creating){selectedPlan=null;tab='create';restoreDraft();if(creationRoute[1])history.replaceState(null,'','#experiments/new');error='';render();return;}
    const parts=location.hash.split('/'),previous=selectedPlan;try{selectedPlan=parts[1]?decodeURIComponent(parts[1]):null;}catch(_){selectedPlan=null;}
    if(previous!==selectedPlan){selectedSample=null;selectedStep=null;}
    tab=['config','run','results'].includes(parts[2])?parts[2]:'config';
    if(parts[2]==='plan')history.replaceState(null,'',`#experiments/${encodeURIComponent(selectedPlan)}/config`);
    if(selectedPlan&&!C.plan(selectedPlan)){selectedPlan=null;history.replaceState(null,'','#experiments');window.PerovskiteDemo.toast('该实验不存在');}
    error='';render();
  }
  function dispose(){closeMenu();scene?.dispose();scene=null;}
  function overview(){
    closeMenu();
    const all=C.state.plans, attention=r=>r&&(['partial','paused','failed'].includes(r.status)||R.manual(r)&&r.samples.some(s=>s.executionStatus==='failed'));
    document.title='实验任务 · 实验平台';
    const visible=all.filter(p=>{
      const r=C.latestRun(p.id);
      return `${p.title} ${p.source?.label||''}`.toLowerCase().includes(query.trim().toLowerCase())&&
        (modeFilter==='all'||intent(p)===modeFilter)&&
        (filter==='all'||filter==='draft'&&!r&&intent(p)!=='real'||filter==='pending'&&!r&&intent(p)==='real'||filter==='attention'&&attention(r)||r?.status===filter);
    });
    root.innerHTML=`<div class="lab-page"><header class="ui-page-header"><div class="ui-page-heading xp-list-heading"><div class="ui-page-title"><h1>实验任务</h1></div><div class="ui-page-actions xp-list-filters"><label class="ui-section-search"><span class="sr-only">搜索实验</span><input id="labSearch" class="lab-input lab-search" type="search" placeholder="搜索名称或研究来源" value="${esc(query)}"></label>
      <select id="labFilter" class="lab-select" aria-label="实验状态">${[['all','全部状态'],['draft','未执行'],['pending','待执行'],['queued','排队中'],['running','执行中'],['done','已完成'],['attention','需要关注'],['cancelled','已取消']].filter(([v])=>!laboratoryOnly||v!=='draft').map(([v,t])=>`<option value="${v}" ${filter===v?'selected':''}>${t}</option>`).join('')}</select>
      ${laboratoryOnly?'':`<select id="labModeFilter" class="lab-select" aria-label="类型">${[['all','全部类型'],['simulation','模拟'],['real','湿试验']].map(([v,t])=>`<option value="${v}" ${modeFilter===v?'selected':''}>${t}</option>`).join('')}</select>`}<button type="button" class="btn btn-sm" data-lab-action="new" id="createExperiment">${icon('plus')}新建实验</button></div></div></header>
      <section class="ui-section"><div class="lab-table-wrap"><table class="tbl lab-table xp-task-table"><thead><tr><th>实验任务</th><th>类型</th><th>状态</th><th>完成 / 样品</th><th>开始时间</th><th>更新时间</th><th>操作</th></tr></thead><tbody>${visible.map(p=>{
        const r=C.latestRun(p.id),active=C.state.runs.some(x=>x.planId===p.id&&['queued','running','paused'].includes(x.status));
        const updatedAt=Math.max(...[p.updatedAt,p.createdAt,...C.state.runs.filter(x=>x.planId===p.id).flatMap(x=>[x.updatedAt,x.finishedAt,x.startedAt,x.createdAt])].filter(Number.isFinite));
        return `<tr><td title="${esc(p.title)}"><button class="lab-link" data-lab-action="open" data-id="${p.id}">${esc(p.title)}</button></td><td><span class="lab-inline">${intent(p)==='real'?'湿试验':'模拟'}${r&&C.resultType(r)==='demonstration'?`<span class="lab-muted" role="img" aria-label="历史演示数据，非实测" title="历史演示数据，非实测">${icon('info')}</span>`:''}</span></td><td>${badge(r?.status||(intent(p)==='real'?'pending':'draft'))}</td><td>${r?r.samples.filter(s=>C.hasSampleResult(r,s)).length+' / '+r.samples.length:'0 / '+sampleList(p).length}</td><td>${r?.status==='queued'?'—':r?fmt(r.startedAt||r.createdAt):'—'}</td><td>${Number.isFinite(updatedAt)?fmt(updatedAt):'—'}</td><td><div class="xp-row-actions"><button type="button" class="lab-link" data-lab-action="open" data-id="${p.id}">详情</button><button type="button" class="lab-link" data-lab-action="delete-task" data-id="${p.id}" ${active?'disabled title="任务尚未结束，无法删除"':''}>删除</button></div></td></tr>`;
      }).join('')||`<tr><td colspan="7"><div class="lab-empty"><h2>没有符合条件的实验</h2>${button('clear-filters','清除筛选')}</div></td></tr>`}</tbody></table></div><footer class="lab-results-count lab-muted">${visible.length} 项${visible.length!==all.length?' / 共 '+all.length+' 项':''}</footer></section></div>`;

  }
  let editingSample=null,rendering=false;
  const recipeFields=[['concentration','前驱液浓度','mol/L',0.1,3,0.1],['volume','滴液体积','μL',10,200,1],['rpm','旋涂转速','rpm',500,8000,100],['spinSeconds','旋涂时长','s',10,120,1],['temperature','退火温度','°C',40,180,1],['annealSeconds','退火时长','s',60,1800,30]];
  function sampleList(p){return p.samples||C.sampleDefinitions(p);}
  function basicFields(p){return `<section class="lab-basic-fields" aria-label="基本信息"><label class="lab-field ui-field"><span class="lab-basic-label">实验名称</span><input class="lab-input" name="title" value="${esc(p.title)}" maxlength="100" required></label><label class="lab-field ui-field"><span class="lab-basic-label">实验描述</span><input class="lab-input" name="objective" value="${esc(p.objective)}" maxlength="300"></label>${executionChoice(p)}</section>`;}
  function sampleEditor(p){
    const samples=sampleList(p),s=samples.find(s=>s.id===(editingSample||p.uiSampleId))||samples[0];editingSample=s?.id;
    const quick=(action,label,id,glyph,disabled='')=>button(action,glyph,`data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled}`);
    const copyIcon='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg>';
    const rows=samples.map((x,i)=>{
      const selected=x.id===s?.id,index=`<span class="lab-sample-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>`;
      const name=selected?`<div class="lab-sample-option sess-item">${index}<input class="lab-sample-name-input" data-sample-name="${esc(x.id)}" aria-label="样品 ${i+1} 名称" title="${esc(x.label||'未命名样品')}" value="${esc(x.label)}" maxlength="100" required></div>`:`<button type="button" class="lab-sample-option sess-item" aria-label="查看 ${esc(x.label||'未命名样品')}" title="${esc(x.label||'未命名样品')}">${index}<span class="lab-sample-name-text">${esc(x.label||'未命名样品')}</span></button>`;
      return `<div class="lab-sample-row sess-row ${selected?'active':''}" data-sample-id="${esc(x.id)}" data-selected="${selected}">${name}<div class="lab-sample-quick-actions" role="group" aria-label="${esc(x.label||'未命名样品')}的操作">${quick('sample-copy','复制样品 '+x.label,x.id,copyIcon)}${quick('sample-remove','删除样品 '+x.label,x.id,icon('trash'),samples.length===1?'disabled':'')}</div></div>`;
    }).join('');
    return `<section class="lab-samples-section" aria-label="选择样品"><div class="lab-sample-workspace"><aside class="lab-sample-sidebar" aria-label="样品列表"><div class="lab-card-head ui-section-head"><div class="lab-inline"><h2>样品</h2><span class="lab-sample-count lab-muted">${samples.length}</span></div>${button('sample-add',icon('plus'),'aria-label="添加样品" title="添加样品"')}</div><div class="lab-sample-list"><nav aria-label="选择要编辑的样品">${rows}</nav></div></aside><div class="lab-sample-editor" data-editing-sample="${esc(s?.id)}">${s?D.editor(s):'<p>请添加样品。</p>'}</div></div></section>`;
  }
  function reviewConfig(p,confirmation=true){return `<section class="lab-confirmation" aria-label="${confirmation?'确认单':'实验配置'}">${p.legacyReuse?'<p class="lab-notice">原工艺使用旧版参数，本草稿已载入默认工艺。请重新核对全部试剂用量和参数后再提交。</p>':''}<div class="lab-confirmation-heading">${confirmation?`<dl class="lab-confirmation-facts"><div><dt class="lab-confirmation-label">实验方法</dt><dd>${mode(intent(p))}</dd></div></dl>`:`<h2>研究目的</h2><p class="lab-muted">${esc(p.objective||'未填写研究目的')}</p>`}</div><div class="lab-card-head ui-section-head">${confirmation?'<h2 class="lab-confirmation-label">实验配置</h2>':`<h3>样品配置</h3><span class="lab-muted">${C.isDevicePlan(p)?'工艺参数 · 只读':'旧版配置 · 只读'}</span>`}</div>${C.isDevicePlan(p)?D.review(p):`<div class="lab-table-wrap"><table class="tbl lab-table lab-review-table"><thead><tr><th>样品</th><th>Cs / %</th>${recipeFields.map(([,l,u])=>`<th>${l}<span class="lab-muted">${u}</span></th>`).join('')}</tr></thead><tbody>${sampleList(p).map(s=>`<tr><td>${esc(s.label)}</td><td>${s.cs}</td>${recipeFields.map(([k])=>`<td>${s.parameters[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}${p.parentId?`<p class="lab-help">上一轮：<a class="lab-link" href="#experiments/${p.parentId}/results">${esc(C.plan(p.parentId)?.title||'来源任务')}</a></p>`:''}${!confirmation&&p.source?.label?`<p class="lab-muted lab-help">研究来源：${esc(p.source.label)}</p>`:''}</section>`;}
  function executionChoice(p){
    const selected=p.executionIntent;
    return `<fieldset class="lab-execution-choice"><legend class="lab-basic-label">实验方法</legend><div class="lab-execution-options">${[['simulation','模拟实验','使用当前参数运行模拟计算。'],['real','湿试验','将当前参数提交设备执行。']].map(([value,label,description])=>`<label class="lab-execution-option"><input type="radio" name="executionIntent" value="${value}" ${selected===value?'checked':''} required><span><strong>${label}</strong><span class="lab-muted">${description}</span></span></label>`).join('')}</div></fieldset>`;
  }
  function planView(p){
    const step=Math.max(0,Math.min(2,p.uiStep||0)),selected=['real','simulation'].includes(p.executionIntent);
    const blocked=!selected||(step===2&&p.executionIntent==='real'&&window.ExperimentReadiness.assess(p).issues.length>0);
    return `<form id="labPlanForm" class="lab-create-form" data-creation="true"><nav class="lab-wizard-steps" aria-label="创建步骤">${['基本信息','样品与配方','确认实验'].map((label,i)=>`<button type="button" data-lab-action="create-step" data-step="${i}" aria-current="${step===i?'step':'false'}" ${i>step?'disabled':''}><span>${i+1}</span>${label}</button>`).join('')}</nav>${step===0?basicFields(p):step===1?sampleEditor(p):(p.executionIntent==='real'?window.ExperimentReadiness.preflight(p):'')+reviewConfig(p)}<footer class="lab-create-footer"><div class="lab-actions">${button('cancel-create','取消')}${step?button('create-step','上一步',`data-step="${step-1}"`):''}<button type="submit" class="btn btn-sm" ${blocked?'disabled':''}>${step===2?'发起实验':'下一步'}</button></div></footer></form>`;
  }

  function sourceCard(p){return `<section class="lab-card"><h2>研究来源</h2><p class="lab-muted lab-help">${esc(p.source?.label||'独立创建的实验')}${p.source?.material?'<br>'+esc(p.source.material):''}</p></section>`;}
  function snapshotCard(r){const s=r.samples.find(s=>s.id===selectedSample)||r.samples[0],q=C.sampleParameters(r,s);if(C.isDevicePlan(r.snapshot))return D.snapshot(r,s);return `<div class="lab-spectrum-description"><h2><span class="lab-spectrum-sample">${esc(s.label)}</span> · 运行条件</h2><dl class="lab-facts"><div><dt>配置快照</dt><dd>v${r.version}</dd></div><div><dt>旋涂</dt><dd>${q.rpm} rpm · ${q.spinSeconds} s</dd></div><div><dt>退火</dt><dd>${q.temperature} °C · ${q.annealSeconds} s</dd></div><div><dt>前驱液</dt><dd>${q.concentration} mol/L · ${q.volume} μL</dd></div><div><dt>PL 激发波长</dt><dd>450 nm</dd></div></dl><p class="lab-muted">${esc(r.snapshot.source?.label||'独立实验')}</p></div>`;}
  function stepStatus(status){const paths={done:'<path d="m5 12 4 4L19 6"/>',running:'<path d="m9 5 10 7-10 7z"/>',paused:'<path d="M9 5v14M15 5v14"/>',failed:'<path d="m7 7 10 10M17 7 7 17"/>',cancelled:'<path d="m7 7 10 10M17 7 7 17"/>'};return `<span class="lab-step-status" data-state="${status}" role="img" aria-label="${labels[status]}" title="${labels[status]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${paths[status]||'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'}</svg></span>`;}
  function toggleReplay(source){
    if(!canReplay(source))return;
    if(!replay||replay.sourceId!==source.id||C.elapsed(replay.run)>=C.duration(replay.run)){beginReplay(source);return;}
    const r=replay.run,elapsed=C.elapsed(r),playing=r.status==='running';
    Object.assign(r,{offset:elapsed,anchor:Date.now(),status:playing?'paused':'running'});
    refreshLive();
  }
  function replayControls(r){
    const allowed=canReplay(current().r),playing=!!replay&&r.status==='running',total=C.duration(r),elapsed=C.elapsed(r);
    const reset=`<div class="lab-scene-tools lab-view-tools" role="group" aria-label="模型视角"><button class="icon-btn lab-model-reset" type="button" data-lab-action="reset-view" aria-label="回到默认视角" title="回到默认视角">${window.ExperimentPlatform.modelIcon('view-reset')}</button></div>`;
    if(!allowed)return `<div class="lab-scene-controls">${reset}</div>`;
    return `<div class="lab-scene-controls"><div class="lab-scene-tools lab-replay-tools" id="labReplayControls" role="group" aria-label="模拟回放"><button type="button" class="icon-btn" data-lab-action="replay" aria-label="${playing?'暂停回放':'播放回放'}" title="${playing?'暂停回放':'播放回放'}">${window.ExperimentPlatform.modelIcon(playing?'pause':'play')}</button><input type="range" class="lab-replay-progress" id="labReplayProgress" aria-label="回放进度" min="0" max="${total}" step="0.1" value="${elapsed}" aria-valuetext="${clock(elapsed)} / ${clock(total)}"><span class="lab-replay-time" id="labReplayTime">${clock(elapsed)} / ${clock(total)}</span><span class="sr-only" role="status" id="labReplayStatus">${replay?(playing?'正在回放':'回放已暂停'):'历史记录'}</span></div>${reset}</div>`;
  }
  function syncReplayControls(r){
    const toolbar=document.getElementById('labReplayControls');if(!toolbar)return;
    const playing=!!replay&&r.status==='running',elapsed=C.elapsed(r),total=C.duration(r),label=playing?'暂停回放':'播放回放',glyph=playing?'pause':'play';
    const play=toolbar.querySelector('[data-lab-action="replay"]');play.setAttribute('aria-label',label);play.title=label;
    if(play.querySelector('svg')?.dataset.icon!==glyph)play.innerHTML=window.ExperimentPlatform.modelIcon(glyph);
    const progress=toolbar.querySelector('input');if(document.activeElement!==progress||playing||elapsed>=total)progress.value=elapsed;
    progress.setAttribute('aria-valuetext',`${clock(elapsed)} / ${clock(total)}`);
    document.getElementById('labReplayTime').textContent=`${clock(elapsed)} / ${clock(total)}`;
    const status=document.getElementById('labReplayStatus'),text=!replay?'历史记录':elapsed>=total?'回放结束':playing?'正在回放':'回放已暂停';if(status.textContent!==text)status.textContent=text;
  }
  root.addEventListener('input',e=>{if(e.target.id==='labReplayProgress')seekReplay(Number(e.target.value));});
  root.addEventListener('change',e=>{
    if(!creating||e.target.name!=='executionIntent'||!['simulation','real'].includes(e.target.value))return;
    creationDraft.mode=creationDraft.executionIntent=e.target.value;stashDraft();error='';
    const scroll=root.scrollTop;render();root.scrollTop=scroll;
    root.querySelector(`[name="executionIntent"][value="${creationDraft.executionIntent}"]`)?.focus({preventScroll:true});
  });
  function seekReplay(seconds){
    const source=current().r;if(!canReplay(source))return;
    const playing=replay?.sourceId===source.id&&replay.run.status==='running';
    if(!replay||replay.sourceId!==source.id)replay={sourceId:source.id,run:C.clone(source)};
    const r=replay.run,offset=Math.max(0,Math.min(C.duration(r),seconds));
    Object.assign(r,{status:offset>=C.duration(r)?source.status:playing?'running':'paused',offset,anchor:Date.now(),speed:1});
    selectedStep=null;refreshLive();
  }
  function stepper(r,s){const st=C.sampleState(r,s);return `<nav class="lab-steps" aria-label="实验步骤">${C.stepsFor(r).map((step,i)=>`<button class="lab-step" type="button" data-lab-action="step" data-step="${i}" title="${esc(step.name+' · '+step.equipment)}" aria-pressed="${(selectedStep??st.step)===i}"><span class="lab-step-title"><span class="lab-step-number">${String(i+1).padStart(2,'0')}</span><strong>${step.name}</strong></span>${stepStatus(C.stepRecord(r,s,i).status)}<small class="lab-step-equipment">${step.equipment}</small></button>`).join('')}</nav>`;}
  function executionSample(r){
    const selected=r.samples.find(s=>s.id===selectedSample);
    const sample=selected||r.samples[0];selectedSample=sample.id;return sample;
  }
  function taskMetrics(r){
    const states=r.samples.map(s=>C.sampleState(r,s).status),count=status=>states.filter(s=>s===status).length;
    const done=count('done'),total=r.samples.length;
    const terminal=['done','partial','failed','cancelled'].includes(r.status);
    const started=r.startedAt||(r.status!=='queued'&&!window.ExperimentRuntime.device(r)?r.createdAt:null);
    const seconds=Math.max(0,Math.floor(C.elapsed(r))),elapsed=started?`<span class="lab-time-digits">${String(Math.floor(seconds/60)).padStart(2,'0')}</span><small>分</small><span class="lab-time-digits">${String(seconds%60).padStart(2,'0')}</span><small>秒</small>`:'—';
    const timeTitle=(r.mode==='simulation'?'模拟':'')+(terminal?'总用时':'已用时');
    const progressDetail=[['running','执行中'],['paused','已暂停'],['waiting','待执行'],['failed','异常'],['cancelled','已取消']].filter(([status])=>count(status)).map(([status,label])=>`${label} ${count(status)}`).join(' · ')||(done===total?'全部样品已完成':'等待执行');
    const ended=terminal&&r.finishedAt;
    const sameDay=started&&ended&&new Date(started).toDateString()===new Date(ended).toDateString();
    const endTime=ended?(sameDay?new Date(ended).toLocaleTimeString('zh-CN',{hour12:false}):fmt(ended,true)):'';
    const timeRange=started?`${fmt(started,true)}${ended?' – '+endTime:' 开始'}`:'等待开始';
    const percent=total?Math.round(done/total*100):0;
    return `<div class="lab-run-summary-primary"><section class="lab-card" aria-labelledby="labSampleTotalTitle"><h2 id="labSampleTotalTitle">样品总数</h2><strong aria-label="已完成 ${done} 个，共 ${total} 个样品">${done}<small> / ${total}</small></strong><span class="lab-muted">${progressDetail}</span></section><section class="lab-card" id="labTaskOverview" aria-labelledby="labTaskOverviewTitle"><h2 id="labTaskOverviewTitle">执行进度</h2><strong id="labCount">${percent}<small>%</small></strong><div class="lab-run-metric-detail"><progress class="lab-progress" id="labProgress" max="${total}" value="${done}" aria-label="样品完成进度"></progress><span class="lab-muted">已完成 ${done} / ${total} 个样品</span></div></section></div><section class="lab-card lab-run-time" aria-labelledby="labRunTimeTitle"><h2 id="labRunTimeTitle">${timeTitle}</h2><strong>${elapsed}</strong><span class="lab-run-times lab-muted">${timeRange}</span></section>`;
  }
  function taskNotice(r){
    if(r.status==='queued')return `<div class="lab-notice" role="status">${esc(r.blockedReason||'任务已受理，等待设备空闲后执行。')}</div>`;
    return '';
  }
  function telemetry(r,s){
    return `<section class="lab-current-sample-info" aria-label="选择样品"><div class="lab-card-head ui-section-head xp-module-head lab-current-sample"><h2><label for="labSampleSelect">样品</label></h2><select class="lab-select" id="labSampleSelect" aria-label="查看样品" title="${esc(s.label)}">${r.samples.map(x=>`<option value="${esc(x.id)}" ${x.id===s.id?'selected':''}>${esc(x.label)}</option>`).join('')}</select></div></section><div id="labTelemetryDetail">${telemetryDetail(r,s)}</div><section class="lab-sample-flow" aria-label="样品列表"><div class="lab-card-head ui-section-head"><h3>样品列表</h3><span class="lab-muted">${r.samples.length} 个</span></div><div id="labSampleTable">${sampleTable(r)}</div></section>`;
  }
  function telemetryDetail(r,s){
    const st=C.sampleState(r,s),i=selectedStep??st.step,q=C.sampleParameters(r,s),record=C.stepRecord(r,s,i);
    if(C.isDevicePlan(r.snapshot))return D.telemetry(r,s,i,record);
    const unit=i===3?'rpm':i===4?'°C':'%',live=record.status==='running';
    const metric=i===3?[live?'当前转速':'记录转速',record.value,unit,`设定 ${q.rpm} ${unit}`]:i===4?[live?'当前温度':'记录温度',record.value,unit,`设定 ${q.temperature} ${unit}`]:['工序进度',record.value==null?null:Math.floor(record.value),unit,''];
    const legacyParameters=[[],[['Cs 比例',s.cs+'%'],['前驱液浓度',q.concentration+' mol/L']],[['滴液体积',q.volume+' μL']],[['旋涂转速',q.rpm+' rpm'],['旋涂时长',q.spinSeconds+' s']],[['退火温度',q.temperature+' °C'],['退火时长',q.annealSeconds+' s']],[['PL 激发波长','450 nm']]][i]||[];
    const vals=[metric,['工序用时',record.started?clock(record.seconds):null,'min:s','']];
    return `<section class="lab-current-stage" aria-label="所选工序"><div class="lab-stage-heading"><h3>${C.stepsFor(r)[i].name}</h3><span aria-label="工序状态">${badge(record.status)}</span></div><span class="lab-muted lab-stage-equipment">${C.stepsFor(r)[i].equipment}</span><div class="lab-telemetry" aria-label="工序数据">${vals.map(([l,v,u,hint])=>`<div><span class="lab-muted">${l}</span><strong>${v??'—'}<small class="lab-muted">${u}</small></strong>${hint?`<span class="lab-muted lab-metric-hint">${hint}</span>`:''}</div>`).join('')}</div>${D.stageParameters(legacyParameters)}</section>`;
  }

  function resultCell(r,s,st,v,key,digits){
    if(C.hasSampleResult(r,s)&&Number.isFinite(v[key]))return `<td>${v[key].toFixed(digits)}</td>`;
    const busy=st.status==='running'&&!C.hasSampleResult(r,s);
    const label=busy?(st.step===C.stepsFor(r).length-1?'表征中，等待结果':'制备中，等待表征结果'):'暂无结果';
    return `<td aria-label="${label}"${busy?' aria-busy="true"':''}>${busy?`<span class="lab-result-loading" role="img" aria-label="${label}" title="${label}"><span class="spin" aria-hidden="true"></span></span>`:''}</td>`;
  }
  function resultSignature(r){return JSON.stringify(r.samples.map(s=>{const st=C.sampleState(r,s),v=C.result(r,s);return [st.status,st.step,C.hasSampleResult(r,s),v.peak_nm,v.pl_au];}));}
  function sampleTable(r,results=false){return `<div class="lab-table-wrap"><table class="tbl lab-table${results?' lab-result-table':''}"><thead><tr><th>样品</th><th>${results?'峰位 / nm':'所处工序'}</th><th>${results?'PL / a.u.':'样品状态'}</th></tr></thead><tbody>${r.samples.map(s=>{const st=C.sampleState(r,s),v=C.result(r,s);return `<tr class="${selectedSample===s.id?'is-selected':''}"><td><button class="lab-link" data-lab-action="sample" data-sample="${s.id}" title="${esc(s.label)}" aria-pressed="${selectedSample===s.id}">${esc(s.label)}</button></td>${results?resultCell(r,s,st,v,'peak_nm',1)+resultCell(r,s,st,v,'pl_au',3):`<td>${C.stepsFor(r)[st.step].name}</td><td>${badge(st.status)}</td>`}</tr>`;}).join('')}</tbody></table></div>`;}
  function runView(p,r){
    const display=viewRun(r),s=executionSample(display),notice=taskNotice(r);
    return `<div class="lab-run-summary" id="labRunSummary" aria-label="任务概况">${taskMetrics(r)}</div><div id="labRunNotice"${notice?'':' hidden'}>${notice}</div><div class="lab-workspace lab-run-workspace"><section class="lab-card lab-run-lab" aria-label="实验流程与画面"><section class="lab-scene-card" data-scene-mode="${esc(r.mode)}">
      <div class="lab-scene" id="labScene"><div class="lab-scene-overlay">${stepper(display,s)}${r.mode==='real'?'':replayControls(display)}</div>${r.mode==='real'?`<div class="lab-camera-empty" role="status"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="5" width="12" height="14" rx="2"/><path d="m15 9 6-3v12l-6-3M4 4l16 16"/></svg><h3>摄像头未接入</h3></div>`:`<div class="lab-scene-status" id="labSceneStatus" role="status">正在加载设备模型…</div>`}</div></section></section>
      <aside class="lab-run-sidebar" aria-label="样品详情"><section class="lab-card" id="labTelemetry">${telemetry(display,s)}</section></aside></div>`;
  }
  function resultsView(p,r){
    const s=r.samples.find(s=>s.id===selectedSample)||r.samples[0];selectedSample=s.id;
    const completeCount=r.samples.filter(x=>C.hasSampleResult(r,x)).length;
    return `<div class="lab-toolbar"><div class="lab-heading"><h2>薄膜光学${resultLabel(r)}</h2></div></div>
      <div class="lab-result-grid lab-result-workbench" aria-label="样品结果工作台"><section class="lab-result-selection" aria-label="选择样品">${sampleTable(r,true)}<footer class="lab-results-count lab-muted">共 ${r.samples.length} 个样品${completeCount<r.samples.length?' · '+completeCount+' 份完整结果':''}</footer></section><aside class="lab-stack lab-result-detail"><section class="lab-card lab-sample-result-card" aria-label="${esc(s.label)}的光谱与运行条件">${spectrumCard(r,s)}${snapshotCard(r)}</section></aside></div>`;
  }
  function spectrumCard(r,s){
    const complete=C.hasSampleResult(r,s),points=complete?C.spectrum(r,s).filter(p=>Number.isFinite(p.wavelength_nm)&&Number.isFinite(p.intensity_au)).sort((a,b)=>a.wavelength_nm-b.wavelength_nm):[];
    if(points.length<2)return `<figure class="lab-spectrum-figure" aria-label="${esc(s.label)}的 PL 光谱"><div class="lab-spectrum-empty lab-muted">${complete?'暂无光谱数据':'样品表征完成后显示光谱'}</div></figure>`;
    const left=62,top=32,width=470,height=196,xmin=points[0].wavelength_nm,xmax=points.at(-1).wavelength_nm,ymin=Math.min(0,...points.map(p=>p.intensity_au)),ymax=Math.max(...points.map(p=>p.intensity_au),0.001),range=ymax-ymin;
    const x=v=>left+(v-xmin)/(xmax-xmin||1)*width,y=v=>top+height-(v-ymin)/range*height;
    const ticks=Array.from({length:5},(_,i)=>{const f=i/4,xv=xmin+(xmax-xmin)*f,yv=ymin+range*f;return `<line class="lab-spectrum-grid" x1="${left}" x2="${left+width}" y1="${y(yv)}" y2="${y(yv)}"/><text x="${left-10}" y="${y(yv)+4}" text-anchor="end">${Number(yv.toFixed(2))}</text><text x="${x(xv)}" y="${top+height+22}" text-anchor="middle">${Number(xv.toFixed(1))}</text>`;}).join('');
    const path=points.map((p,i)=>`${i?'L':'M'}${x(p.wavelength_nm).toFixed(2)},${y(p.intensity_au).toFixed(2)}`).join(' ');
    return `<figure class="lab-spectrum-figure" aria-label="${esc(s.label)}的 PL 光谱"><svg class="lab-spectrum-chart" viewBox="0 0 560 284" role="img" aria-label="${esc(s.label)}的 PL 光谱，横轴波长，单位 nm；纵轴 PL 强度，单位 a.u."><title>${esc(s.label)} · PL 光谱</title><text x="${left}" y="17">PL / a.u.</text>${ticks}<path class="lab-spectrum-axis" d="M${left},${top}V${top+height}H${left+width}"/><path class="lab-spectrum-line" d="${path}"/><text x="${left+width/2}" y="278" text-anchor="middle">波长 / nm</text></svg></figure>`;
  }
  function renderCreation(){
    const label='新建实验';
    document.title=label+' · 实验平台';
    rendering=true;root.innerHTML=`<div class="lab-page lab-create-page"><header class="ui-page-header lab-create-header"><div class="ui-page-heading"><div class="ui-page-title"><h1>${label}</h1></div></div></header>${error?`<div class="lab-notice" data-kind="error" role="alert">${esc(error)}</div>`:''}<div id="labContent">${planView(creationDraft)}</div></div>`;rendering=false;
  }
  function render(){
    const focusedSample=root.contains(document.activeElement)?document.activeElement?.dataset.sample:null;
    const resultScroll=['.lab-result-selection > .lab-table-wrap','.lab-result-detail'].map(selector=>[selector,root.querySelector(selector)?.scrollTop||0]);
    W.capture(root);dispose();if(creating){renderCreation();return;}if(!selectedPlan){overview();return;}
    const {p,r}=current();if(!p)return;document.title=p.title+' · 实验平台';
    const display=r?.snapshot||p;
    const status=r?.status||(intent(p)==='real'?'pending':'draft');
    const records=C.state.runs.filter(x=>x.planId===p.id);
    const legacyPending=!C.isDevicePlan(p);
    const pendingContent=p.deletedAt?'<div class="lab-empty">此任务已删除，配置仅供查阅。</div>':`<div class="lab-empty"><h2>尚无执行记录</h2><p>${legacyPending?'请先完善基本信息，再核对当前工艺参数。':'完善基本信息并选择实验方法，核对样品与工艺后发起。'}</p>${button('review-pending','核对并发起实验','',true)}</div>`;
    rendering=true;root.innerHTML=`<div class="lab-page"><header class="ui-page-header lab-detail-header"><div class="ui-page-heading"><div class="ui-page-title"><h1 id="labTitle">${esc(display.title)}</h1>${badge(status)}<div class="lab-inline" id="labSourceIndicator">${r?provenance(r):`<span class="lab-muted">${mode(intent(p))} · ${intent(p)==='real'?'待提交':'待执行'}</span>`}</div></div><div class="ui-page-actions">${button('discuss','发起对话')}${downloadButton(r)}${!p.deletedAt&&!r?(tab==='run'?'':button('review-pending','核对并发起实验','',true)):''}${menuButton('task','更多')}</div></div>
      <div class="lab-navigation"><div class="ui-tabs" role="tablist" aria-label="实验视图">${[['config','任务配置单'],['run','执行记录'],['results','数据与分析']].map(([v,t])=>`<button class="ui-tab lab-tab" id="labTab-${v}" role="tab" aria-selected="${tab===v}" tabindex="${tab===v?0:-1}" aria-controls="labContent" data-lab-action="tab" data-tab="${v}">${t}</button>`).join('')}</div>${records.length>1?`<label class="lab-run-picker"><span class="lab-muted">历史执行记录</span><select class="lab-select" id="labRunSelect" aria-label="选择运行">${records.map(x=>`<option value="${x.id}" ${x.id===r?.id?'selected':''}>${runLabel(x)} · ${fmt(x.createdAt)} · ${labels[x.status]}</option>`).join('')}</select></label>`:''}</div></header>
      ${error?`<div class="lab-notice" data-kind="error" role="alert" tabindex="-1" id="labError">${esc(error)}</div>`:''}${C.warning?`<div class="lab-notice" role="status">${esc(C.warning)}</div>`:''}
      <div id="labContent" class="xp-tab-content" role="tabpanel" tabindex="0" aria-labelledby="labTab-${tab}">${tab==='config'?reviewConfig(display,false):!r?(tab==='run'?pendingContent:'<div class="lab-empty">尚无执行与数据记录</div>'):R.manual(r)?(tab==='run'?W.execution(r,selectedSample):`<div class="lab-toolbar"><h2>实测数据</h2></div>`+W.results(r,selectedSample)):tab==='run'?runView(p,r):resultsView(p,r)+W.analysis(r)}</div></div>`;
    W.restore(root);rendering=false;root.dataset.runStatus=r?.status||'';
    window.ExperimentPlatform?.updateContext();
    if(tab==='results'&&r)root.dataset.resultStatus=resultSignature(r);
    for(const [selector,top] of resultScroll){const element=root.querySelector(selector);if(element)element.scrollTop=top;}
    if(focusedSample)root.querySelector(`[data-sample="${focusedSample}"]`)?.focus({preventScroll:true});
    if(tab==='run'&&r?.mode==='simulation')mountScene(r);
  }
  async function mountScene(r){
    const host=document.getElementById('labScene');
    const active=()=>host.isConnected&&host===document.getElementById('labScene')&&tab==='run'&&current().r?.id===r.id;
    const failed=()=>{if(!active())return;scene?.dispose();scene=null;host.setAttribute('aria-busy','false');host.querySelector('#labSceneStatus')?.remove();host.insertAdjacentHTML('beforeend',`<div class="lab-scene-status" id="labSceneStatus" role="status">设备模型暂不可用 ${button('reload-scene','重新加载')}</div>`);};
    try{
      scene=await window.ExperimentPlatform.mountDeviceModel(host,{isActive:active,getRun:()=>viewRun(current().r),onReady(){host.querySelector('#labSceneStatus')?.remove();},onError:failed});
    }catch{failed();}
  }
  function refreshLive(){
    const r=viewRun(current().r);if(!r||R.manual(r)||tab!=='run'||!root.classList.contains('active'))return;
    if(replay&&r.status==='running'&&C.elapsed(r)>=C.duration(r)){r.offset=C.duration(r);r.status=current().r.status;}
    scene?.refresh();
    syncReplayControls(r);
    const previousSample=selectedSample,s=executionSample(r),st=C.sampleState(r,s);
    const replace=(id,html)=>{const el=document.getElementById(id);if(!el||el.innerHTML===html)return;const focused=el.contains(document.activeElement)?document.activeElement.dataset.sample:null;const scroller=el.querySelector('.lab-table-wrap'),scrollTop=scroller?.scrollTop||0,scrollLeft=scroller?.scrollLeft||0;el.innerHTML=html;const nextScroller=el.querySelector('.lab-table-wrap');if(nextScroller){nextScroller.scrollTop=scrollTop;nextScroller.scrollLeft=scrollLeft;}if(focused)el.querySelector(`[data-sample="${focused}"]`)?.focus({preventScroll:true});};
    replace('labRunSummary',taskMetrics(current().r));const notice=taskNotice(current().r);replace('labRunNotice',notice);document.getElementById('labRunNotice').hidden=!notice;replace('labTelemetryDetail',telemetryDetail(r,s));replace('labSampleTable',sampleTable(r));
    root.querySelectorAll('.lab-step').forEach((button,i)=>{
      button.setAttribute('aria-pressed',String((selectedStep??st.step)===i));
      button.querySelector('.lab-step-status').outerHTML=stepStatus(C.stepRecord(r,s,i).status);
    });
    const picker=document.getElementById('labSampleSelect');if(picker.value!==s.id)picker.value=s.id;picker.title=s.label;
    if(previousSample!==s.id)window.ExperimentPlatform?.updateContext();
  }
  function saveForm(){
    const form=document.getElementById('labPlanForm'),p=creationDraft;
    if(!creating||rendering||!form||!p||form.dataset.creation!=='true')return;
    const fd=new FormData(form);
    if(fd.has('title'))p.title=String(fd.get('title'));
    if(fd.has('objective'))p.objective=String(fd.get('objective'));
    const editor=form.querySelector('[data-editing-sample]');
    if(editor){const s=p.samples.find(s=>s.id===editor.dataset.editingSample);
      if(s)editor.querySelectorAll('[data-sample-field]').forEach(input=>{const k=input.dataset.sampleField,v=input.value===''?null:Number(input.value);s.parameters[k]=v;});
      if(s){const summary=editor.querySelector('.lab-mixture-summary');if(summary)summary.textContent=D.mixture(s.parameters);}
    }
    form.querySelectorAll('[data-sample-name]').forEach(input=>{
      const sample=p.samples.find(x=>x.id===input.dataset.sampleName);if(!sample)return;
      sample.label=input.value;input.title=sample.label||'未命名样品';
      const row=input.closest('.lab-sample-row');row.querySelector('[role=group]')?.setAttribute('aria-label',(sample.label||'未命名样品')+'的操作');
      row.querySelectorAll('.lab-sample-quick-actions [data-id]').forEach(b=>{const label=(b.dataset.labAction==='sample-copy'?'复制样品 ':'删除样品 ')+(sample.label||'未命名样品');b.setAttribute('aria-label',label);b.title=label;});
    });
    stashDraft();return form.checkValidity();
  }
  function showCreationStep(step){
    const form=document.getElementById('labPlanForm'),currentStep=creationDraft.uiStep||0;
    saveForm();
    if(step>currentStep&&!['simulation','real'].includes(creationDraft.executionIntent)){error='请选择实验方法。';creationDraft.uiStep=0;render();return;}
    if(step>currentStep&&form&&!form.reportValidity())return;
    if(step===2){const issues=C.validate({...creationDraft,mode:undefined,executionIntent:undefined});if(issues.length){error=issues.join(' ');render();return;}}
    creationDraft.uiStep=step;stashDraft();error='';render();root.scrollTop=0;
    const heading=root.querySelector('h1');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});
  }
  function persistSamples(){stashDraft();}
  function download(content,name,type){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  function csv(r){const rows=r.samples.map(s=>C.result(r,s)),keys=Object.keys(rows[0]);const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return '\uFEFF'+[keys,...rows.map(row=>keys.map(k=>row[k]))].map(row=>row.map(cell).join(',')).join('\r\n');}
  root.addEventListener('submit',e=>{if(e.target.id==='labPlanForm'){
    e.preventDefault();if(!creating)return;
    if(saveForm()===false)return;
    if((creationDraft.uiStep||0)<2){showCreationStep((creationDraft.uiStep||0)+1);return;}
    if(!['simulation','real'].includes(creationDraft.executionIntent)){error='请选择实验方法。';creationDraft.uiStep=0;render();return;}
    try{const {p,r}=C.commitTask(creationDraft);clearDraft();creating=false;
      window.PVKExperimentBridge?.record(p,`任务已提交，${r.status==='queued'?'等待设备执行':'正在执行'}，配置已固定。`);
      navigate(p.id,r?'run':'config',true);root.scrollTop=0;window.PerovskiteDemo.toast(r.status==='queued'?'任务已进入队列':'任务已开始');
    }catch(err){error=err.message;render();}
  }});
  function selectCreationSample(row){
    if(row.dataset.sampleId===editingSample)return;
    saveForm();editingSample=row.dataset.sampleId;creationDraft.uiSampleId=editingSample;stashDraft();
    const list=root.querySelector('.lab-sample-list'),scrollTop=list.scrollTop;
    const template=document.createElement('template');template.innerHTML=sampleEditor(creationDraft);
    root.querySelector('.lab-sample-workspace').replaceWith(template.content.querySelector('.lab-sample-workspace'));
    root.querySelector('.lab-sample-list').scrollTop=scrollTop;
    root.querySelector('[data-sample-name]')?.focus({preventScroll:true});
    window.ExperimentPlatform?.updateContext();
  }
  function finishSampleRename(input,cancel=false){
    const original=input.dataset.originalName??input.defaultValue;
    input.value=cancel?original:input.value.trim()||original;
    input.dataset.originalName=input.value;saveForm();
  }
  root.addEventListener('click',e=>{
    const row=e.target.closest('.lab-sample-row');
    if(!creating||!row||e.target.closest('.lab-sample-quick-actions'))return;
    selectCreationSample(row);
  });
  root.addEventListener('focusin',e=>{
    const input=e.target.closest('[data-sample-name]');if(!creating||!input)return;
    input.dataset.originalName=input.value;
  });
  root.addEventListener('keydown',e=>{
    const input=e.target.closest('[data-sample-name]');if(!creating||!input)return;
    if(e.key==='Enter'){e.preventDefault();finishSampleRename(input);input.blur();}
    if(e.key==='Escape'){e.preventDefault();finishSampleRename(input,true);input.blur();}
  });
  root.addEventListener('focusout',e=>{
    const input=e.target.closest('[data-sample-name]');if(input)finishSampleRename(input);
    if(e.target.closest('#labPlanForm'))saveForm();
  });
  root.addEventListener('change',e=>{
    const {p,r}=current();
    if(e.target.closest('#labPlanForm'))saveForm();
    if(e.target.id==='labFilter'){filter=e.target.value;overview();}
    if(e.target.id==='labModeFilter'){modeFilter=e.target.value;overview();}
    if(e.target.id==='labRunSelect'){replay=null;p.selectedRun=e.target.value;selectedSample=null;selectedStep=null;C.save();render();}
    if(e.target.id==='labSampleSelect'){selectedSample=e.target.value;refreshLive();window.ExperimentPlatform?.updateContext();}
  });
  root.addEventListener('input',e=>{if(creating&&e.target.closest('#labPlanForm'))saveForm();if(e.target.id==='labSearch'){const pos=e.target.selectionStart;query=e.target.value;overview();const n=document.getElementById('labSearch');n.focus();n.setSelectionRange(pos,pos);}});
  root.addEventListener('keydown',e=>{if(e.target.matches('.lab-tab')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const vs=['config','run','results'],i=vs.indexOf(tab),n=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;navigate(selectedPlan,vs[n]);document.getElementById('labTab-'+vs[n]).focus();}});
  document.addEventListener('keydown',e=>{
    const trigger=e.target.closest('[data-lab-action="menu"]');
    if(trigger&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openMenu(trigger,e.key==='ArrowUp');return;}
    if(e.key==='Escape'){const detail=root.querySelector('.lab-provenance[open]');if(detail){detail.open=false;detail.querySelector('summary').focus();}}
    if(!menu?.contains(e.target))return;
    if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')e.preventDefault();closeMenu(true);return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();const items=[...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')],i=items.indexOf(e.target);
    items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowUp'?-1:1)+items.length)%items.length].focus();
  });
  document.addEventListener('pointerdown',e=>{
    if(menu&&!menu.contains(e.target)&&!menuTrigger?.contains(e.target))closeMenu();
    const detail=root.querySelector('.lab-provenance[open]');if(detail&&!detail.contains(e.target))detail.open=false;
  });
  window.addEventListener('resize',()=>closeMenu(true));
  document.addEventListener('scroll',e=>{if(menu&&!menu.contains(e.target))closeMenu(true);},true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-lab-action]')||e.target.closest('.lab-result-table tbody tr')?.querySelector('[data-lab-action="sample"]');if(!b||b.disabled||(!root.contains(b)&&!menu?.contains(b)))return;const action=b.dataset.labAction,{p,r}=current();
    if(action==='menu'){openMenu(b);return;}
    closeMenu(true);
    if(action==='replay'){toggleReplay(r);return;}
    if(action==='clone-task'){reuseConfiguration(p,r);return;}
    if(action==='review-pending'){reuseConfiguration(p,r,{review:true});return;}
    if(action==='create-step'){showCreationStep(Number(b.dataset.step));return;}
    if(action.startsWith('sample-')&&creating){
      const form=document.getElementById('labPlanForm');saveForm();
      if(action!=='sample-remove'&&form&&!form.reportValidity())return;
      p.samples ||= C.sampleDefinitions(p);
      const current=p.samples.find(s=>s.id===(b.dataset.id||editingSample))||p.samples[0];
      if(action==='sample-edit'){editingSample=b.dataset.id;if(creating){p.uiSampleId=editingSample;stashDraft();}}
      if(action==='sample-add'||action==='sample-copy'){const s=C.newSample(action==='sample-copy'?current:null);if(action==='sample-add')s.label=`样品 ${p.samples.length+1}`;p.samples.push(s);editingSample=s.id;persistSamples(p);}
      if(action==='sample-remove'&&p.samples.length>1){const index=p.samples.indexOf(current);p.samples.splice(index,1);if(current.id===editingSample)editingSample=p.samples[Math.min(index,p.samples.length-1)].id;persistSamples(p);}
      if(creating){p.uiSampleId=editingSample;stashDraft();}
      error='';render();
      const list=root.querySelector('.lab-sample-list'),row=list?.querySelector('[data-selected="true"]');
      if(list&&row)list.scrollTop+=Math.max(0,row.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom+4);
      row?.querySelector('[data-sample-name]')?.focus({preventScroll:true});return;
    }
    if(action==='delete-task'){
      const task=C.plan(b.dataset.id);if(!task)return;
      if(!window.confirm('删除任务“'+task.title+'”？任务将从任务列表移除，已有实验数据和对话记录会保留，可在数据中心查阅。'))return;
      try{C.deleteTask(task.id);window.PVKExperimentAgent.detachTask(task.id);if(selectedPlan===task.id)navigate();else overview();window.ExperimentPlatform.toast('任务已删除，已有实验数据已保留');}catch(e){window.ExperimentPlatform.toast(e.message);}return;
    }
    if(action==='clear-filters'){query='';filter='all';modeFilter='all';overview();}
    if(action==='new')beginCreation();
    if(action==='cancel-create'){clearDraft();history.replaceState(null,'','#experiments');window.PerovskiteDemo.showView('experiments',false);}
    if(action==='list')navigate();
    if(action==='open'){const q=C.plan(b.dataset.id),rr=C.latestRun(q.id);if(rr){q.selectedRun=rr.id;C.save();}selectedSample=null;selectedStep=null;navigate(q.id,rr?(['done','partial'].includes(rr.status)?'results':'run'):'config');}
    if(action==='tab')navigate(p.id,b.dataset.tab);window.ExperimentPlatform?.updateContext();
    if(action==='sample'){selectedSample=b.dataset.sample;window.ExperimentPlatform?.updateContext();if(tab==='results'){render();root.querySelector(`[data-sample="${selectedSample}"]`)?.focus({preventScroll:true});}else if(!W.editing(root)&&root.classList.contains('active')&&!creating&&selectedPlan&&root.dataset.runStatus!==(current().r?.status||''))render();else refreshLive();}
    if(action==='step'){selectedStep=Number(b.dataset.step);refreshLive();}
    if(action==='submit-device'){reuseConfiguration(p,r,{review:true});return;}

    if(action==='reset-view')scene?.reset();
    if(action==='reload-scene')render();
    if(action==='export-json'&&hasResults(r))download(JSON.stringify(C.payload(r),null,2),`${r.snapshot.title}-${r.mode}.json`,'application/json');
    if(action==='export-csv'&&hasResults(r))download(csv(r),`${r.snapshot.title}-${r.mode}.csv`,'text/csv;charset=utf-8');
    if(action==='discuss')window.PVKExperimentBridge?.discuss(p,r);
    if(action==='publish'){
      if(!r?.samples.some(s=>C.hasSampleResult(r,s))){window.PerovskiteDemo.toast('暂无完整结果可归档');return;}
      window.PVKExperimentBridge?.publish(p,r,csv(r));window.PerovskiteDemo.toast('已归档到结果资料，并保留数据来源');
    }
  });
  document.addEventListener('click',e=>{const b=e.target.closest('[data-open-experiment]');if(b){e.preventDefault();navigate(b.dataset.openExperiment,b.dataset.experimentTab||'config');}});
  const timer=setInterval(()=>{
    const finished=C.update();if(!creating&&selectedPlan)syncDownload(current().r);finished.forEach(r=>{const p=C.plan(r.planId);if(!r.notified){r.notified=true;window.PVKExperimentBridge?.record(p,`${runLabel(r)}已${r.status==='partial'?'部分完成':'完成'}，可查看逐样品结果与数据分析。`);}});if(finished.length){C.save();if(location.hash==='#workbench')window.ExperimentPlatform.sync();if(!W.editing(root)&&root.classList.contains('active')&&!creating&&(!selectedPlan||tab!=='config'&&finished.some(x=>x.id===current().r?.id)))render();}else if(!W.editing(root)&&root.classList.contains('active')&&!creating&&selectedPlan&&root.dataset.runStatus!==(current().r?.status||''))render();else refreshLive();
    if(root.classList.contains('active')&&tab==='results'){const {r}=current();if(r&&!R.manual(r)){const key=resultSignature(r);if(key!==root.dataset.resultStatus&&!menu&&!W.editing(root)){const selected=document.activeElement?.dataset.sample;render();if(selected)root.querySelector(`[data-sample="${selected}"]`)?.focus({preventScroll:true});}}}
  },250);
  window.addEventListener('pagehide',()=>{C.save();dispose();});
  window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
  window.PVKExperiments={navigate,route,context(){const {p,r}=current();if(!location.hash.startsWith('#experiments'))return {};return {taskId:p?.id||null,runId:r?.id||null,draft:creating?C.clone(creationDraft):null,sampleId:selectedSample||r?.samples?.[0]?.id||creationDraft?.uiSampleId||null,tab,creating, sampleName:(r?.samples||p?.samples||[]).find(s=>s.id===(selectedSample||r?.samples?.[0]?.id))?.label};},openData(runId,sampleId){const r=C.run(runId),p=C.plan(r.planId);p.selectedRun=runId;C.save();selectedPlan=p.id;selectedSample=sampleId;navigate(p.id,'results');},createFromAgent(draft,{review=false,preferredMode=null}={}){const issues=C.validateDevice({...draft,mode:undefined,executionIntent:undefined});if(issues.length){window.ExperimentPlatform.toast('无法采纳：'+issues.join('；'));return;}creationDraft=C.clone(draft);delete creationDraft.mode;delete creationDraft.executionIntent;creationDraft.unifiedCreation=true;if(['real','simulation'].includes(preferredMode))creationDraft.mode=creationDraft.executionIntent=preferredMode;editingSample=null;creationDraft.uiStep=review&&['simulation','real'].includes(preferredMode)?2:0;stashDraft();history.pushState(null,'','#experiments/new');window.PerovskiteDemo.showView('experiments',false);root.scrollTop=0;},createFromResearch(source){
    previousView=location.hash;previousScroll=document.querySelector('.chat-flow')?.scrollTop||0;
    beginCreation(source);return creationDraft;
  },card(planId){const p=C.plan(planId);if(!p)return '';const r=C.run(p.selectedRun);return `<div class="lab-message-card"><div><strong>${esc(p.title)}</strong><span class="lab-muted">${r?runLabel(r)+' · '+labels[r.status]:sampleList(p).length+' 个样品 · '+(intent(p)==='real'?'待执行':'未执行')}</span></div><button class="btn btn-ghost btn-sm" data-open-experiment="${p.id}" data-experiment-tab="${r?'run':'config'}">打开实验</button></div>`;},getReturn(){return {route:previousView,scroll:previousScroll};}};
  W.bind(root,current,()=>{render();window.ExperimentPlatform.updateContext();},id=>{selectedSample=id;render();window.ExperimentPlatform.updateContext();});
  if(location.hash.startsWith('#experiments'))route();
  if(location.hash.startsWith('#conversation'))window.PVKWorkbenchContext?.refreshMessages();
})();
