(function(){
  'use strict';
  const C=window.PVKExperimentCore;
  const unavailable=()=>{throw Error('本版提供方案设计与流程模拟，不提供实验数据操作。');};
  const prepare=C.prepareDraft;
  C.prepareDraft=(source,parent)=>{const d=prepare(source,parent);if(parent)d.samples=d.samples.map(s=>({...s,originSampleId:s.id,id:'sample-'+crypto.randomUUID()}));return d;};
  window.ExperimentRecords={manual:()=>false,completeness:()=>({steps:0,evidence:false}),data:()=>[],importFile:unavailable,download:unavailable,conclusion:unavailable};
})();
