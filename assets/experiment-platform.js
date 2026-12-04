(function(){
  'use strict';
  // Preview cache versions belong on assets, not on the application address.
  const pageUrl=new URL(location.href);
  if(pageUrl.searchParams.has('v')){pageUrl.searchParams.delete('v');history.replaceState(history.state,'',pageUrl.pathname+pageUrl.search+pageUrl.hash);}
  const C=window.PVKExperimentCore,R=window.ExperimentRecords;
  const modelIcon=name=>`<svg class="ui-icon icon-default" data-icon="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${name==='view-reset'?'<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><circle cx="12" cy="12" r="3"/>':'<path d="m8 5 11 7-11 7z"/>'}</svg>`;
  const root=document.querySelector('[data-view-panel="experiments"]'),agent=document.getElementById('agentView'),pages={workbench:document.getElementById('workbenchView'),data:document.getElementById('recordsView')};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const origin=s=>({'preview-device':'设备回传（预览）','demo-calculation':'模拟计算','demo-fixture':'历史演示','manual-record':'人工记录','manual-measurement':'人工录入','imported-measurement':'导入实测文件'})[s]||'来源未确认';
  const labels={queued:'排队中',running:'执行中',paused:'已暂停',done:'已完成',partial:'部分完成',cancelled:'已取消',failed:'异常'};
  const status=p=>labels[C.latestRun(p.id)?.status]||'待执行';
  const date=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  let toastTimer,panelTrigger,context={},query='',source='all',selected=new Set(),labScene=null,sceneObserver=null,sceneLoading=null,labView='model',dataPage=0,dataPageSize=10,dataFitFrame=0,comparisonDialog=null,dataKey='';
  // Shared keyboard and dismissal behavior for creation and account commands.
  const toolbarMenus=[['createExperiment','createExperimentMenu'],['accountAvatar','accountMenu']].map(([trigger,panel])=>({trigger:document.getElementById(trigger),panel:document.getElementById(panel)}));
  function closeToolbarMenus(restore=false){
    toolbarMenus.forEach(({trigger,panel})=>{const wasOpen=!panel.hidden;if(panel.matches(':popover-open'))panel.hidePopover();panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(restore&&wasOpen)trigger.focus({preventScroll:true});});
  }
  function openToolbarMenu(entry,last=false){
    closeToolbarMenus();const {trigger,panel}=entry;panel.hidden=false;trigger.setAttribute('aria-expanded','true');window.REEDropdown.place(panel,trigger,'right');
    const items=[...panel.querySelectorAll('[role=menuitem]')];(last?items.at(-1):panel.querySelector('[aria-current="page"]')||items[0])?.focus();
  }
  toolbarMenus.forEach(entry=>{
    const {trigger,panel}=entry;
    trigger.addEventListener('click',()=>panel.hidden?openToolbarMenu(entry):closeToolbarMenus(true));
    trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openToolbarMenu(entry,e.key==='ArrowUp');}});
    panel.addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();
      const items=[...panel.querySelectorAll('[role=menuitem]')],index=items.indexOf(document.activeElement);
      items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
    });
    panel.addEventListener('click',e=>{const item=e.target.closest('[role=menuitem]');if(!item)return;const href=item.getAttribute('href');if(href?.startsWith('#')){e.preventDefault();location.hash=href;}closeToolbarMenus(true);});
  });
  document.addEventListener('pointerdown',e=>{if(!toolbarMenus.some(({trigger,panel})=>trigger.contains(e.target)||panel.contains(e.target)))closeToolbarMenus();});
  document.addEventListener('keydown',e=>{if(toolbarMenus.some(({panel})=>!panel.hidden)&&['Escape','Tab'].includes(e.key)){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}closeToolbarMenus(e.key==='Escape');}},true);
  window.addEventListener('resize',()=>closeToolbarMenus());
  document.querySelector('.xp-skip-link').addEventListener('click',e=>{e.preventDefault();document.getElementById('platformMain').focus();});
  function toast(text){const el=document.getElementById('platformToast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500);}
  const header=(title,actions='')=>`<header class="ui-page-header"><div class="ui-page-heading"><div class="ui-page-title"><h1>${title}</h1></div>${actions}</div></header>`;
  function taskRows(items){return items.map(({p,issue})=>{const r=C.latestRun(p.id);return `<a class="xp-task-row" data-task-id="${p.id}" data-needs-attention="${!!issue}" href="#experiments/${p.id}/${issue?.tab||(r?'run':'config')}"><div><strong title="${esc(p.title)}">${esc(p.title)}</strong><span class="lab-muted">${(p.executionIntent||p.mode)==='real'?'湿试验':'模拟'} · ${C.sampleDefinitions(r?.snapshot||p).length} 个样品</span></div><span class="lab-badge" title="${esc(issue?.reason||status(p))}" ${issue?'data-state="paused"':''}>${issue?'待处理':status(p)}</span></a>`;}).join('');}
  function pendingIssue(p){
    const r=C.latestRun(p.id);
    if(!r){
      if((p.executionIntent||p.mode)!=='real')return null;
      const readiness=window.ExperimentReadiness.assess(p);
      const issues=[...readiness.capacityIssues,...readiness.issues];
      return issues.length?{p,reason:issues.join('；'),action:'核对执行准备',tab:'run'}:null;
    }
    if(r.status==='queued')return r.blockedReason?{p,reason:r.blockedReason,tab:'run'}:null;
    if(!['running','paused'].includes(r.status))return null;
    const failed=r.samples.filter(s=>C.sampleState(r,s).status==='failed');
    if(r.status==='paused')return {p,reason:`任务已暂停${failed.length?' · '+failed.length+' 个样品已中止':''}`,action:'查看执行记录',tab:'run'};
    return failed.length?{p,reason:`${failed.length} 个样品已中止${R.manual(r)&&failed[0].failureReason?'：'+failed[0].failureReason:'，请核对其余样品与执行记录'}`,action:'查看执行记录',tab:'run'}:null;
  }
  function disposeLabScene(){sceneObserver?.disconnect();sceneObserver=null;labScene?.dispose();labScene=null;}
  function loadLabScene(){
    if(window.PVKLabScene?.modelVariants?.includes('interior'))return Promise.resolve();
    if(sceneLoading)return sceneLoading;
    sceneLoading=new Promise((resolve,reject)=>{
      let script=document.querySelector('script[data-lab-scene]');
      if(script){script.remove();script=null;}
      const failed=()=>{script.remove();sceneLoading=null;reject(Error('设备模型加载失败'));};
      script=document.createElement('script');script.dataset.labScene='true';script.src='./assets/vendor/lab-scene.js?v=20261204-left-upper-view1';
      script.addEventListener('load',()=>{if(window.PVKLabScene?.modelVariants?.includes('interior'))resolve();else failed();},{once:true});script.addEventListener('error',failed,{once:true});document.body.append(script);
    });
    return sceneLoading;
  }
  async function mountDeviceModel(host,{isActive=()=>host.isConnected,onReady,onError}={}){
    await loadLabScene();if(!isActive())return null;
    const model=window.PVKLabScene.mount(host,{showCAD:true,modelVariant:'interior',onReady(){if(isActive()){host.dataset.ready='true';onReady?.();}},onError});
    model.setMotion(false);
    host.querySelector('canvas')?.setAttribute('aria-label','实验室设备内部结构三维模型，可拖动旋转、滚轮缩放');
    return model;
  }
  const activeLabHost=host=>host?.isConnected&&!pages.workbench.hidden&&labView==='model'&&host===pages.workbench.querySelector('.xp-lab-model');
  async function mountLabScene(host){
    if(!activeLabHost(host)||host.dataset.loading==='true')return;
    host.dataset.loading='true';
    const message=host.querySelector('[data-lab-model-status]');
    const failed=()=>{if(!activeLabHost(host))return;labScene?.dispose();labScene=null;host.setAttribute('aria-busy','false');host.dataset.loading='false';message.hidden=false;message.innerHTML='设备模型暂不可用<button class="btn btn-ghost btn-sm" type="button" data-lab-model-retry>重新加载</button>';};
    try{
      labScene=await mountDeviceModel(host,{isActive:()=>activeLabHost(host),onReady(){message.hidden=true;},onError:failed});
    }catch{failed();}
  }
  function workbench(){
    disposeLabScene();
    const recent=[...C.state.plans].sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0)).slice(0,5).map(p=>({p,issue:pendingIssue(p)}));
    pages.workbench.innerHTML=`<div class="lab-page xp-workbench-page">
      <section class="xp-workbench-entry" aria-label="开始实验"><div class="xp-design-entry"><h2>设计实验方案</h2><span class="lab-badge xp-entry-tag">实验 Agent</span><p>描述实验目标，生成样品配方与工艺参数。</p><button class="btn btn-sm" type="button" data-agent-panel="open" aria-controls="agentView" aria-expanded="false">开始设计</button></div><nav class="xp-create-cards" aria-label="新建实验"><a class="lab-intent-card" href="#experiments/new/real"><span class="xp-create-copy"><strong>新建湿试验</strong><span class="lab-muted">配置样品与工艺，提交设备执行。</span></span><span class="xp-create-icon" aria-hidden="true">${window.REEVisuals.icon('plus')}</span></a><a class="lab-intent-card" href="#experiments/new/simulation"><span class="xp-create-copy"><strong>新建模拟实验</strong><span class="lab-muted">配置样品与工艺，运行模拟计算。</span></span><span class="xp-create-icon" aria-hidden="true">${window.REEVisuals.icon('plus')}</span></a></nav></section>
      <div class="xp-dashboard"><section class="xp-laboratory" aria-label="实验室概况"><div class="lab-card-head ui-section-head"><h2>实验室</h2><div class="lab-inline"><div class="xp-lab-view-switch" id="labViewPicker" role="group" aria-label="实验室视图">${[['model','设备模型'],['live','实时画面']].map(([value,label])=>`<button type="button" data-lab-view="${value}" aria-pressed="${labView===value}">${label}</button>`).join('')}</div></div></div><div class="xp-lab-model" aria-busy="${labView==='model'}"><button class="icon-btn" type="button" data-lab-model-reset ${labView==='live'?'hidden':''} aria-label="回到默认视角" title="回到默认视角">${modelIcon('view-reset')}</button><div class="xp-lab-model-status" data-lab-model-status role="status">${labView==='model'?'正在加载设备模型…':'<strong>实时画面未接入</strong><span>连接实验室摄像头后在此查看</span>'}</div></div>${window.ExperimentReadiness.overview()}</section>
      <aside class="xp-task-queues" aria-label="设备状态与最近实验">${window.ExperimentReadiness.deviceOverview()}<section class="xp-recent-tasks" aria-label="最近实验任务"><div class="lab-card-head ui-section-head"><h2>最近实验</h2><a class="lab-link" href="#experiments">全部任务</a></div><div class="xp-task-list">${recent.length?taskRows(recent):'<p class="xp-empty-inline lab-muted">暂无实验任务</p>'}</div></section></aside></div></div>`;
    const host=pages.workbench.querySelector('.xp-lab-model');
    if(labView!=='model')return;
    sceneObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){sceneObserver?.disconnect();sceneObserver=null;mountLabScene(host);}},{root:pages.workbench,rootMargin:'100px'});sceneObserver.observe(host);
  }
  function dataView(fit=true){const all=R.data(),rows=all.filter(x=>(source==='all'||x.source===source)&&`${C.plan(x.run.planId)?.title} ${x.sample.label} ${x.measurement.sourceNote||''}`.toLowerCase().includes(query.toLowerCase())),chosen=all.filter(x=>selected.has(x.id));const pageCount=Math.max(1,Math.ceil(rows.length/dataPageSize));dataPage=Math.min(dataPage,pageCount-1);const offset=dataPage*dataPageSize,pageRows=rows.slice(offset,offset+dataPageSize);pages.data.innerHTML=`<div class="lab-page xp-data-page">${header('数据中心',`<div class="ui-page-actions xp-list-filters"><label class="ui-section-search"><span class="sr-only">搜索数据</span><input class="lab-input" id="dataSearch" type="search" value="${esc(query)}" placeholder="搜索任务、样品或数据来源"></label><select class="lab-select" id="dataSource" aria-label="数据来源"><option value="all">全部来源</option>${[...new Set(all.map(x=>x.source))].map(s=>`<option value="${s}" ${source===s?'selected':''}>${origin(s)}</option>`).join('')}</select><div class="xp-compare-actions" role="group" aria-label="样品对照操作"><button type="button" class="btn btn-sm" data-compare-open aria-haspopup="dialog" ${chosen.length<2?'disabled title="请至少选择两条记录"':''}>样品对照${chosen.length?`（${chosen.length}）`:''}</button>${chosen.length?'<button type="button" class="btn btn-ghost btn-sm" data-compare-clear>清空选择</button>':''}</div></div>`)}<section class="xp-data-surface" aria-label="实验数据"><div class="lab-table-wrap xp-data-table-wrap"><table class="tbl lab-table xp-data-table" id="dataRecordsTable"><thead><tr><th scope="col" aria-label="选择对照样品"></th><th>样品</th><th>实验任务</th><th>数据来源</th><th>测量 / 生成时间</th><th>峰位 / nm</th><th>PL / a.u.</th><th scope="col" aria-label="查看任务记录"></th></tr></thead><tbody>${pageRows.map(x=>`<tr><td><input type="checkbox" data-compare-record="${x.id}" aria-label="选择 ${esc(x.sample.label)} 对照" ${selected.has(x.id)?'checked':''}></td><td title="${esc(x.sample.label)}">${esc(x.sample.label)}</td><td title="${esc(C.plan(x.run.planId)?.title)}">${esc(C.plan(x.run.planId)?.title)}</td><td>${origin(x.source)}${x.measurement.sourceNote?`<span class="lab-muted">${esc(x.measurement.sourceNote)}</span>`:''}</td><td>${date(x.at)}</td><td>${x.measurement.peak_nm??'—'}</td><td>${x.measurement.pl_au??'—'}</td><td><button class="lab-link" data-open-data="${x.id}">查看记录</button></td></tr>`).join('')||'<tr><td colspan="8">暂无匹配数据。表征记录保存后会自动出现在这里。</td></tr>'}</tbody></table></div><footer class="ui-pagination-foot xp-data-pagination"><span class="lab-muted" role="status">共 ${rows.length} 条</span><nav class="ui-pagination" aria-label="数据分页" tabindex="-1"><button type="button" class="ui-page-button" data-data-page="${dataPage-1}" ${dataPage===0?'disabled':''} data-page-direction="-1" aria-label="上一页">${window.REEVisuals.icon('chevron-left')}</button><span class="lab-muted" aria-live="polite" aria-label="第 ${dataPage+1} 页，共 ${pageCount} 页">${dataPage+1} / ${pageCount}</span><button type="button" class="ui-page-button" data-data-page="${dataPage+1}" ${dataPage>=pageCount-1?'disabled':''} data-page-direction="1" aria-label="下一页">${window.REEVisuals.icon('chevron-right')}</button></nav></footer></section></div>`;if(fit)fitDataPage();}
  function closeComparison(){comparisonDialog?.close();}
  function comparisonParameters(x){
    if(C.isDevicePlan(x.run.snapshot))return C.deviceConditions(x.sample.parameters).map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
    const q=x.sample.parameters;return [['Cs 比例',x.sample.cs+'%'],['前驱液',q.concentration+' mol/L · '+q.volume+' μL'],['旋涂',q.rpm+' rpm · '+q.spinSeconds+' s'],['退火',q.temperature+' °C · '+q.annealSeconds+' s'],['激发波长',(x.measurement.excitation_nm??'未记录')+' nm']].map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('');
  }
  function openComparison(){
    const chosen=R.data().filter(x=>selected.has(x.id));if(chosen.length<2)return;
    if(comparisonDialog?.open)return;
    const trigger=pages.data.querySelector('[data-compare-open]');
    const dialog=document.createElement('dialog');comparisonDialog=dialog;
    dialog.className='ui-dialog ui-dialog-size-wide xp-comparison-dialog';dialog.setAttribute('aria-labelledby','comparisonTitle');
    dialog.innerHTML=`<header class="ui-dialog-header"><h2 class="ui-dialog-title" id="comparisonTitle">样品对照</h2><button type="button" class="ui-dialog-close" data-compare-close aria-label="关闭样品对照" autofocus>${window.REEVisuals.icon('close')}</button></header><div class="ui-dialog-body"><div class="lab-table-wrap"><table class="tbl lab-table xp-comparison-table"><thead><tr><th>样品</th><th>实验任务</th><th>来源</th><th>样品配置</th><th>峰位 / nm</th><th>PL / a.u.</th></tr></thead><tbody>${chosen.map(x=>`<tr><td title="${esc(x.sample.label)}">${esc(x.sample.label)}</td><td title="${esc(C.plan(x.run.planId)?.title)}">${esc(C.plan(x.run.planId)?.title)}</td><td>${origin(x.source)}</td><td><dl class="lab-facts xp-comparison-parameters">${comparisonParameters(x)}</dl></td><td>${x.measurement.peak_nm??'—'}</td><td>${x.measurement.pl_au??'—'}</td></tr>`).join('')}</tbody></table></div></div>`;
    dialog.querySelector('[data-compare-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    dialog.addEventListener('close',()=>{dialog.remove();if(comparisonDialog===dialog)comparisonDialog=null;if(!pages.data.hidden)(trigger.isConnected?trigger:pages.data.querySelector('[data-compare-open]'))?.focus({preventScroll:true});},{once:true});
    document.body.append(dialog);dialog.showModal();
  }
  pages.data.addEventListener('click',e=>{if(e.target.closest('[data-compare-open]'))openComparison();if(e.target.closest('[data-compare-clear]')){selected.clear();dataView();pages.data.querySelector('#dataSearch')?.focus({preventScroll:true});}});
  // Measure available height and shared table metrics; this adds no viewport tier.
  function fitDataPage(){
    if(pages.data.hidden)return;
    const page=pages.data.querySelector('.xp-data-page'),table=page?.querySelector('.xp-data-table'),footer=page?.querySelector('.xp-data-pagination');
    if(!table||!footer)return;
    const row=table.querySelector('tbody tr'),head=table.tHead.getBoundingClientRect().height;
    const rowHeight=row?.getBoundingClientRect().height||head;
    if(!rowHeight)return;
    const wrap=table.parentElement,scrollbar=Math.max(0,wrap.offsetHeight-wrap.clientHeight);
    const top=wrap.getBoundingClientRect().top-pages.data.getBoundingClientRect().top+pages.data.scrollTop;
    const bottom=parseFloat(getComputedStyle(page).paddingBottom)||0;
    const footerStyle=getComputedStyle(footer),footerHeight=footer.getBoundingClientRect().height+(parseFloat(footerStyle.marginTop)||0)+(parseFloat(footerStyle.marginBottom)||0);
    const style=getComputedStyle(page),minimum=Number(style.getPropertyValue('--xp-data-page-min')),step=Number(style.getPropertyValue('--xp-data-page-step'));
    const fits=Math.floor((pages.data.clientHeight-top-head-footerHeight-bottom-scrollbar-2)/rowHeight);
    const size=Math.max(minimum,Math.floor(fits/step)*step);
    if(size!==dataPageSize){const first=dataPage*dataPageSize;dataPageSize=size;dataPage=Math.floor(first/size);dataView(false);}
  }
  new ResizeObserver(()=>{cancelAnimationFrame(dataFitFrame);dataFitFrame=requestAnimationFrame(fitDataPage);}).observe(pages.data);
  document.fonts?.ready.then(()=>fitDataPage());
  pages.data.addEventListener('click',e=>{const button=e.target.closest('[data-data-page]');if(!button||button.disabled)return;dataPage=Number(button.dataset.dataPage);dataView();pages.data.scrollTop=0;const next=pages.data.querySelector(`[data-data-page="${dataPage+Number(button.dataset.pageDirection)}"]`);(next&&!next.disabled?next:pages.data.querySelector('.xp-data-pagination nav')).focus({preventScroll:true});});
  pages.workbench.addEventListener('click',e=>{const button=e.target.closest('[data-lab-view]');if(!button||button.dataset.labView===labView)return;labView=button.dataset.labView;workbench();pages.workbench.querySelector(`[data-lab-view="${labView}"]`).focus({preventScroll:true});});
  let deviceKey='';
  setInterval(()=>{
    const next=JSON.stringify([window.ExperimentRuntime.status(),C.state.runs.map(r=>[r.id,r.status,r.blockedReason])]);
    if(next!==deviceKey){deviceKey=next;if(!pages.workbench.hidden){const d=pages.workbench.querySelector('.xp-device-overview'),s=pages.workbench.querySelector('.xp-readiness'),list=pages.workbench.querySelector('.xp-task-list');if(d){const helpOpen=d.querySelector('details')?.open;d.outerHTML=window.ExperimentReadiness.deviceOverview();if(helpOpen)pages.workbench.querySelector('.xp-device-info').open=true;}if(s)s.outerHTML=window.ExperimentReadiness.overview();if(list){const recent=[...C.state.plans].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5).map(p=>({p,issue:pendingIssue(p)}));list.innerHTML=recent.length?taskRows(recent):'<p class="lab-muted">暂无实验任务</p>';}}}
    if(!pages.data.hidden){const nextData=JSON.stringify(R.data().map(x=>[x.id,x.at]));if(nextData!==dataKey){dataKey=nextData;const focused=document.activeElement,selector=focused?.id?'#'+CSS.escape(focused.id):null,start=focused?.selectionStart,end=focused?.selectionEnd;dataView();const restored=selector&&pages.data.querySelector(selector);if(restored){restored.focus({preventScroll:true});if(start!=null&&typeof restored.setSelectionRange==='function')restored.setSelectionRange(start,end);}}}
  },1000);
  function sync(){if(location.hash!=='#data'&&location.hash!=='#records')closeComparison();let hash=location.hash||'#workbench';if(hash==='#resources'){history.replaceState(null,'','#workbench');hash='#workbench';}if(hash==='#records'){history.replaceState(null,'','#data');hash='#data';}if(hash==='#agent'){history.replaceState(null,'','#workbench');hash='#workbench';setTimeout(()=>openAgent(),0);}const section=hash.startsWith('#experiments')?'experiments':hash==='#data'?'data':'workbench';root.classList.toggle('active',section==='experiments');root.hidden=section!=='experiments';Object.entries(pages).forEach(([k,el])=>el.hidden=k!==section);document.querySelectorAll('[data-platform-nav]').forEach(a=>{if(a.dataset.platformNav===section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});if(section==='workbench')workbench();else disposeLabScene();if(section==='data')dataView();if(section!=='experiments')document.title=({workbench:'工作台',data:'数据中心'})[section]+' · 实验平台';updateContext();}
  function navigate(hash){if(location.hash===hash){sync();window.PVKExperiments?.route();}else location.hash=hash;}
  function updateContext(){context=window.PVKExperiments?.context?.()||{};if(!agent.hidden){const current=window.PVKExperimentAgent?.getContext?.();if(current?.taskId!==context.taskId||current?.sampleId!==context.sampleId||current?.tab!==context.tab)window.PVKExperimentAgent?.setContext(context);}}
  function openAgent(p){closeToolbarMenus();panelTrigger=document.activeElement;context=window.PVKExperiments?.context?.()||{};if(p)context.taskId=p.id;agent.hidden=false;window.PVKExperimentAgent.setContext(context,true);document.querySelectorAll('[data-agent-panel="open"]').forEach(b=>b.setAttribute('aria-expanded','true'));agent.querySelector('#agentInput')?.focus();}
  function closeAgent(){window.PVKExperimentAgent.closeHistoryMenu();agent.hidden=true;agent.classList.remove('is-expanded','is-history-open');document.querySelectorAll('[data-agent-panel="open"]').forEach(b=>b.setAttribute('aria-expanded','false'));panelTrigger?.focus({preventScroll:true});}
  document.addEventListener('click',async e=>{if(e.target.closest('[data-lab-model-reset]'))labScene?.reset();if(e.target.closest('[data-lab-model-retry]')){const host=e.target.closest('.xp-lab-model');host.querySelector('[data-lab-model-status]').textContent='正在加载设备模型…';host.setAttribute('aria-busy','true');mountLabScene(host);}const p=e.target.closest('[data-agent-panel]');if(p){if(p.dataset.agentPanel==='open')openAgent();if(p.dataset.agentPanel==='close')closeAgent();if(p.dataset.agentPanel==='expand'){agent.classList.toggle('is-expanded');window.PVKExperimentAgent.syncControls();}}const d=e.target.closest('[data-open-data]');if(d&&pages.data.contains(d)){const row=R.data().find(x=>x.id===d.dataset.openData);if(row)window.PVKExperiments.openData(row.run.id,row.sample.id);}const h=e.target.closest('[data-download-record]');if(h){const file=window.PVKExperimentAgent.files().find(f=>f.id===h.dataset.downloadRecord),url=URL.createObjectURL(new Blob([file.content],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}});
  pages.data.addEventListener('change',e=>{if(e.target.id==='dataSource'){source=e.target.value;dataPage=0;pages.data.scrollTop=0;dataView();pages.data.querySelector('#dataSource').focus({preventScroll:true});}if(e.target.dataset.compareRecord){if(e.target.checked)selected.add(e.target.dataset.compareRecord);else selected.delete(e.target.dataset.compareRecord);const id=e.target.dataset.compareRecord;dataView();pages.data.querySelector(`[data-compare-record="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}});
  pages.data.addEventListener('input',e=>{if(e.target.id==='dataSearch'){const pos=e.target.selectionStart;query=e.target.value;dataPage=0;pages.data.scrollTop=0;dataView();const n=document.getElementById('dataSearch');n.focus();n.setSelectionRange(pos,pos);}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!agent.hidden){e.preventDefault();closeAgent();}});
  window.ExperimentPlatform={navigate,toast,sync,openAgent,closeAgent,updateContext,mountDeviceModel,modelIcon};window.PerovskiteDemo={toast,showView(){sync();window.PVKExperiments?.route();}};
  window.PVKExperimentBridge={record:(p,t)=>window.PVKExperimentAgent.record(p,t),discuss:p=>openAgent(p),publish:(p,r,c)=>window.PVKExperimentAgent.publish(p,r,c)};
  document.querySelectorAll('[data-xp-icon]').forEach(el=>el.innerHTML=window.REEVisuals.icon(el.dataset.xpIcon));window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);if(!location.hash)history.replaceState(null,'','#workbench');sync();
})();
