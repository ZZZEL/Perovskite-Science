(function(root){
  'use strict';
  const C=root.PVKExperimentCore, M=root.PVKLabMechanisms;
  const workflows=new Map();
  function selectRun(runs=C.state.runs){
    return runs.filter(r=>r.status==='running'&&r.channel!=='manual'&&r.samples?.length&&C.elapsed(r)<C.duration(r))
      .sort((a,b)=>(a.mode==='real'?0:1)-(b.mode==='real'?0:1)||(a.startedAt||a.createdAt)-(b.startedAt||b.createdAt)||a.id.localeCompare(b.id))[0]||null;
  }
  function workflowFor(r,s){
    const q=C.sampleParameters(r,s),recipes=C.isDevicePlan(r.snapshot)?Math.max(1,['A','B','C'].filter(k=>q['reagent'+k+'_volume']>0).length):1;
    if(!workflows.has(recipes)){
      const workflow=M.build({recipes,observe:true}),start=phase=>Math.min(...workflow.segments.filter(x=>x.phaseId===phase).map(x=>x.at));
      const loadEnd=start('coat'),coatEnd=start('store'),storeEnd=start('observe'),readEnd=start('finish');
      const dispense=workflow.segments.find(x=>x.label==='旋转中定点滴加试剂');
      workflows.set(recipes,{workflow,modern:[0,loadEnd,coatEnd,storeEnd,readEnd],legacy:[0,loadEnd,dispense.at,dispense.end,coatEnd,storeEnd,readEnd]});
    }
    return workflows.get(recipes);
  }
  // Map a recorded execution window to the existing mechanism choreography.
  // This is a visual projection of the run clock, never a second execution clock.
  function replayFocus(r){
    const cursor=r?.status==='paused'&&r.replayCursor;
    if(!cursor||!Number.isInteger(cursor.step))return null;
    const sample=r.samples.find(s=>s.id===cursor.sampleId);
    return sample?.windows[cursor.step]?{sample,step:cursor.step}:null;
  }
  function frameFor(r){
    if(!r||!r.samples?.length||r.channel==='manual'||r.status==='queued')return null;
    const elapsed=C.elapsed(r),running=r.samples.find(s=>{const st=C.sampleState(r,s);return st.status==='running'||st.status==='paused';});
    const focus=replayFocus(r),s=focus?.sample||running||[...r.samples].reverse().find(s=>s.windows[0][0]<=elapsed)||r.samples[0];
    const st=C.sampleState(r,s),model=workflowFor(r,s),modern=C.isDevicePlan(r.snapshot),cuts=modern?model.modern:model.legacy;
    const t=Math.min(elapsed,C.failureTime(r,s)),recovering=!focus&&s.recoveryWindow&&t>=s.recoveryWindow[0];
    let step=focus?.step??st.step,a,b,from,to;
    if(recovering){[a,b]=s.recoveryWindow;from=cuts.at(-1);to=model.workflow.duration;}
    else{[a,b]=s.windows[step];from=cuts[step];to=cuts[step+1];}
    const progress=focus?0:Math.max(0,Math.min(1,b===a?1:(t-a)/(b-a))),time=from+(to-from)*progress;
    return {runId:r.id,sampleId:s.id,label:s.label,step,elapsed,time,progress,workflow:model.workflow,active:r.status==='running'&&!!running};
  }
  function bind(model,host,{getRun,isActive,metadata}){
    let alive=true,ready=false,lastWorkflow=null,lastKey=null,lastFrame=0,frameId=0,inView=true;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)wake();else{cancelAnimationFrame(frameId);frameId=0;}});observer.observe(host);
    function draw(){
      if(!alive||!isActive()||!inView||document.hidden)return false;
      const run=getRun(),frame=frameFor(run);
      if(!frame){
        if(lastKey!==null){model.poseMechanisms({});lastKey=null;lastWorkflow=null;}
        host.dataset.sceneState='preview';delete host.dataset.runId;delete host.dataset.sampleId;delete host.dataset.sceneStep;delete host.dataset.sceneTime;
        return;
      }
      if(!ready){model.configureMechanisms(metadata.parts,metadata.specs||M.mapping(metadata));ready=true;}
      if(lastWorkflow!==frame.workflow){model.prepareRobotMotion(frame.workflow);lastWorkflow=frame.workflow;}
      const visualTime=reduced.matches?Math.floor(frame.time):frame.time,key=frame.runId+':'+frame.sampleId+':'+visualTime;
      if(key!==lastKey){model.poseMechanisms(frame.workflow.pose(visualTime));lastKey=key;}
      Object.assign(host.dataset,{sceneState:frame.active?'running':'record',runId:frame.runId,sampleId:frame.sampleId,sceneStep:String(frame.step),sceneTime:String(frame.time)});
      return frame.active;
    }
    function tick(now){frameId=0;if(!alive)return;if(now-lastFrame<1000/30){frameId=requestAnimationFrame(tick);return;}lastFrame=now;if(draw())frameId=requestAnimationFrame(tick);}
    function wake(){if(draw()){if(!frameId)frameId=requestAnimationFrame(tick);}else{cancelAnimationFrame(frameId);frameId=0;}}
    const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(frameId);frameId=0;}else wake();};
    document.addEventListener('visibilitychange',onVisibility);wake();
    return {refresh:wake,dispose(){alive=false;cancelAnimationFrame(frameId);observer.disconnect();document.removeEventListener('visibilitychange',onVisibility);}};
  }
  root.ExperimentScene={selectRun,frameFor,replayFocus,bind};
})(window);
