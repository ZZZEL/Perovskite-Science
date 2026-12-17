(function () {
  'use strict';
  const C=window.PVKExperimentCore;
  const number='[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[-+]?\\d+)?';
  const titles={generate:'生成工艺',adjust:'调整工艺',launch:'发起实验',analyze:'能力说明',status:'任务状态',inspect:'查看工艺'};
  const origin=()=> '流程模拟';
  const cancelsLaunch=text=>/(?:取消|暂不|先不|不要|不再|不)(?:再|要)?(?:发起|启动|开始|提交|执行|运行)(?:.*(?:实验|模拟|仿真|湿))?/.test(text);
  function accepts(text){return !/不(?:要)?(?:采纳|采用|使用)|暂不|先不|是否|能否|不要发起|不发起|吗|[?？]/.test(text)&&/^(?:好的?[，,\s]*)?(?:请)?(?:采纳|采用|使用)(?:(?:这|此|当前|最新|上面|上述|该)|[。！!\s]*$)/.test(text.trim());}
  function classify(text){
    if(cancelsLaunch(text))return 'launch';
    if(/^(?:请)?(?:发起|开始|运行)?(?:模拟实验|模拟|仿真|湿试验|湿实验)[。！!\s]*$/.test(text.trim()))return 'launch';
    if(/(发起|启动|开始|提交|执行|运行).*(实验(?!参数|结果|记录|任务|工艺)|模拟|仿真|湿|当前|这套)|(?:做|跑)(?:个|一次|一组)?(?:湿试验|模拟|仿真|实验(?!参数|结果|记录|任务|工艺))|用.*(跑一次|做一次)/.test(text)||/^(?:那就|好的[，,]?|请)?(?:开始|执行|运行|提交|发起)(?:吧|一次)?[。！!\s]*$/.test(text.trim()))return 'launch';
    if(/修改|调整|改为|改成|改到|重新生成|优化.*(?:参数|工艺)|改进.*工艺|重新推荐.*参数/.test(text))return 'adjust';
    if(accepts(text))return /模拟|仿真|湿试验|湿实验/.test(text)?'launch':'inspect';
    if(/生成.*工艺|新建.*工艺|设计|准备.*配方|配方[\s\S]*(?:推荐|配套)|推荐[\s\S]*(?:制备|工艺).*参数/.test(text))return 'generate';
    if(/结果|峰位|强度|光谱(?:曲线|数据|结果)|材料性能|效率|哪.*更好|(?:比较|对比).*效果|实验数据|测量数据/.test(text))return 'analyze';
    if(/状态|进度|完成|结束|还要多久|概览|整体情况/.test(text))return 'status';
    if(/查看|配置|条件|工艺|参数|方案/.test(text))return 'inspect';
    if(/μL|uL|微升|reagent[A-C]_volume/.test(text))return 'generate';
    if(/分析|解读|光谱|原因|为什么/.test(text))return 'analyze';
    return null;
  }
  // Kept for interface compatibility; this edition never supplies measurement context.
  function capture(){return [];}
  function selectAnalysisTargets(text,targets=[]){return {targets};}
  function boundaryReply(request){
    const intent=request.intent||classify(request.text||'');
    if(intent==='analyze')return {intent,text:'本次任务提供方案与流程模拟，未生成实验测量结果，暂不提供光谱解读、性能比较或基于结果的优化。你可以查看本次配方与工艺参数，或明确指定需要调整的参数。',taskId:request.plan?.id};
    if(intent!=='status')return null;
    const p=request.plan,r=C.run(request.runId)||(p?.id?C.latestRun(p.id):null);
    if(!r)return {intent,text:p?'当前方案尚未发起实验。可以先查看工艺参数，再核对并提交。':'可前往实验任务查看进度，或在任务详情中讨论方案。',configuration:p?C.clone(p):undefined,taskId:p?.id};
    const labels={running:'模拟中',done:'模拟已完成',partial:'模拟部分完成',failed:'模拟异常',paused:'模拟已暂停',queued:'等待模拟',cancelled:'模拟已取消'};
    const completed=r.samples.filter(s=>C.sampleState(r,s).status==='done').length;
    return {intent,text:'“'+(p?.title||r.snapshot.title)+'”当前状态：'+(labels[r.status]||'待模拟')+'。共 '+r.samples.length+' 个样品，已完成 '+completed+' 个样品的流程模拟。'+(r.status==='done'?'可以回看任务配置单或复用配置。':'可在任务详情查看模拟过程。')+'本次模拟不生成实验测量结果。',taskId:r.planId};
  }
  function parse(text) {
    const values = {}, match = pattern => text.match(new RegExp(pattern,'i'));
    for (const [key] of C.deviceFields) {
      const m = match('(?:^|[\\s,，;；])'+key+'\\s*[:=：]\\s*([^\\s,，;；]+)');
      if (m) values[key] = new RegExp('^'+number+'$','i').test(m[1])?Number(m[1]):NaN;
    }
    for (const k of ['A','B','C']) {
      const m = match(k+'\\s*(?:试剂(?:用量)?|液)?\\s*(?:[:=：]|为|是|改为|改成)?\\s*('+number+')\\s*(?:μL|uL|微升)');
      if (m) values['reagent'+k+'_volume'] = Number(m[1]);
      const both = match('旋涂\\s*'+k+'(?:程序)?\\s*('+number+')\\s*rpm\\s*(?:[×x*/，,]|持续)?\\s*('+number+')\\s*s');
      if (both) {values['spin_speed_'+k]=Number(both[1]);values['spin_duration_'+k]=Number(both[2]);}
      for (const [part,word,unit] of [['speed','转速','rpm'],['duration','时长','(?:s|秒)']]) {
        const m = match('旋涂\\s*'+k+'\\s*'+word+'\\s*(?:改为|改成|为|[:=：])?\\s*('+number+')\\s*'+unit);
        if(m) values['spin_'+part+'_'+k]=Number(m[1]);
      }
    }
    for (const [key,pattern] of [
      ['shake_temperature','振荡(?:温度)?'],['shake_speed','振荡(?:转速)?'],
      ['int_ms','积分(?:时间)?'],['avg_cnt','平均(?:次数)?'],['capture_times','采集(?:次数)?'],['interval_sec','采集间隔']
    ]) {
      const unit = {shake_temperature:'(?:°\\s*C|℃|摄氏度)',shake_speed:'rpm',int_ms:'(?:ms|毫秒)',avg_cnt:'次',capture_times:'次',interval_sec:'(?:s|秒)'}[key];
      const m=match(pattern+'\\s*(?:改为|改成|为|[:=：])?\\s*('+number+')\\s*'+unit);
      if(m) values[key]=Number(m[1]);
    }
    return values;
  }
  function draftFrom(base, threadId) {
    const d = base?.parameterSchema ? C.clone(base) : C.prepareDraft({label:'实验 Agent'},base);
    if (base?.id) d.parentId=base.id;
    for(const key of ['id','version','createdAt','selectedRun','configurationLocked','deletedAt']) delete d[key];
    d.source={...d.source,label:'实验 Agent',agentThreadId:threadId,provider:'preview-agent'};
    d.samples=d.samples.map(s=>({...s,parameters:C.clone(s.parameters)}));
    d.mode=d.executionIntent='simulation';
    return d;
  }
  function changed(before, after) {
    return after.samples.flatMap((s,i)=>C.deviceFields.flatMap(([key,label,unit])=>{
      const old=before?.samples?.[i]?.parameters?.[key];
      return old!==undefined && old!==s.parameters[key]?[{sample:s.label,key,label,unit,before:old,after:s.parameters[key]}]:[];
    }));
  }
  async function respond(request){
    const text=request.text||'',intent=request.intent||classify(text),base=request.draft||request.proposal||request.plan;
    const boundary=boundaryReply(request);if(boundary)return boundary;
    if(intent==='inspect'&&accepts(text))return base?{intent,accepted:true,text:'已采纳，保留这版工艺和全部样品参数。'}:{intent,text:'还没有可采纳的工艺，请先提供配方生成工艺。'};
    if(intent==='inspect')return {intent,text:base?'当前工艺如下。':'请先提供配方生成工艺。已有方案可在任务详情中复用配置。',configuration:base?C.clone(base):undefined,taskId:request.plan?.id};
    if(!intent)return {text:'可以提供配方生成工艺、按指定数值调整参数，或核对方案后发起实验。'};
    if(intent==='launch'){
      if(cancelsLaunch(text))return {intent,launchCancelled:true,text:'已取消发起实验，当前工艺保留。'};
      if(!base)return {intent,text:'还没有可发起实验的工艺。请先提供配方生成工艺，或前往任务详情复用配置。'};
      if(base.legacyReuse||!C.isDevicePlan(base))return {intent,text:'这份工艺使用旧版参数，请先通过“复用配置”核对工艺，再发起实验。'};
      const d=draftFrom(base,request.threadId);d.mode=d.executionIntent='simulation';
      const issues=C.validateDevice(d);if(issues.length)return {intent,text:'暂不能发起实验：'+issues.join('；')};
      return {intent,text:(/湿试验|湿实验|真实/.test(text)?'湿实验设备暂未接入，当前可发起模拟实验。':'')+'已保留 '+d.samples.length+' 个样品的工艺参数，请从第一步核对实验方式，再确认配置并发起实验。',launchDraft:d,launchMode:'simulation'};
    }
    if(intent==='adjust'&&!base)return {intent,text:'请先生成一版工艺，再说明需要调整的参数。已有方案可在任务详情中复用配置。'};
    if(/Cs\s*\d|Cs.*[%％]|退火|浓度|激发波长/.test(text))return {intent,text:'当前工艺暂不支持设置 Cs 摩尔比例、退火、浓度或激发波长。请提供 A/B/C 试剂用量，或调整页面中列出的旋涂、振荡与光谱采集参数。'};
    if(/第?[一二三123]段/.test(text))return {intent,text:'请按页面名称指定“旋涂 A、B 或 C”的转速和时长，避免选错参数。'};
    const values=parse(text),incoming=intent==='adjust'?base:request.draft;
    if(intent==='generate'&&!incoming&&!Object.keys(values).some(k=>k.startsWith('reagent')))return {intent,text:'请先提供配方中的 A/B/C 试剂用量（μL）。其余条件可先提供一版起始建议。'};
    if(intent==='adjust'&&!Object.keys(values).length)return {intent,text:'请明确需要修改的参数，例如“旋涂 B 转速改为 3000 rpm，旋涂 B 时长改为 40 s”。当前版本支持按指定数值调整方案。'};
    const d=draftFrom(incoming,request.threadId),before=C.clone(d);
    d.objective=incoming?.objective||text.slice(0,300);
    d.executionIntent=d.mode='simulation';
    const count=text.match(/(\d+)\s*(?:个)?样品/),repeat=text.match(/每(?:种|组)(?:配比)?(?:做)?\s*(\d+)\s*(?:个)?样品/);
    const gradient=text.match(/A\s*(?:试剂)?\s*(?:用量)?\s*分别为\s*([\d.、，,\s]+)\s*(?:μL|uL|微升)/i),total=text.match(new RegExp('(?:试剂)?总量\\s*('+number+')\\s*(?:μL|uL|微升)','i'));
    let amounts=gradient?gradient[1].split(/[、，,\s]+/).filter(Boolean).map(Number):null;
    const n=amounts?amounts.length*Number(repeat?.[1]||1):count&&intent==='generate'?Number(count[1]):d.samples.length;
    if(!Number.isSafeInteger(n)||n<1||n>96)return {intent,text:'请指定 1–96 个样品。'};
    if(n!==d.samples.length||amounts)d.samples=Array.from({length:n},(_,i)=>({...C.newSample(d.samples[Math.min(i,d.samples.length-1)]),label:amounts?`配比 ${Math.floor(i/Number(repeat?.[1]||1))+1} · 样品 ${i%Number(repeat?.[1]||1)+1}`:`样品 ${i+1}`}));
    const target=text.match(/(?:仅|只)(?:修改|调整)?\s*(?:第\s*)?(\d+)\s*(?:号|个)?样品/);
    if(target&&Number(target[1])>d.samples.length)return {intent,text:'指定的样品不在当前工艺中，请核对样品编号。'};
    d.samples.forEach((s,i)=>{
      if(target&&i!==Number(target[1])-1)return;
      Object.assign(s.parameters,values);
      if(amounts)s.parameters.reagentA_volume=amounts[Math.floor(i/Number(repeat?.[1]||1))];
      if(total&&/B\s*(?:试剂)?\s*补足/.test(text))s.parameters.reagentB_volume=Number(total[1])-s.parameters.reagentA_volume-s.parameters.reagentC_volume;
    });
    const issues=C.validateDevice(d);if(issues.length)return {intent,text:'这些条件尚不能提交：'+issues.join('；')+'。请调整后继续。'};
    const changes=intent==='adjust'?changed(before,d):[];
    if(intent==='generate'&&!incoming)d.title=amounts?'A/B 试剂用量对照':'薄膜制备工艺';
    const explicit=new Set(Object.keys(values));
    const startingConditions=C.deviceFields.some(([key])=>!explicit.has(key)&&!['capture_times','interval_sec'].includes(key)&&!(amounts&&key==='reagentA_volume')&&!(total&&key==='reagentB_volume'));
    const generation=amounts?'已整理为 '+amounts.length+' 种配比，每种 '+Number(repeat?.[1]||1)+' 个样品，共 '+d.samples.length+' 个样品。试剂总量和其余条件保持一致。':'针对 A / B / C = '+C.solutionRatio(d.samples[0].parameters)+' μL 的配方，已整理以下完整工艺，共 '+d.samples.length+' 个样品。';
    const q=d.samples[0].parameters;
    return {intent,text:intent==='adjust'?(changes.length?'已按要求更新 '+[...new Set(changes.map(c=>c.sample))].join('、')+'。其余参数保持不变，差异列在下方。':'当前参数已符合要求，无需修改。'):generation+(startingConditions?' 这是一套待验证的起始参数，不能仅凭配方确定最佳工艺。':''),
      ...(!amounts&&intent==='generate'?{sections:[{title:'配套参数',text:'旋涂 A：'+q.spin_speed_A+' rpm / '+q.spin_duration_A+' s；旋涂 B：'+q.spin_speed_B+' rpm / '+q.spin_duration_B+' s；旋涂 C：'+q.spin_speed_C+' rpm / '+q.spin_duration_C+' s。振荡条件为 '+q.shake_temperature+' °C、'+q.shake_speed+' rpm；PL 积分 '+q.int_ms+' ms、平均 '+q.avg_cnt+' 次，方案设定每个样品采集一次；本版仅预演执行流程，不生成光谱或材料性能结果。'}]}:{}),proposal:d,changes};
  }
  window.ExperimentAgentFlow={classify,capture,selectAnalysisTargets,respond,boundaryReply,draftFrom,titles,origin};
})();
