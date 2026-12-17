(function(){
  'use strict';
  const C=window.PVKExperimentCore,baseStart=C.start;
  const unavailable=()=>{throw Error('实验平台2仅支持流程模拟。');};
  function checkMode(value){if(value&&value!=='simulation')unavailable();}
  C.start=(p,mode=p.executionIntent||p.mode||'simulation')=>{checkMode(mode);checkMode(p.executionIntent);checkMode(p.mode);return baseStart(p,'simulation');};
  C.commitTask=draft=>{
    checkMode(draft.executionIntent);checkMode(draft.mode);
    const errors=C.validateDevice(draft);if(errors.length)throw Error(errors.join('；'));
    const before=C.clone(C.state);
    try{const p=C.commitDraft({...draft,mode:'simulation',executionIntent:'simulation'});p.configurationLocked=true;const r=C.start(p,'simulation');C.save();return {p,r};}
    catch(e){Object.assign(C.state,before);C.save();throw e;}
  };
  const demand=p=>({samples:C.sampleDefinitions(p).length,volume:C.sampleDefinitions(p).reduce((n,s)=>n+C.solutionVolume(s.parameters),0)});
  async function agent(request){
    const clean={...C.clone(request),records:[]};
    const boundary=window.ExperimentAgentFlow.boundaryReply(clean);
    if(boundary)return boundary;
    if(window.ExperimentAgentTransport?.request){
      const response=await window.ExperimentAgentTransport.request(clean);
      if(!response||typeof response.text!=='string')throw Error('Agent 返回内容无效');
      if(response.intent==='analyze')return {intent:'analyze',text:'本版提供方案设计与流程模拟，未生成实验测量结果。你可以查看本次方案或按要求调整参数。'};
      for(const draft of [response.proposal,response.launchDraft].filter(Boolean)){
        draft.mode=draft.executionIntent='simulation';
        const errors=C.validateDevice(draft);if(errors.length)throw Error('Agent 配方未通过校验：'+errors.join('；'));
      }
      if(response.launchDraft)response.launchMode='simulation';
      delete response.analysisContext;
      return response;
    }
    await new Promise(resolve=>setTimeout(resolve,180));
    return window.ExperimentAgentFlow.respond(clean);
  }
  window.ExperimentRuntime={status:()=>({connected:false,available:false,running:C.state.runs.some(r=>r.status==='running'),source:'flow-preview'}),assess:p=>({stock:{},need:demand(p),issues:[]}),submit:unavailable,device:()=>false,receiveStatus:unavailable,agent,downloadRaw:unavailable,transport:'flow-preview',demand};
})();
