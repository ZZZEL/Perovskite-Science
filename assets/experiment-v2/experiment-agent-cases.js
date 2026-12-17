(function () {
  'use strict';
  const C=window.PVKExperimentCore,F=window.ExperimentAgentFlow;
  const list=[
    {id:'generate',label:'配方生成工艺',title:'固定配方的工艺方案'},
    {id:'adjust',label:'调整工艺参数',title:'按指定数值调整工艺'}
  ];
  const step=(text,intent,expect)=>({text,intent,expect});
  function prepare(id,base,taskId){
    const entry=list.find(x=>x.id===id);if(!entry)return null;
    if(id==='generate')return {...entry,steps:[
      step('我的配方是 A 试剂 60 μL、B 试剂 240 μL、C 试剂 0 μL，总量 300 μL。配方已经确定，请为它推荐一套完整的薄膜制备与 PL 光谱采集参数，配置 3 个相同条件的样品。','generate','proposal'),
      step('采用这套完整参数，发起实验。','launch','launchDraft')
    ]};
    const baseline=base&&C.isDevicePlan(base)?F.draftFrom(base,'demo-case'):F.draftFrom(null,'demo-case');
    if(!base){
      baseline.title='固定配方的工艺方案';
      baseline.samples=Array.from({length:3},(_,i)=>{
        const sample=C.newSample();sample.label='样品 '+(i+1);
        Object.assign(sample.parameters,{reagentA_volume:60,reagentB_volume:240,reagentC_volume:0,spin_speed_B:4000,spin_duration_B:20});
        return sample;
      });
    }
    return {...entry,baseline,taskId:taskId||null,steps:[
      step('请保持当前配方和其他参数不变，将所有样品的旋涂 B 转速改为 3000 rpm，旋涂 B 时长改为 40 s，给出调整后的完整工艺方案。','adjust','proposal'),
      step('采用调整后的这套参数，发起实验。','launch','launchDraft')
    ]};
  }
  window.ExperimentAgentCases={list,prepare,analysisSteps:()=>[]};
})();
