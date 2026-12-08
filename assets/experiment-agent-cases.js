(function () {
  'use strict';
  const C=window.PVKExperimentCore,F=window.ExperimentAgentFlow;
  const list=[
    {id:'generate',label:'配方生成工艺',title:'固定配方的工艺建议'},
    {id:'adjust',label:'调整已有工艺',title:'根据制膜效果调整工艺'},
    {id:'analyze',label:'分析结果',title:'关联任务的结果分析'}
  ];
  const step=(text,intent,expect)=>({text,intent,expect});
  function analysisSteps(taskId){
    const run=taskId&&C.latestRun(taskId),samples=run?.samples||[];
    const first=samples[0],second=samples.slice(1).find(s=>C.deviceFields.some(([key])=>!['int_ms','avg_cnt','capture_times','interval_sec'].includes(key)&&s.parameters[key]!==first.parameters[key]))||samples[1],quote=s=>'“'+s.label+'”';
    return [
      step('请概览我关联的实验任务：有哪些样品完成了表征，光谱结果有什么特点？请结合对应的工艺参数解读。','analyze','analysisContext'),
      step(first&&second?'请重点对比'+quote(first)+'和'+quote(second)+'：哪些工艺参数不同，峰位与 PL 强度有什么变化？能据此判断哪套工艺更好吗？':'请结合这项任务中已有的样品参数和光谱结果，解释差异可能来自哪里；没有记录的原因请不要推断。','analyze','analysisContext'),
      step('根据刚才的结果，下一轮怎样安排对照，才能验证可能的原因？请说明应保持哪些条件一致。','analyze','analysisContext')
    ];
  }
  function prepare(id,base,taskId){
    const entry=list.find(x=>x.id===id);if(!entry)return null;
    if(id==='generate')return {...entry,steps:[
      step('我的配方是 A 试剂 60 μL、B 试剂 240 μL、C 试剂 0 μL，总量 300 μL。配方已经确定，请为它推荐一套完整的薄膜制备与 PL 光谱采集参数，先做 3 个相同条件的样品验证重复性。','generate','proposal'),
      step('采用这套完整参数，发起实验。','launch','launchDraft')
    ]};
    if(id==='analyze')return {...entry,taskId:taskId||null,steps:analysisSteps(taskId)};
    const baseline=base&&C.isDevicePlan(base)?F.draftFrom(base,'demo-case'):F.draftFrom(null,'demo-case');
    if(!base){
      baseline.title='固定配方的制膜工艺';
      baseline.samples=Array.from({length:3},(_,i)=>{
        const sample=C.newSample();sample.label='样品 '+(i+1);
        Object.assign(sample.parameters,{reagentA_volume:60,reagentB_volume:240,reagentC_volume:0,spin_speed_B:4000,spin_duration_B:20});
        return sample;
      });
    }
    const q=baseline.samples[0].parameters;
    return {...entry,baseline,taskId:taskId||null,steps:[
      step('这个配方已经有一套工艺：'+C.deviceConditions(q).map(([label,value])=>label+' '+value).join('；')+'。上一轮试做后，我观察到膜面不均匀，效果不理想。请分析可能原因，在不改配方的前提下调整工艺，并给出下一轮可用的完整实验参数。','adjust','proposal'),
      step('采用调整后的这套参数，发起湿试验。','launch','launchDraft')
    ]};
  }
  window.ExperimentAgentCases={list,prepare,analysisSteps};
})();
