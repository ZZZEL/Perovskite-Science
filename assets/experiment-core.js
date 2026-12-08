(function () {
  'use strict';
  const KEY = 'pvk.experiments.v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const id = prefix => prefix + '-' + (crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
  const steps = [
    { name: '基底准备', short: '基底', equipment: '基底处理台', seconds: 180 },
    { name: '前驱液配制', short: '配液', equipment: '配液工作站', seconds: 240 },
    { name: '上样滴液', short: '滴液', equipment: '移液工作站', seconds: 40 },
    { name: '旋涂成膜', short: '旋涂', equipment: '旋涂机', seconds: 45 },
    { name: '退火结晶', short: '退火', equipment: '加热台', seconds: 600 },
    { name: '薄膜表征', short: '表征', equipment: '光学检测台', seconds: 90 }
  ];
  const defaults = { rpm: 4000, spinSeconds: 45, temperature: 100, annealSeconds: 600, volume: 60, concentration: 1.3, repeats: 3 };
  const capacity = Object.freeze({ glassSlides:16, pipetteTips:96, reagentSlots:36 });
  const groups = [{ label: 'Cs4', cs: 4 }, { label: 'Cs8', cs: 8 }, { label: 'Cs12', cs: 12 }];
  let warning = '';
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (_) { warning = '本机实验记录无法读取，已打开演示样例。'; }
  if (!state || state.version !== 1 || !Array.isArray(state.plans) || !Array.isArray(state.runs)) state = { version: 1, plans: [], runs: [] };
  const plan = planId => state.plans.find(x => x.id === planId) || (state.deletedPlans || []).find(x => x.id === planId);
  function deleteTask(planId) {
    const p=state.plans.find(x=>x.id===planId);
    if(!p)throw Error('任务不存在或已删除。');
    if(state.runs.some(r=>r.planId===planId&&['queued','running','paused'].includes(r.status)))throw Error('任务尚未结束，无法删除。');
    const plans=state.plans,deletedPlans=state.deletedPlans;
    state.deletedPlans=[...(deletedPlans||[]),{...p,deletedAt:Date.now()}];
    state.plans=plans.filter(x=>x.id!==planId);
    try{localStorage.setItem(KEY,JSON.stringify(state));}
    catch(e){state.plans=plans;state.deletedPlans=deletedPlans;throw Error('删除未保存，请检查本机存储后重试。');}
  }
  const run = runId => state.runs.find(x => x.id === runId);
  // List filters, row status and row navigation describe the same run.
  const latestRun = planId => state.runs.find(r=>r.planId===planId&&['queued','running','paused'].includes(r.status)) || state.runs.find(r=>r.planId===planId);
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (_) { warning = '当前浏览器无法保存实验记录，请导出结果。刷新可能丢失更改。'; }
  }
  function createPlan(source = {}, parent) {
    const p = { id: id('exp'), title: parent ? parent.title + ' · 下一轮' : 'Cs 组分梯度 · 薄膜制备', objective: '比较不同 Cs 比例在相同制备条件下的薄膜光学响应。', version: 1, parameters: clone(defaults), groups: clone(groups), mode: 'simulation', source: clone(source), createdAt: Date.now(), selectedRun: null, ...parent };
    p.id = id('exp'); p.selectedRun = null; p.createdAt = Date.now();
    state.plans.unshift(p); save(); return p;
  }
  // Preparation is not a record: no id, version, timestamps or storage mutation.
  function sampleDefinitions(p) {
    if (Array.isArray(p.samples)) return clone(p.samples);
    return p.groups.flatMap((g,gi)=>Array.from({length:p.parameters.repeats},(_,n)=>({
      id:`sample-${gi+1}-${n+1}`,label:`${g.label}-${String(n+1).padStart(2,'0')}`,
      group:g.label,cs:g.cs,replicate:n+1,parameters:clone(p.parameters)
    })));
  }
  function newSample(base) {
    return {id:id('sample'),label:base?base.label+' · 副本':'新样品',group:base?.group||'独立样品',
      cs:base?.cs??8,replicate:1,parameters:clone(base?.parameters||{...defaults,repeats:1})};
  }
  const sampleParameters=(r,s)=>s.parameters||r.snapshot.parameters;
  function prepareDraft(source = {}, parent) {
    return {title:parent ? parent.title+' · 下一轮' : 'Cs 组分梯度 · 薄膜制备',
      objective:parent?.objective || '比较不同 Cs 比例在相同制备条件下的薄膜光学响应。',
      parameters:clone(parent?.parameters || defaults),groups:clone(parent?.groups || groups),
      mode:parent?.mode || 'simulation',source:clone(parent?.source || source),
      ...(parent?.executionIntent?{executionIntent:parent.executionIntent}:{}),
      samples:parent?sampleDefinitions(parent):groups.map(g=>({...newSample(),label:g.label,group:g.label,cs:g.cs})),
      ...(parent ? {parentId:parent.id} : {})};
  }
  function commitDraft(draft) {
    const errors=validate(draft);if(errors.length)throw Error(errors.join('\n'));
    const p={title:draft.title.trim(),objective:draft.objective,parameters:clone(draft.parameters),
      groups:clone(draft.groups),mode:draft.mode,source:clone(draft.source || {}),
      ...(draft.executionIntent?{executionIntent:draft.executionIntent}:{}),
      ...(Array.isArray(draft.samples)?{samples:clone(draft.samples)}:{}),
      ...(draft.parentId ? {parentId:draft.parentId} : {}),
      id:id('exp'),version:1,createdAt:Date.now(),selectedRun:null};
    state.plans.unshift(p);save();return p;
  }
  function commitTask(draft) {
    const mode=draft.executionIntent||draft.mode||'simulation';
    const p=commitDraft({...draft,mode,executionIntent:mode});
    p.configurationLocked=true;
    const r=mode==='simulation'?start(p,'simulation'):null;
    save();return {p,r};
  }
  function validate(p) {
    const errors = [];
    if (!p.title?.trim()) errors.push('请填写实验名称。');
    if((p.executionIntent||p.mode)==='real'&&(Array.isArray(p.samples)?p.samples.length:(p.groups?.length||0)*(p.parameters?.repeats||0))>capacity.glassSlides)errors.push(`单次湿试验最多 ${capacity.glassSlides} 个样品，请拆分为多个任务。`);
    if(Array.isArray(p.samples)) {
      if(!p.samples.length)errors.push('请至少添加一个样品。');
      const ids=new Set();
      p.samples.forEach((s,i)=>{
        if(!s.id||ids.has(s.id))errors.push(`样品 ${i+1} 的标识重复或缺失。`);
        ids.add(s.id);
        const issues=validate({title:s.label,parameters:{...s.parameters,repeats:1},groups:[{label:s.label,cs:s.cs}]});
        issues.forEach(issue=>errors.push(`样品 ${i+1}（${s.label||'未命名'}）：${issue}`));
      });
      return errors;
    }
    const limits = { repeats:[1,6,'每组重复数'],rpm:[500,8000,'旋涂转速'],spinSeconds:[10,120,'旋涂时长'],temperature:[40,180,'退火温度'],annealSeconds:[60,1800,'退火时长'],volume:[10,200,'滴液体积'],concentration:[0.1,3,'前驱液浓度'] };
    for (const [k,[min,max,label]] of Object.entries(limits)) {
      const v = p.parameters[k];
      if (!Number.isFinite(v) || v < min || v > max || (k === 'repeats' && !Number.isInteger(v))) errors.push(`${label}应在 ${min}–${max} 之间${k === 'repeats' ? '，且为整数' : ''}。`);
    }
    if (!p.groups?.length || p.groups.some(g => !g.label?.trim() || !Number.isFinite(g.cs) || g.cs < 0 || g.cs > 30)) errors.push('组别名称不能为空，Cs 比例应在 0–30% 之间。');
    return errors;
  }
  function schedule(p) {
    const samples=[]; let slot=420, detector=0;
    sampleDefinitions(p).forEach(s => {
        const q=s.parameters;
        const begin=slot; slot += 40+q.spinSeconds;
        const heating=begin+40+q.spinSeconds, reading=Math.max(heating+q.annealSeconds,detector); detector=reading+90;
        samples.push({ ...s,
          windows:[[0,180],[180,420],[begin,begin+40],[begin+40,heating],[heating,heating+q.annealSeconds],[reading,reading+90]] });
    }); return samples;
  }
  function duration(r) { return Math.max(0,...r.samples.map(s=>s.recoveryWindow?.[1]??s.windows.at(-1)[1])); }
  const runClocks=new WeakMap();
  function elapsed(r, now) {
    if (!r) return 0;
    let wall=now;
    if(wall===undefined){
      wall=Date.now();
      if(typeof performance!=='undefined'){
        const mono=performance.now();
        let clock=runClocks.get(r);
        if(!clock||clock.anchor!==r.anchor||clock.offset!==r.offset||clock.speed!==r.speed){
          clock={anchor:r.anchor,offset:r.offset,speed:r.speed,wall,mono};runClocks.set(r,clock);
        }
        wall=clock.wall+Math.max(0,mono-clock.mono);
      }
    }
    const e=r.offset+(r.status==='running' ? Math.max(0,wall-r.anchor)/1000*r.speed : 0);
    return Math.min(duration(r),e);
  }
  function failureTime(r,s) {return r.failures?.[s.id]??(r.failedSample===s.id?s.windows[3][0]+10:Infinity);}
  function sampleState(r,s) {
    const t=elapsed(r);
    const failure=failureTime(r,s);
    if (t>=failure) {const step=Math.max(0,s.windows.findIndex(([,b])=>failure<b));const [a,b]=s.windows[step];return {step,status:'failed',progress:Math.max(0,Math.min(1,(failure-a)/(b-a)))};}
    if (t>=(s.recoveryWindow?.[1]??s.windows.at(-1)[1])) return {step:s.windows.length-1,status:'done',progress:1};
    if(s.recoveryWindow&&t>=s.windows.at(-1)[1])return {step:s.windows.length-1,status:'running',progress:1,recovering:true};
    for(let k=0;k<s.windows.length;k++) {
      const [a,b]=s.windows[k];
      if(t<a) return {step:k,status:r.status==='cancelled'?'cancelled':'waiting',progress:0};
      if(t<b) return {step:k,status:r.status==='cancelled'?'cancelled':r.status==='paused'?'paused':'running',progress:(t-a)/(b-a)};
    }
  }
  function start(p, mode=p.mode) {
    if(p.deletedAt)throw Error('此任务已删除，请基于配置创建新任务。');
    const errors=validate(p); if(errors.length) throw Error(errors.join('\n'));
    const existing=state.runs.find(r=>r.planId===p.id&&r.version===p.version&&r.mode===mode&&['queued','running','paused'].includes(r.status));
    if(existing) {p.selectedRun=existing.id;save();return existing;}
    const r={id:id('run'),planId:p.id,version:p.version,mode,snapshot:clone(p),samples:schedule(p),status:'running',offset:0,anchor:Date.now(),speed:1,createdAt:Date.now(),source:mode==='real'?'demo-fixture':'demo-calculation',failedSample:null,notified:false};
    state.runs.unshift(r); p.selectedRun=r.id; p.updatedAt=Date.now(); save(); return r;
  }
  function update() {
    const finished=[];
    state.runs.forEach(r=>{if(r.status==='running'&&elapsed(r)>=duration(r)){r.offset=duration(r);r.status=r.samples.some(s=>Number.isFinite(failureTime(r,s)))?'partial':'done';r.finishedAt=Date.now();finished.push(r);}});
    if(finished.length)save();return finished;
  }
  // A selected stage is a bounded record, never a reading from another stage.
  function stepRecord(r,s,index) {
    const [a,b]=s.windows[index],failure=failureTime(r,s),now=elapsed(r),end=Math.min(now,failure,b);
    const started=end>=a&&failure>=a,seconds=started?Math.max(0,end-a):0;
    const status=failure<=now&&failure<b?'failed':now>=b?'done':r.status==='cancelled'?'cancelled':now<a?'waiting':r.status==='paused'?'paused':'running';
    const q=sampleParameters(r,s);
    const valueAt=seconds=>index===3?Math.round(q.rpm*Math.min(1,seconds/5)):index===4?+(25+(q.temperature-25)*Math.min(1,seconds/120)).toFixed(1):+(100*seconds/(b-a)).toFixed(1);
    return {status,started,seconds,duration:b-a,value:started?valueAt(seconds):null,
      points:started?Array.from({length:25},(_,j)=>{const x=seconds*j/24;return {x:+x.toFixed(1),y:valueAt(x)};}):[]};
  }
  function metrics(r,s) {
    const st=sampleState(r,s),q=sampleParameters(r,s);
    const seeded=(s.replicate-2)*0.018+(r.mode==='real'?0.013:0);
    // Explicit demonstration response function, not a validated material model.
    const peak=+(770+s.cs*0.68+(q.temperature-100)*0.05+seeded*40).toFixed(1);
    const intensity=+(Math.max(0.2,0.95-Math.pow((s.cs-8)/22,2)-Math.abs(q.temperature-100)*0.0015-Math.abs(q.rpm-4000)*0.000015+seeded)).toFixed(3);
    const rpm=st.step===3&&['running','paused'].includes(st.status)?stepRecord(r,s,3).value:0;
    const temperature=st.step===4?stepRecord(r,s,4).value??25:25;
    return {rpm,temperature,volume:q.volume,peak_nm:peak,pl_au:intensity};
  }
  const resultType=r=>r.source==='demo-calculation'?'simulation':r.source==='demo-fixture'?'demonstration':'unverified';
  function result(r,s) {
    const status=sampleState(r,s).status;
    const m=metrics(r,s);
    return {sample_id:s.id,sample:s.label,group:s.group,cs_percent:s.cs,replicate:s.replicate,status,
      peak_nm:status==='done'?m.peak_nm:null,pl_au:status==='done'?m.pl_au:null,
      source:r.source,result_type:resultType(r),run_id:r.id,plan_version:r.version,excitation_nm:450,
      ...Object.fromEntries(Object.entries(sampleParameters(r,s)).filter(([key])=>key!=='repeats'))};
  }
  function spectrum(r,s) {const m=metrics(r,s);return Array.from({length:61},(_,i)=>{const nm=700+i*3;return {wavelength_nm:nm,intensity_au:+(m.pl_au*Math.exp(-0.5*((nm-m.peak_nm)/15)**2)).toFixed(4)};});}
  function payload(r) {return {schema:'pvk.experiment.result.v1',run_id:r.id,mode:r.mode,source:r.source,result_type:resultType(r),notice:'演示数据；非真实测量，非经验证材料预测。',plan:clone(r.snapshot),samples:r.samples.map(s=>({...result(r,s),spectrum:sampleState(r,s).status==='done'?spectrum(r,s):[]}))};}
  function next(p) {const n=createPlan(p.source,{...clone(p),title:p.title+' · 下一轮',version:1,parentId:p.id});return n;}
  window.PVKExperimentCore={steps,defaults,capacity,groups,state,plan,run,latestRun,save,deleteTask,createPlan,prepareDraft,commitDraft,commitTask,validate,sampleDefinitions,newSample,sampleParameters,schedule,start,next,elapsed,duration,failureTime,sampleState,stepRecord,metrics,resultType,result,spectrum,payload,update,clone,get warning(){return warning;}};
})();
