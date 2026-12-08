(function(){
  'use strict';
  // Preview transport only. Device fixtures and calculated results are never labelled as measurements.
  // A production integration must replace this boundary with acknowledged server commands/events.
  const C=window.PVKExperimentCore,R=window.ExperimentRecords,key='pvk.experiment.device-preview.v1';
  const base={start:C.start,update:C.update,sampleState:C.sampleState,stepRecord:C.stepRecord,result:C.result,resultType:C.resultType,payload:C.payload,hasSampleResult:C.hasSampleResult};
  // Rebase accelerated active previews once, preserving the current execution position.
  let clockMigrated=false;
  for(const r of C.state.runs){
    if(r.channel==='manual'||!['queued','running','paused'].includes(r.status)||r.speed===1)continue;
    if(r.status==='running'){r.offset=C.elapsed(r);r.anchor=Date.now();}
    r.speed=1;clockMigrated=true;
  }
  if(clockMigrated)C.save();
  let supply=C.state.devicePreviewSupply;try{supply||=JSON.parse(localStorage.getItem(key));}catch{}
  supply||={connected:true,available:true,substrates:16,pipetteTips:96,reagentSlots:36,solutionUl:10000,updatedAt:Date.now()};
  // Fill only missing legacy fields with the preview adapter's demonstration inventory.
  const demoSupply={connected:true,available:true,substrates:16,pipetteTips:96,reagentSlots:36,solutionUl:10000};
  for(const [field,value] of Object.entries(demoSupply)){if(typeof value==='boolean'?typeof supply[field]!=='boolean':!Number.isFinite(supply[field]))supply[field]=value;}
  const device=r=>r?.channel==='device-preview';
  const active=()=>C.state.runs.filter(r=>device(r)&&['running','paused'].includes(r.status));
  const queued=()=>C.state.runs.filter(r=>device(r)&&r.status==='queued').sort((a,b)=>a.createdAt-b.createdAt);
  const demand=p=>({samples:C.sampleDefinitions(p).length,volume:C.sampleDefinitions(p).reduce((n,s)=>n+Number(C.solutionVolume(s.parameters)||0),0)});
  function status(){const reservations=queued().reduce((n,r)=>{const d=demand(r.snapshot);n.samples+=d.samples;n.volume+=d.volume;return n;},{samples:0,volume:0});return {...C.clone(supply),source:'preview-device',equipment:'自动化薄膜实验平台',running:active().length>0,queue:queued().length,availableSubstrates:Math.max(0,supply.substrates-reservations.samples),availablePipetteTips:Number.isFinite(supply.pipetteTips)?supply.pipetteTips:null,availableReagentSlots:Number.isFinite(supply.reagentSlots)?supply.reagentSlots:null,availableSolutionUl:Math.max(0,supply.solutionUl-reservations.volume)};}
  function assess(p,excludeReservation=false){const stock=excludeReservation?{...status(),availableSubstrates:supply.substrates,availableSolutionUl:supply.solutionUl}:status(),need=demand(p),issues=[];
    if(!stock.connected)issues.push('设备连接中断');
    if(!stock.available)issues.push('设备不可用');
    if(need.samples>C.capacity.glassSlides)issues.push(`单次湿试验最多 ${C.capacity.glassSlides} 个样品`);
    if(need.samples>stock.availableSubstrates)issues.push(`基底不足：需要 ${need.samples} 片，可用 ${stock.availableSubstrates} 片`);
    if(need.volume>stock.availableSolutionUl)issues.push(`试剂总量不足：需要 ${need.volume} μL，可用 ${stock.availableSolutionUl} μL`);
    return {stock,need,issues};
  }
  function event(r,kind,detail){r.events||=[];r.events.push({id:crypto.randomUUID(),at:Date.now(),kind,detail,source:'preview-device'});r.updatedAt=Date.now();}
  function persist(){C.state.devicePreviewSupply=C.clone(supply);localStorage.setItem('pvk.experiments.v1',JSON.stringify(C.state));}
  function dispatch(){if(active().length||!supply.connected||!supply.available)return;const r=queued()[0];if(!r)return;
    const check=assess(r.snapshot,true);if(check.issues.length){r.blockedReason=check.issues.join('；');return;}
    delete r.blockedReason;r.status='running';r.startedAt=Date.now();r.anchor=r.startedAt;r.offset=0;
    supply.substrates-=check.need.samples;supply.solutionUl-=check.need.volume;supply.updatedAt=Date.now();
    event(r,'started','任务已开始执行');persist();
  }
  function submit(p){if(p.deletedAt)throw Error('此任务已删除。');const existing=C.latestRun(p.id);if(existing)return existing;
    const issues=C.validateDevice(p);if(issues.length)throw Error(issues.join('；'));
    const check=assess(p);if(check.issues.length)throw Error(check.issues.join('；'));
    const before=C.clone(C.state),beforeSupply=C.clone(supply);try{const r=base.start(p,'real');r.channel='device-preview';r.source='preview-device';r.status='queued';r.offset=0;r.readiness=C.clone(check);r.queuedAt=Date.now();event(r,'accepted','实验任务已受理');persist();dispatch();return r;}catch(e){supply=beforeSupply;Object.assign(C.state,before);C.save();throw e;}
  }
  C.start=(p,mode=p.executionIntent||p.mode)=>mode==='real'?submit(p):base.start(p,'simulation');
  C.commitTask=draft=>{if(draft.unifiedCreation&&!['real','simulation'].includes(draft.executionIntent))throw Error('请选择实验方法。');const before=C.clone(C.state),beforeSupply=C.clone(supply);try{if((draft.executionIntent||draft.mode)==='real'){const check=assess(draft);if(check.issues.length)throw Error(check.issues.join('；'));}const p=C.commitDraft({...draft,mode:draft.executionIntent||draft.mode});p.configurationLocked=true;const r=C.start(p);C.save();return {p,r};}catch(e){supply=beforeSupply;Object.assign(C.state,before);C.save();throw e;}};
  const unstarted=r=>r.status==='queued'||device(r)&&!r.startedAt;
  C.sampleState=(r,s)=>unstarted(r)?{status:r.status==='cancelled'?'cancelled':'waiting',step:0,progress:0}:base.sampleState(r,s);
  C.stepRecord=(r,s,i)=>unstarted(r)?{status:r.status==='cancelled'?'cancelled':'waiting',started:false,seconds:0,duration:s.windows[i][1]-s.windows[i][0],value:null,points:[]}:base.stepRecord(r,s,i);
  C.hasSampleResult=(r,s)=>!unstarted(r)&&base.hasSampleResult(r,s);
  C.resultType=r=>device(r)?'device-preview':base.resultType(r);
  C.result=(r,s)=>{const result=base.result(r,s);return device(r)?{...result,status:C.sampleState(r,s).status,result_type:'device-preview',source:'preview-device'}:result;};
  C.payload=r=>device(r)?{...base.payload(r),schema:'pvk.experiment.device-preview.v1',result_type:'device-preview',source:'preview-device',notice:'预览适配器生成的测试记录，并非仪器实测。',events:C.clone(r.events||[]),readiness:C.clone(r.readiness),samples:r.samples.map(s=>({...C.result(r,s),spectrum:C.hasSampleResult(r,s)?C.spectrum(r,s):[]}))}:base.payload(r);
  C.update=()=>{const finished=base.update();finished.filter(device).forEach(r=>event(r,'completed',r.status==='done'?'实验执行完成，表征结果已归档':'实验部分完成，请查看异常记录'));if(finished.length)persist();dispatch();return finished;};
  function receiveStatus(update){for(const k of ['substrates','solutionUl','pipetteTips','reagentSlots'])if(k in update&&(!Number.isFinite(update[k])||update[k]<0||k!=='solutionUl'&&!Number.isInteger(update[k])))throw Error('无效的设备物料数量');for(const k of ['connected','available'])if(k in update&&typeof update[k]!=='boolean')throw Error('无效的设备状态');const before=C.clone(supply),beforeState=C.clone(C.state);try{for(const k of ['connected','available','substrates','solutionUl','pipetteTips','reagentSlots'])if(k in update)supply[k]=update[k];supply.updatedAt=Date.now();persist();}catch(e){supply=before;Object.assign(C.state,beforeState);C.save();throw e;}}
  async function agent(request){
    if(window.ExperimentAgentTransport?.request){const result=await window.ExperimentAgentTransport.request(C.clone(request));if(!result||typeof result.text!=='string')throw Error('Agent 返回内容无效');for(const draft of [result.proposal,result.launchDraft].filter(Boolean)){const errors=C.validateDevice(draft);if(errors.length)throw Error('Agent 配方未通过校验：'+errors.join('；'));}return result;}
    // Four intent preview; live transports receive the same explicit context.
    await new Promise(resolve=>setTimeout(resolve,180));
    return window.ExperimentAgentFlow.respond(request);
  }

  function downloadRaw(runId,sampleId){const r=C.run(runId),s=r?.samples.find(x=>x.id===sampleId);if(!r||!s||!C.hasSampleResult(r,s))throw Error('该样品尚无完整原始数据');const raw={schema:'pvk.preview.spectrum.v1',source:r.source,notice:'预览计算数据，非仪器实测',run_id:r.id,sample_id:s.id,parameters:s.parameters,spectrum:C.spectrum(r,s)};const url=URL.createObjectURL(new Blob([JSON.stringify(raw,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=s.label+'-spectrum.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  window.ExperimentRuntime={status,assess,submit,device,receiveStatus,agent,downloadRaw,transport:'preview',demand};
})();
