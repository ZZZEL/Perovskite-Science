(function () {
  'use strict';
  const setup=window.PVKExperimentDemo;
  const C=window.PVKExperimentCore, now=Date.now(),threadId='demo-agent-design';
  if(!setup?.reset){
    const update=text=>typeof text==='string'?text.replaceAll('三母液配比','试剂用量').replaceAll('母液','试剂').replaceAll('三段旋涂','旋涂 A/B/C').replaceAll('旋涂第一段','旋涂 A').replaceAll('旋涂第二段','旋涂 B').replaceAll('旋涂第三段','旋涂 C').replaceAll('控温振荡','振荡参数（归属待确认）'):text;
    for(const p of C.state.plans)if(p.source?.agentThreadId===threadId||p.title==='三母液配比筛选 · 模拟实验'){
      p.title=update(p.title);p.objective=update(p.objective);
      for(const r of C.state.runs.filter(r=>r.planId===p.id)){r.snapshot.title=update(r.snapshot.title);r.snapshot.objective=update(r.snapshot.objective);}
    }
    try{const key='pvk.experiment-platform.v1',data=JSON.parse(localStorage.getItem(key));const thread=data?.threads?.find(t=>t.id===threadId);
      if(thread&&!thread.workflowVersion){thread.title=update(thread.title);for(const m of thread.messages||[])m.text=update(m.text);thread.messages.push({role:'assistant',text:'流程已统一为基底装载 → 旋涂 → 薄膜后处理 → 薄膜表征。各试剂独立、依次旋涂；旋涂 A/B/C 程序语义和振荡参数归属待设备方确认，原始提交参数保持不变。',taskId:thread.taskId});thread.workflowVersion=C.deviceWorkflow.version;localStorage.setItem(key,JSON.stringify(data));}
    }catch{}
    C.save();return;
  }
  function create(mode,count,title,objective,age){
    const draft=C.prepareDraft();
    Object.assign(draft,{mode,executionIntent:mode,title,objective,source:mode==='real'
      ?{label:'实验 Agent',agentThreadId:threadId,provider:'preview-agent'}
      :{label:'模拟实验'}});
    draft.samples=Array.from({length:count},(_,i)=>{
      const a=mode==='real'?30+Math.floor(i/3)*30:20+i*20;
      const sample=C.newSample();
      Object.assign(sample,{label:mode==='real'?`配比 ${Math.floor(i/3)+1} · 样品 ${i%3+1}`:`模拟样品 ${i+1}`,replicate:mode==='real'?i%3+1:1});
      Object.assign(sample.parameters,{reagentA_volume:a,reagentB_volume:300-a,reagentC_volume:0});
      return sample;
    });
    const {p,r}=C.commitTask(draft),duration=C.duration(r),finishedAt=now-age;
    p.createdAt=finishedAt-duration*1000-60000;
    Object.assign(r,{status:'done',offset:duration,speed:1,createdAt:p.createdAt+60000,startedAt:finishedAt-duration*1000,anchor:finishedAt-duration*1000,finishedAt,updatedAt:finishedAt,notified:true});
    r.snapshot=C.clone(p);
    if(mode==='real')r.events=[
      {id:'demo-accepted',at:r.createdAt,kind:'accepted',detail:'实验任务已受理',source:'preview-device'},
      {id:'demo-started',at:r.startedAt,kind:'started',detail:'任务已开始执行',source:'preview-device'},
      {id:'demo-completed',at:finishedAt,kind:'completed',detail:'实验执行完成，光谱结果已归档',source:'preview-device'}
    ];
    return {p,r};
  }
  create('simulation',6,'试剂用量筛选 · 模拟实验','保持试剂总量 300 μL，比较六种 A/B 配比的模拟光谱响应；C 试剂为 0 μL，其余工艺条件一致。',7200000);
  const wet=create('real',9,'试剂用量验证 · Agent 方案','验证三种 A/B 试剂配比，每种配置 3 个独立样品；每个样品完成一次光谱采集。',3600000);
  // The completed batch is archived; the demonstration workstation is replenished.
  window.ExperimentRuntime.receiveStatus({connected:true,available:true,substrates:16,pipetteTips:96,reagentSlots:36,solutionUl:10000});
  const conditions=wet.p.samples.filter((_,i)=>i%3===0).map(s=>`${s.label.split(' · ')[0]}：A / B / C = ${C.solutionRatio(s.parameters)} μL`).join('；');
  localStorage.setItem('pvk.experiment-platform.v1',JSON.stringify({threads:[{
    id:threadId,workflowVersion:C.deviceWorkflow.version,title:'试剂用量验证方案',taskId:wet.p.id,draft:'',createdAt:wet.p.createdAt,
    messages:[
      {role:'user',text:'设计一个 9 样品湿试验：试剂总量 300 μL，A 试剂分别为 30、60、90 μL，B 试剂补足，C 为 0。每种配比做 3 个样品，其余参数一致。'},
      {role:'assistant',text:`已配置 3 种配比、共 9 个样品。${conditions}。\n\n各试剂依次旋涂，不预先混配。共同条件：${C.deviceConditions(wet.p.samples[0].parameters).slice(1).map(([label,value])=>label+' '+value).join('；')}。\n\n配置已确认并提交，可在任务配置单核对逐样品参数。`,taskId:wet.p.id},
      {role:'assistant',text:'9 个样品已完成，分别生成一份光谱数据。可在数据与分析中选择样品查看光谱及对应工艺条件。示例结果由预览适配器生成。',taskId:wet.p.id}
    ]
  }],files:[],activeId:threadId,migrated:true,filesMigrated:true}));
  C.save();
  const saved=JSON.parse(localStorage.getItem('pvk.experiments.v1'));
  if(saved?.plans.length===2&&saved?.runs.length===2)localStorage.setItem(setup.key,setup.version);
})();
