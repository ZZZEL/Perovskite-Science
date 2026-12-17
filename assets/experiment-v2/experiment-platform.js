(function(){
  'use strict';
  // Preview cache versions belong on assets, not on the application address.
  const pageUrl=new URL(location.href);
  if(pageUrl.searchParams.has('v')){pageUrl.searchParams.delete('v');history.replaceState(history.state,'',pageUrl.pathname+pageUrl.search+pageUrl.hash);}
  const C=window.PVKExperimentCore,R=window.ExperimentRecords,comparisonLimit=4;
  const modelIcon=name=>`<svg class="ui-icon icon-default" data-icon="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${name==='view-reset'?'<path d="M10 14V3m0 11 10 4m-10-4-7 6M8 5l2-2 2 2m6 10 2 3-3 1M3 17v3h3"/><g fill="currentColor" stroke="none" font-family="Arial,sans-serif" font-size="5"><text x="13" y="6">Z</text><text x="19" y="14">X</text><text x="1" y="14">Y</text></g>':name==='pause'?'<path d="M9 5v14M15 5v14"/>':'<path d="m8 5 11 7-11 7z"/>'}</svg>`;
  const root=document.querySelector('[data-view-panel="experiments"]'),agent=document.getElementById('agentView'),pages={workbench:document.getElementById('workbenchView'),data:document.getElementById('recordsView'),agent:document.getElementById('agentView')};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const experimentType=run=>{const mode=run.mode||run.snapshot?.executionIntent||run.snapshot?.mode;return {key:mode,label:mode==='real'?'湿试验':mode==='simulation'?'模拟实验':'—'};};
  const labels={queued:'排队中',running:'进行中',paused:'已暂停',done:'已完成',partial:'部分完成',cancelled:'已取消',failed:'异常'};
  const status=p=>labels[C.latestRun(p.id)?.status]||'待开始';
  const date=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  let toastTimer,context={},query='',source='all',selected=new Set(),labScene=null,sceneObserver=null,sceneLoading=null,sceneMetadata=null,labView='model',dataPage=0,dataPageSize=10,dataFitFrame=0,comparisonDialog=null,dataKey='';
  // Shared keyboard and dismissal behavior for creation and account commands.
  const toolbarMenus=[['accountAvatar','accountMenu']].map(([triggerId,panel])=>({triggerId,get trigger(){return document.getElementById(triggerId);},panel:document.getElementById(panel)}));
  function closeToolbarMenus(restore=false){
    toolbarMenus.forEach(({trigger,panel})=>{const wasOpen=!panel.hidden;if(panel.matches(':popover-open'))panel.hidePopover();panel.hidden=true;trigger?.setAttribute('aria-expanded','false');if(restore&&wasOpen)trigger?.focus({preventScroll:true});});
  }
  function openToolbarMenu(entry,last=false){
    closeToolbarMenus();const {trigger,panel}=entry;panel.hidden=false;trigger.setAttribute('aria-expanded','true');window.REEDropdown.place(panel,trigger,entry.triggerId==='accountAvatar'?'right':undefined);
    const items=[...panel.querySelectorAll('[role=menuitem]')];(last?items.at(-1):panel.querySelector('[aria-current="page"]')||items[0])?.focus();
  }
  toolbarMenus.forEach(entry=>{
    const {panel}=entry;
    panel.addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();
      const items=[...panel.querySelectorAll('[role=menuitem]')],index=items.indexOf(document.activeElement);
      items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
    });
    panel.addEventListener('click',e=>{const item=e.target.closest('[role=menuitem]');if(!item)return;const href=item.getAttribute('href');if(href?.startsWith('#')){e.preventDefault();location.hash=href;}closeToolbarMenus(true);});
  });
  document.addEventListener('click',e=>{const entry=toolbarMenus.find(({trigger})=>trigger?.contains(e.target));if(entry)entry.panel.hidden?openToolbarMenu(entry):closeToolbarMenus(true);});
  document.addEventListener('keydown',e=>{const entry=toolbarMenus.find(({trigger})=>trigger?.contains(e.target));if(entry&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openToolbarMenu(entry,e.key==='ArrowUp');}});
  document.addEventListener('pointerdown',e=>{if(!toolbarMenus.some(({trigger,panel})=>trigger?.contains(e.target)||panel.contains(e.target)))closeToolbarMenus();});
  document.addEventListener('keydown',e=>{if(toolbarMenus.some(({panel})=>!panel.hidden)&&['Escape','Tab'].includes(e.key)){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}closeToolbarMenus(e.key==='Escape');}},true);
  window.addEventListener('resize',()=>closeToolbarMenus());
  document.querySelector('.xp-skip-link').addEventListener('click',e=>{e.preventDefault();document.getElementById('platformMain').focus();});
  function toast(text){const el=document.getElementById('platformToast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500);}
  const header=(title,actions='')=>`<header class="ui-page-header"><div class="ui-page-heading"><div class="ui-page-title"><h1>${title}</h1></div>${actions}</div></header>`;
  function taskRows(items){return items.map(({p,issue})=>{const r=C.latestRun(p.id);return `<a class="xp-task-row" data-task-id="${p.id}" data-needs-attention="${!!issue}" href="#experiments/${p.id}/${issue?.tab||(r?'run':'config')}"><span class="xp-home-task-icon" aria-hidden="true">${window.REEVisuals.icon((p.executionIntent||p.mode)==='real'?'flask':'cpu')}</span><div class="xp-task-copy"><strong title="${esc(p.title)}">${esc(p.title)}</strong><span class="lab-muted">${(p.executionIntent||p.mode)==='real'?'湿实验':'模拟实验'} · ${C.sampleDefinitions(r?.snapshot||p).length} 个样品</span></div><span class="lab-badge" title="${esc(issue?.reason||status(p))}" data-state="${issue?'paused':r?.status||'pending'}">${issue?'待处理':status(p)}</span></a>`;}).join('');}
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
    if(window.PVKExperimentScene?.modelVariants?.includes('interior'))return Promise.resolve();
    if(sceneLoading)return sceneLoading;
    sceneLoading=new Promise((resolve,reject)=>{
      let script=document.querySelector('script[data-lab-scene]');
      if(script){script.remove();script=null;}
      const failed=()=>{script.remove();sceneLoading=null;reject(Error('设备模型加载失败'));};
      script=document.createElement('script');script.dataset.labScene='true';script.src='./assets/vendor/experiment-scene.js?v=20261208-platefix1';
      script.addEventListener('load',()=>{if(window.PVKExperimentScene?.modelVariants?.includes('interior'))resolve();else failed();},{once:true});script.addEventListener('error',failed,{once:true});document.body.append(script);
    });
    return sceneLoading;
  }
  async function mountDeviceModel(host,{isActive=()=>host.isConnected,getRun=()=>null,onReady,onError}={}){
    if(!sceneMetadata)sceneMetadata=fetch('./assets/lab-model/experiment-interior.json?v=assemblies2').then(r=>{if(!r.ok)throw Error('设备模型映射加载失败');return r.json();}).catch(e=>{sceneMetadata=null;throw e;});
    const [,metadata]=await Promise.all([loadLabScene(),sceneMetadata]);if(!isActive())return null;
    let driver=null,disposed=false;
    const model=window.PVKExperimentScene.mount(host,{showCAD:true,modelVariant:'interior',onReady(){if(!disposed&&isActive()){try{driver=window.ExperimentScene.bind(model,host,{getRun,isActive,metadata});host.dataset.ready='true';onReady?.();}catch(e){onError?.(e);}}},onError});
    const dispose=model.dispose.bind(model),reset=model.reset.bind(model);
    model.dispose=()=>{disposed=true;driver?.dispose();dispose();};
    model.reset=()=>{reset();driver?.refresh();};
    model.refresh=()=>driver?.refresh();
    model.setMotion(false);
    host.querySelector('canvas')?.setAttribute('aria-label','实验室设备内部结构三维模型，可拖动旋转、滚轮缩放');
    return model;
  }
  const currentLabHost=host=>host?.isConnected&&!pages.workbench.hidden&&host===pages.workbench.querySelector('.xp-lab-model');
  const activeLabHost=host=>currentLabHost(host)&&labView==='model';
  async function mountLabScene(host){
    if(!activeLabHost(host)||host.dataset.loading==='true')return;
    host.dataset.loading='true';
    const message=host.querySelector('[data-lab-model-status]');
    const failed=()=>{if(!currentLabHost(host))return;labScene?.dispose();labScene=null;host.setAttribute('aria-busy','false');host.dataset.loading='false';message.hidden=false;message.innerHTML='设备模型暂不可用<button class="btn btn-ghost btn-sm" type="button" data-lab-model-retry>重新加载</button>';};
    try{
      labScene=await mountDeviceModel(host,{isActive:()=>currentLabHost(host),getRun:()=>window.ExperimentScene.selectRun(),onReady(){message.hidden=true;host.setAttribute('aria-busy','false');},onError:failed});
    }catch{failed();}
  }
  const recentTasks=()=>[...C.state.plans].sort((a,b)=>{
    const updated=p=>Math.max(p.updatedAt||0,p.createdAt||0,...C.state.runs.filter(r=>r.planId===p.id).map(r=>r.finishedAt||r.startedAt||r.createdAt||0));
    return updated(b)-updated(a);
  }).slice(0,5).map(p=>({p,issue:pendingIssue(p)}));
  const emptyRecent=()=>'<div class="xp-v2-empty"><span aria-hidden="true">'+window.REEVisuals.icon('book')+'</span><strong>还没有实验任务</strong><p>通过对话生成方案，或直接创建实验。</p></div>';
  function workbench(){
    disposeLabScene();
    const recent=recentTasks();
    pages.workbench.innerHTML=`<div class="lab-page xp-workbench-page">
      <section class="xp-v2-entry-grid" aria-label="开始实验">
        <article class="xp-v2-entry xp-v2-agent-entry" aria-labelledby="workbenchDesignTitle">
          <div class="xp-v2-entry-heading"><span class="xp-v2-entry-icon" aria-hidden="true">${window.REEVisuals.icon('chat')}</span><h2 id="workbenchDesignTitle">设计实验方案</h2><span class="xp-v2-agent-label">天工实验智能体</span></div>
          <p>输入配方、样品数与工艺要求，生成逐样品的实验方案。</p>
          <div class="xp-v2-entry-actions"><button class="btn btn-sm" type="button" data-agent-action="new">新建对话 ${window.REEVisuals.icon('arrow')}</button></div>
        </article>
        <article class="xp-v2-entry xp-v2-manual-entry" aria-labelledby="workbenchCreateTitle">
          <div class="xp-v2-entry-heading"><span class="xp-v2-entry-icon" aria-hidden="true">${window.REEVisuals.icon('flask')}</span><h2 id="workbenchCreateTitle">创建实验配置</h2></div>
          <p>已有完整方案，直接填写任务配置。</p>
          <div class="xp-v2-entry-actions"><button class="btn btn-ghost btn-sm" type="button" data-new-experiment>新建实验</button></div>
        </article>
      </section>
      <div class="xp-v2-home-grid">
        <section class="xp-laboratory" aria-label="实验室"><div class="lab-card-head ui-section-head xp-module-head"><h2>实验室</h2><div class="xp-lab-view-switch" id="labViewPicker" role="group" aria-label="实验室视图">${[['model','设备模型','labModelView'],['live','实时画面','labLiveView']].map(([value,label,panel])=>`<button type="button" data-lab-view="${value}" aria-pressed="${labView===value}" aria-controls="${panel}">${label}</button>`).join('')}</div></div><div class="xp-lab-model" id="labModelView" aria-label="设备模型" aria-busy="true" ${labView==='model'?'':'hidden'}><button class="icon-btn" type="button" data-lab-model-reset aria-label="回到默认视角" title="回到默认视角">${modelIcon('view-reset')}</button><div class="xp-lab-model-status" data-lab-model-status role="status">正在加载设备模型…</div></div><div class="xp-lab-live" id="labLiveView" aria-label="实时画面" ${labView==='live'?'':'hidden'}><div class="xp-lab-model-status" role="status"><strong>暂无实时画面</strong><span>连接实验室摄像头后在此查看</span></div></div></section>
        <aside class="xp-v2-home-side" aria-label="实验引导与最近任务">
          <section class="xp-v2-guide"><div class="lab-card-head ui-section-head xp-module-head"><h2>实验步骤</h2></div><ol><li><span>01</span><div><strong>准备方案</strong><p>生成或填写方案</p></div></li><li><span>02</span><div><strong>核对配置</strong><p>确认样品与工艺</p></div></li><li><span>03</span><div><strong>发起实验</strong><p>执行并回看方案</p></div></li></ol></section>
          <section class="xp-recent-tasks" aria-label="最近实验任务"><div class="lab-card-head ui-section-head xp-module-head"><h2>最近任务</h2><a class="lab-link" href="#experiments">查看全部</a></div><div class="xp-task-list">${recent.length?taskRows(recent):emptyRecent()}</div></section>
        </aside>
      </div></div>`;
    syncLabTask();
    const host=pages.workbench.querySelector('.xp-lab-model');
    if(labView!=='model')return;
    sceneObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){sceneObserver?.disconnect();sceneObserver=null;mountLabScene(host);}},{root:pages.workbench,rootMargin:'100px'});sceneObserver.observe(host);
  }
  function syncLabTask(){
    if(pages.workbench.hidden)return;
    labScene?.refresh();
  }
  function dataView(fit=true){const all=R.data(),rows=all.filter(x=>(source==='all'||experimentType(x.run).key===source)&&`${C.plan(x.run.planId)?.title} ${x.sample.label} ${experimentType(x.run).label} ${x.measurement.sourceNote||''}`.toLowerCase().includes(query.toLowerCase())),chosen=all.filter(x=>selected.has(x.id));const pageCount=Math.max(1,Math.ceil(rows.length/dataPageSize));dataPage=Math.min(dataPage,pageCount-1);const offset=dataPage*dataPageSize,pageRows=rows.slice(offset,offset+dataPageSize);pages.data.innerHTML=`<div class="lab-page xp-data-page">${header('数据中心',`<div class="ui-page-actions xp-list-filters"><label class="ui-section-search"><span class="sr-only">搜索数据</span><input class="lab-input" id="dataSearch" type="search" value="${esc(query)}" placeholder="搜索任务、样品或数据来源"></label><select class="lab-select" id="dataSource" aria-label="数据来源"><option value="all">全部来源</option>${[['real','湿试验'],['simulation','模拟实验']].map(([key,label])=>`<option value="${key}" ${source===key?'selected':''}>${label}</option>`).join('')}</select><div class="xp-compare-actions" role="group" aria-label="样品对照操作"><button type="button" class="btn btn-sm" data-compare-open aria-haspopup="dialog" ${chosen.length<2?'disabled title="请至少选择两条记录"':''}>样品对照${chosen.length?`（${chosen.length}）`:''}</button>${chosen.length?'<button type="button" class="btn btn-ghost btn-sm" data-compare-clear>清空选择</button>':''}</div></div>`)}<section class="xp-data-surface" aria-label="实验数据"><div class="lab-table-wrap xp-data-table-wrap"><table class="tbl lab-table xp-data-table" id="dataRecordsTable"><thead><tr><th scope="col" aria-label="选择对照样品"></th><th>样品</th><th>实验任务</th><th>数据来源</th><th>测量 / 生成时间</th><th>峰位 / nm</th><th>PL / a.u.</th><th scope="col" aria-label="查看任务记录"></th></tr></thead><tbody>${pageRows.map(x=>`<tr><td><input type="checkbox" data-compare-record="${x.id}" ${chosen.length>=comparisonLimit&&!selected.has(x.id)?'disabled title="最多对照 4 个样品"':''} aria-label="选择 ${esc(x.sample.label)} 对照" ${selected.has(x.id)?'checked':''}></td><td title="${esc(x.sample.label)}">${esc(x.sample.label)}</td><td title="${esc(C.plan(x.run.planId)?.title)}">${esc(C.plan(x.run.planId)?.title)}</td><td>${experimentType(x.run).label}${x.measurement.sourceNote?`<span class="lab-muted">${esc(x.measurement.sourceNote)}</span>`:''}</td><td>${date(x.at)}</td><td>${x.measurement.peak_nm??'—'}</td><td>${x.measurement.pl_au??'—'}</td><td><button class="lab-link" data-open-data="${x.id}">查看记录</button></td></tr>`).join('')||'<tr><td colspan="8">暂无匹配数据。表征记录保存后会自动出现在这里。</td></tr>'}</tbody></table></div><footer class="ui-pagination-foot xp-data-pagination"><span class="lab-muted" role="status">共 ${rows.length} 条</span><nav class="ui-pagination" aria-label="数据分页" tabindex="-1"><button type="button" class="ui-page-button" data-data-page="${dataPage-1}" ${dataPage===0?'disabled':''} data-page-direction="-1" aria-label="上一页">${window.REEVisuals.icon('chevron-left')}</button><span class="lab-muted" aria-live="polite" aria-label="第 ${dataPage+1} 页，共 ${pageCount} 页">${dataPage+1} / ${pageCount}</span><button type="button" class="ui-page-button" data-data-page="${dataPage+1}" ${dataPage>=pageCount-1?'disabled':''} data-page-direction="1" aria-label="下一页">${window.REEVisuals.icon('chevron-right')}</button></nav></footer></section></div>`;if(fit)fitDataPage();}
  function closeComparison(){comparisonDialog?.close();}
  function comparisonTable(chosen){
    const modern=x=>C.isDevicePlan(x.run.snapshot);
    const value=v=>v===null||v===undefined||v===''?'—':String(v);
    const parameter=(x,key,current)=>modern(x)===current?x.sample.parameters?.[key]:null;
    const configuration=[];
    if(chosen.some(modern))configuration.push(...C.deviceFields.map(([key,label,unit])=>[label+' / '+unit,x=>parameter(x,key,true)]));
    if(chosen.some(x=>!modern(x)))configuration.push(
      ['Cs 比例 / %',x=>modern(x)?null:x.sample.cs],
      ['前驱液浓度 / mol/L',x=>parameter(x,'concentration',false)],
      ['滴液体积 / μL',x=>parameter(x,'volume',false)],
      ['旋涂转速 / rpm',x=>parameter(x,'rpm',false)],
      ['旋涂时长 / s',x=>parameter(x,'spinSeconds',false)],
      ['退火温度 / °C',x=>parameter(x,'temperature',false)],
      ['退火时长 / s',x=>parameter(x,'annealSeconds',false)]
    );
    if(chosen.some(x=>x.measurement.excitation_nm!=null))configuration.push(['激发波长 / nm',x=>x.measurement.excitation_nm]);
    const groups=[
      ['基础信息',[
        ['实验任务',x=>x.run.snapshot?.title||C.plan(x.run.planId)?.title],
        ['工艺版本',x=>x.run.version??x.run.snapshot?.version],
        ['数据来源',x=>experimentType(x.run).label],
        ['测量 / 生成时间',x=>x.at?new Date(x.at).toLocaleString('zh-CN',{hour12:false}):null]
      ]],
      ['配置信息',configuration],
      ['结果',[
        ['峰位 / nm',x=>x.measurement.peak_nm],
        ['PL / a.u.',x=>x.measurement.pl_au]
      ]]
    ];
    const rows=groups.map(([name,fields])=>'<tbody><tr class="xp-comparison-section"><th colspan="'+(chosen.length+1)+'">'+name+'</th></tr>'+fields.map(([label,get])=>'<tr><th scope="row">'+esc(label)+'</th>'+chosen.map(x=>'<td>'+esc(value(get(x)))+'</td>').join('')+'</tr>').join('')+'</tbody>').join('');
    return '<table class="tbl lab-table xp-comparison-table"><caption class="sr-only">样品对照，按基础信息、配置信息和结果逐项比较</caption><colgroup><col class="xp-comparison-label">'+chosen.map(()=>'<col>').join('')+'</colgroup><thead><tr><th scope="col">对比项目</th>'+chosen.map(x=>'<th scope="col">'+esc(x.sample.label)+'</th>').join('')+'</tr></thead>'+rows+'</table>';
  }
  function openComparison(){
    const chosen=R.data().filter(x=>selected.has(x.id));if(chosen.length<2)return;if(chosen.length>comparisonLimit){toast('最多对照 4 个样品');return;}
    if(comparisonDialog?.open)return;
    const trigger=pages.data.querySelector('[data-compare-open]');
    const dialog=document.createElement('dialog');comparisonDialog=dialog;
    dialog.className='ui-dialog ui-dialog-size-wide xp-comparison-dialog';dialog.setAttribute('aria-labelledby','comparisonTitle');
    dialog.innerHTML='<header class="ui-dialog-header"><h2 class="ui-dialog-title" id="comparisonTitle">样品对照</h2><button type="button" class="ui-dialog-close" data-compare-close aria-label="关闭样品对照" autofocus>'+window.REEVisuals.icon('close')+'</button></header><div class="ui-dialog-body"><div class="lab-table-wrap" tabindex="0" role="region" aria-label="样品对照明细">'+comparisonTable(chosen)+'</div></div>';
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
  pages.workbench.addEventListener('click',e=>{
    const button=e.target.closest('[data-lab-view]');if(!button||button.dataset.labView===labView)return;
    labView=button.dataset.labView;
    const host=pages.workbench.querySelector('.xp-lab-model'),live=pages.workbench.querySelector('.xp-lab-live');
    host.hidden=labView!=='model';live.hidden=labView!=='live';
    pages.workbench.querySelectorAll('[data-lab-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.labView===labView)));
    if(labView==='model'){if(labScene)labScene.refresh();else mountLabScene(host);}
    button.focus({preventScroll:true});
  });
  let deviceKey='';
  setInterval(()=>{
    syncLabTask();
    if(pages.workbench.hidden)return;
    const recent=recentTasks(),next=JSON.stringify(recent.map(({p})=>[p.id,p.title,p.updatedAt,status(p)]));
    if(next!==deviceKey){deviceKey=next;const list=pages.workbench.querySelector('.xp-task-list');if(list)list.innerHTML=recent.length?taskRows(recent):emptyRecent();}
  },1000);
  function sync(){
    closeToolbarMenus();
    if(location.hash!=='#data'&&location.hash!=='#records')closeComparison();
    let hash=location.hash||'#workbench';
    if(hash==='#resources'){history.replaceState(null,'','#workbench');hash='#workbench';}
    if(['#data','#records'].includes(hash)){history.replaceState(null,'','#experiments');hash='#experiments';}
    const chat=hash.match(/^#agent(?:\/([^/]+))?$/),section=chat?'agent':hash.startsWith('#experiments')?'experiments':hash==='#data'?'data':'workbench';
    root.classList.toggle('active',section==='experiments');root.hidden=section!=='experiments';
    Object.entries(pages).forEach(([k,el])=>el.hidden=k!==section);
    document.querySelectorAll('[data-platform-nav]').forEach(a=>{if(a.dataset.platformNav===section)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(section==='workbench')workbench();else disposeLabScene();
    if(section==='data')dataView();
    if(section==='agent'){window.PVKExperimentAgent.route(chat[1]);document.title='对话 · 实验平台2';}
    else {window.PVKExperimentAgent.closeHistoryMenu();window.PVKExperimentAgent.renderHistory();if(section!=='experiments')document.title=({workbench:'工作台',data:'数据中心'})[section]+' · 实验平台2';}
    updateContext();
  }
  function navigate(hash){if(location.hash===hash){sync();window.PVKExperiments?.route();}else {history.pushState(null,'',hash);sync();window.PVKExperiments?.route();}}
  function updateContext(){if(!agent.hidden)return;context=window.PVKExperiments?.context?.()||{};}
  function openAgent(p){closeToolbarMenus();context=window.PVKExperiments?.context?.()||{};if(p)context.taskId=p.id;window.PVKExperimentAgent.setContext(context,true);window.PVKExperimentAgent.go();agent.querySelector('#agentInput')?.focus();}
  document.addEventListener('click',async e=>{if(e.target.closest('[data-lab-model-reset]'))labScene?.reset();if(e.target.closest('[data-lab-model-retry]')){const host=e.target.closest('.xp-lab-model');host.querySelector('[data-lab-model-status]').textContent='正在加载设备模型…';host.setAttribute('aria-busy','true');mountLabScene(host);}if(e.target.closest('[data-open-chat]'))openAgent();if(e.target.closest('[data-new-experiment]'))window.PVKExperiments.newBlank();const d=e.target.closest('[data-open-data]');if(d&&pages.data.contains(d)){const row=R.data().find(x=>x.id===d.dataset.openData);if(row)window.PVKExperiments.openData(row.run.id,row.sample.id);}const h=e.target.closest('[data-download-record]');if(h){const file=window.PVKExperimentAgent.files().find(f=>f.id===h.dataset.downloadRecord),url=URL.createObjectURL(new Blob([file.content],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}});
  pages.data.addEventListener('change',e=>{if(e.target.id==='dataSource'){source=e.target.value;dataPage=0;pages.data.scrollTop=0;dataView();pages.data.querySelector('#dataSource').focus({preventScroll:true});}if(e.target.dataset.compareRecord){if(e.target.checked){if(selected.size>=comparisonLimit){e.target.checked=false;toast('最多对照 4 个样品');return;}selected.add(e.target.dataset.compareRecord);}else selected.delete(e.target.dataset.compareRecord);const id=e.target.dataset.compareRecord;dataView();pages.data.querySelector(`[data-compare-record="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}});
  pages.data.addEventListener('input',e=>{if(e.target.id==='dataSearch'){const pos=e.target.selectionStart;query=e.target.value;dataPage=0;pages.data.scrollTop=0;dataView();const n=document.getElementById('dataSearch');n.focus();n.setSelectionRange(pos,pos);}});
  window.ExperimentPlatform={navigate,toast,sync,openAgent,updateContext,mountDeviceModel,modelIcon};window.PerovskiteDemo={toast,showView(){sync();window.PVKExperiments?.route();}};
  window.PVKExperimentBridge={record:(p,t)=>window.PVKExperimentAgent.record(p,t),discuss:p=>openAgent(p),publish:()=>toast('本版不提供实验数据归档。')};
  document.querySelectorAll('[data-xp-icon]').forEach(el=>el.innerHTML=window.REEVisuals.icon(el.dataset.xpIcon));window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);if(!location.hash)history.replaceState(null,'','#workbench');sync();
})();
