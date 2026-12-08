(function(){
  'use strict';
  const C=window.PVKExperimentCore,legacy={...C},schema='pvk.device.process.v1';
  const fields=[
    ['reagentA_volume','A 试剂用量','μL',90],['reagentB_volume','B 试剂用量','μL',280],['reagentC_volume','C 试剂用量','μL',0],
    ['spin_duration_A','旋涂 A 时长','s',30],['spin_speed_A','旋涂 A 转速','rpm',100],
    ['spin_duration_B','旋涂 B 时长','s',30],['spin_speed_B','旋涂 B 转速','rpm',3000],
    ['spin_duration_C','旋涂 C 时长','s',30],['spin_speed_C','旋涂 C 转速','rpm',1000],
    ['shake_temperature','振荡温度','°C',69],['shake_speed','振荡转速','rpm',50],
    ['capture_times','采集次数','次',1],['interval_sec','采集间隔','s',0],
    ['int_ms','积分时间','ms',300],['avg_cnt','平均次数','次',3]
  ];
  const defaults=Object.fromEntries(fields.map(([k,,,v])=>[k,v]));
  const workflowVersion='pvk.workflow.film.v2';
  const steps=[{name:'基底装载',equipment:'机械臂'}, {name:'旋涂',equipment:'旋涂仪'},
    {name:'薄膜后处理',equipment:'反应台'}, {name:'薄膜表征',equipment:'PL 光谱仪'}];
  const workflow={version:workflowVersion,steps,method:'独立试剂依次旋涂，顺序沉积',characterization:'光致发光（PL）',
    pendingMapping:['spin_*_A/B/C 的程序语义','shake_temperature / shake_speed 的作用对象与环节','静置反应时长来源','零用量试剂是否跳过'],
    timingSource:'preview-only',recovery:'表征后自动归位，不单列主环节'};
  const modern=p=>p?.parameterSchema===schema||Object.hasOwn(p?.parameters||{},'reagentA_volume');
  const sum=q=>q.reagentA_volume+q.reagentB_volume+q.reagentC_volume;
  const ratio=q=>['A','B','C'].map(k=>q['reagent'+k+'_volume']).join(' : ');
  const conditions=q=>[['A / B / C 试剂用量',ratio(q)+' μL'],...['A','B','C'].map(k=>['旋涂 '+k,q['spin_speed_'+k]+' rpm · '+q['spin_duration_'+k]+' s']),['振荡参数',q.shake_temperature+' °C · '+q.shake_speed+' rpm'],['PL 光谱采集',q.int_ms+' ms · 平均 '+q.avg_cnt+' 次 · 采集 '+q.capture_times+' 次 · 间隔 '+q.interval_sec+' s']];
  const stageConditions=(q,index)=>index===1?conditions(q).slice(0,4):index===3?[['积分时间',q.int_ms+' ms'],['平均次数',q.avg_cnt+' 次'],['采集次数',q.capture_times+' 次'],['采集间隔',q.interval_sec+' s']]:[];
  function newSample(base){return {id:'sample-'+crypto.randomUUID(),label:base?base.label+' · 副本':'新样品',replicate:1,parameters:C.clone(modern(base)?base.parameters:defaults)};}
  function prepareDraft(source={},parent){
    const d={title:parent?parent.title+' · 下一轮':'试剂用量筛选 · 薄膜制备',objective:parent?.objective||'',parameterSchema:schema,
      parameters:C.clone(defaults),groups:[],mode:parent?.mode||'simulation',source:C.clone(parent?.source||source),
      samples:parent?C.sampleDefinitions(parent).map(s=>({...newSample(s),label:s.label})):Array.from({length:3},(_,i)=>({...newSample(),label:'样品 '+(i+1)}))};
    if(parent){d.parentId=parent.id;if(parent.executionIntent)d.executionIntent=parent.executionIntent;if(!modern(parent))d.legacyReuse=true;}
    return d;
  }
  function validate(p){
    if(!modern(p))return legacy.validate(p);
    const errors=[];if(!p.title?.trim())errors.push('请填写实验名称。');
    const samples=Array.isArray(p.samples)?p.samples:[];if(!samples.length)errors.push('请至少添加一个样品。');
    if((p.executionIntent||p.mode)==='real'&&samples.length>C.capacity.glassSlides)errors.push('单次湿试验最多 16 个样品。');
    const ids=new Set();for(const [i,s] of samples.entries()){
      const prefix=`样品 ${i+1}：`;if(!s.label?.trim())errors.push(prefix+'请填写名称。');
      if(!s.id||ids.has(s.id))errors.push(prefix+'标识重复或缺失。');ids.add(s.id);
      for(const [k,label] of fields)if(!Number.isSafeInteger(s.parameters?.[k])||s.parameters[k]<0)errors.push(prefix+label+'须为非负整数。');
      if(Object.keys(s.parameters||{}).some(k=>!fields.some(([key])=>key===k)))errors.push(prefix+'包含不支持的参数，请使用当前工艺模板重新核对。');
      if(s.parameters?.capture_times!==1||s.parameters?.interval_sec!==0)errors.push(prefix+'每个样品固定采集一次，间隔为 0。');
    }return errors;
  }
  function validateDevice(p){return modern(p)?validate(p):['此工艺使用旧版参数，请通过“复用配置”创建新任务并核对参数。'];}
  function devicePayload(p){if(!modern(p))throw Error('历史工艺不能直接提交，请通过“复用配置”创建新任务并核对参数。');const issues=validate(p);if(issues.length)throw Error(issues.join('\n'));return {processes:p.samples.map(s=>Object.fromEntries(fields.map(([k])=>[k,s.parameters[k]])))};}
  function schedule(p){if(!modern(p))return legacy.schedule(p);let slot=0;return C.sampleDefinitions(p).map(s=>{
    const q=s.parameters,spin=['A','B','C'].reduce((n,k)=>n+q['spin_duration_'+k],0),capture=q.int_ms*q.avg_cnt/1000;
    // Preview timing only: loading, summed spin program, stationary treatment, PL.
    // No reaction dwell or recovery time exists in the upload contract.
    const durations=[10,spin,20,capture],windows=durations.map(d=>{const a=slot;slot+=d;return [a,slot];});
    const recoveryWindow=[slot,slot+10];slot+=10;return {...s,windows,recoveryWindow};
  });}
  function start(p,mode=p.mode){if(!modern(p))return legacy.start(p,mode);if(p.deletedAt)throw Error('此任务已删除。');const request=devicePayload(p);
    const existing=C.state.runs.find(r=>r.planId===p.id&&['queued','running'].includes(r.status));if(existing)return existing;
    const r={id:'run-'+crypto.randomUUID(),planId:p.id,version:p.version,mode,snapshot:C.clone(p),samples:schedule(p),status:'running',offset:0,anchor:Date.now(),speed:1,createdAt:Date.now(),source:'demo-calculation',deviceRequest:request,workflowVersion,notified:false};
    C.state.runs.unshift(r);p.selectedRun=r.id;C.save();return r;
  }
  function stepRecord(r,s,i){if(!modern(r.snapshot))return legacy.stepRecord(r,s,i);const [a,b]=s.windows[i],failure=C.failureTime(r,s),now=C.elapsed(r),end=Math.min(now,failure,b),started=now>=a&&failure>=a,seconds=started?Math.max(0,end-a):0;
    const status=failure<=now&&failure<b?'failed':now>=b?'done':now<a?'waiting':'running';
    const value=b===a?100:Math.min(100,+(seconds/(b-a)*100).toFixed(1));
    return {status,started,seconds,duration:b-a,value:started?value:null,points:[],recovering:i===3&&now>=b&&now<(s.recoveryWindow?.[1]??b)};}
  function metrics(r,s){if(!modern(r.snapshot))return legacy.metrics(r,s);const q=s.parameters,total=sum(q),fraction=total?q.reagentB_volume/total:0;return {peak_nm:+(760+fraction*24).toFixed(1),pl_au:+(0.75+fraction*0.15).toFixed(3),volume:total};}
  const hasSampleResult=(r,s)=>modern(r.snapshot)?C.elapsed(r)>=s.windows[3][1]&&C.failureTime(r,s)>=s.windows[3][1]:C.sampleState(r,s).status==='done';
  function result(r,s){if(!modern(r.snapshot))return legacy.result(r,s);const status=C.sampleState(r,s).status,m=metrics(r,s);return {sample_id:s.id,sample:s.label,position:r.samples.indexOf(s)+1,status,peak_nm:C.hasSampleResult(r,s)?m.peak_nm:null,pl_au:C.hasSampleResult(r,s)?m.pl_au:null,source:r.source,result_type:C.resultType(r),run_id:r.id,plan_version:r.version,parameter_schema:schema,...s.parameters};}
  function spectrum(r,s){if(!modern(r.snapshot))return legacy.spectrum(r,s);const m=metrics(r,s);return Array.from({length:61},(_,i)=>{const nm=700+i*3;return {wavelength_nm:nm,intensity_au:+(m.pl_au*Math.exp(-0.5*((nm-m.peak_nm)/15)**2)).toFixed(4)};});}
  Object.assign(C,{hasSampleResult,deviceWorkflow:workflow,deviceSchema:schema,deviceFields:fields,deviceDefaults:defaults,deviceConditions:conditions,deviceStageConditions:stageConditions,validateDevice,isDevicePlan:modern,stepsFor:r=>modern(r?.snapshot||r)?steps:legacy.steps,solutionVolume:q=>Object.hasOwn(q,'reagentA_volume')?sum(q):q.volume,solutionRatio:ratio,devicePayload,newSample,prepareDraft,validate,schedule,start,stepRecord,metrics,result,spectrum});
  let migrated=false;
  for(const r of C.state.runs){
    if(!modern(r.snapshot)||r.channel==='manual'||r.workflowVersion===workflowVersion)continue;
    const oldDuration=C.duration(r),fraction=oldDuration?C.elapsed(r)/oldDuration:0;
    r.previousPreviewTimeline={windows:r.samples.map(s=>({id:s.id,windows:C.clone(s.windows)})),offset:r.offset,failures:C.clone(r.failures||{}),failedSample:r.failedSample};
    const scheduled=schedule(r.snapshot);
    r.samples=r.samples.map((s,i)=>({...s,windows:scheduled[i].windows,recoveryWindow:scheduled[i].recoveryWindow}));
    r.offset=C.duration(r)*(r.status==='done'?1:fraction);r.anchor=Date.now();r.workflowVersion=workflowVersion;
    const failures={...r.previousPreviewTimeline.failures};
    if(r.failedSample)failures[r.failedSample]??=r.previousPreviewTimeline.windows.find(s=>s.id===r.failedSample)?.windows[3][0]+10;
    r.failures={};
    for(const [id,time] of Object.entries(failures)){
      const old=r.previousPreviewTimeline.windows.find(s=>s.id===id),sample=r.samples.find(s=>s.id===id);if(!old||!sample)continue;
      const index=Math.max(0,old.windows.findIndex(([,end])=>time<end)),[a,b]=old.windows[index];
      const target=[0,1,2,1,1,3][index], [start,end]=sample.windows[target];
      r.failures[id]=start+(end-start)*Math.max(0,Math.min(1,(time-a)/(b-a||1)));
    }
    delete r.failedSample;migrated=true;
  }
  if(migrated)C.save();
  C.commitDraft=d=>{const issues=validateDevice(d);if(issues.length)throw Error(issues.join('\n'));const p={...C.clone(d),parameterSchema:schema,id:'exp-'+crypto.randomUUID(),version:1,createdAt:Date.now(),selectedRun:null};delete p.uiStep;delete p.uiSampleId;C.state.plans.unshift(p);C.save();return p;};
  C.payload=r=>modern(r.snapshot)?{schema:'pvk.experiment.result.v2',run_id:r.id,mode:r.mode,source:r.source,result_type:C.resultType(r),notice:'演示计算数据，非仪器实测或经验证材料预测。',workflow:C.clone(workflow),plan:C.clone(r.snapshot),device_request:C.clone(r.deviceRequest),samples:r.samples.map(s=>({...C.result(r,s),spectrum:C.hasSampleResult(r,s)?C.spectrum(r,s):[]}))}:legacy.payload(r);
})();
