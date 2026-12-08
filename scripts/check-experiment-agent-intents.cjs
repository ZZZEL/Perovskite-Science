const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const memory=new Map();
const ctx={window:{},crypto:require('node:crypto').webcrypto,Date,setTimeout,
  localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)}};
for(const file of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime'])
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/'+file+'.js'),'utf8'),ctx);
const C=ctx.window.PVKExperimentCore,F=ctx.window.ExperimentAgentFlow,R=ctx.window.ExperimentRuntime;
const plain=x=>JSON.parse(JSON.stringify(x));
(async()=>{
  const initial=plain(C.state);
  for(const [text,intent] of [['给配方生成工艺','generate'],['调整当前工艺','adjust'],['用这套参数发起模拟实验','launch'],['发起湿试验','launch'],['对比结果并给出建议','analyze']])assert.equal(F.classify(text),intent);
  assert.equal((await R.agent({text:'查看实验结果'})).proposal,undefined);
  assert.match((await R.agent({text:'调整旋涂 B 转速改为 2000 rpm'})).text,/先关联/);
  const first=await R.agent({threadId:'test',text:'给配方生成工艺：A试剂 60 μL，B试剂 240 μL，C试剂 0 μL，共 3 个样品。'});
  assert.equal(first.intent,'generate');assert.equal(first.proposal.samples.length,3);
  assert.equal(first.proposal.samples[0].parameters.reagentA_volume,60);
  const original=plain(first.proposal);
  for(const text of ['采纳这版','采用当前工艺','采纳']){
    const accepted=await R.agent({proposal:first.proposal,text});
    assert.equal(accepted.accepted,true);assert.equal(accepted.launchDraft,undefined);assert.equal(accepted.proposal,undefined);
  }
  assert.notEqual((await R.agent({proposal:first.proposal,text:'不采纳这版'})).accepted,true);
  assert.notEqual((await R.agent({text:'采纳这版'})).accepted,true);
  const unspecified=await R.agent({proposal:first.proposal,text:'发起实验'});
  assert.equal(unspecified.launchMode,null);
  assert.ok(unspecified.launchDraft);
  for(const title of ['配比筛选 · 湿试验','旋涂验证 · 模拟实验']){
    const quoted=await R.agent({proposal:{...first.proposal,title},text:'使用“'+title+'”这套工艺发起实验。'});
    assert.equal(quoted.launchMode,null,'A referenced process title must not choose the experiment type');
    const explicit=await R.agent({proposal:{...first.proposal,title},text:'使用“'+title+'”这套工艺发起湿试验。'});
    assert.equal(explicit.launchMode,'real');
  }
  for(const text of ['开始吧','执行一次','做个湿试验','运行仿真'])assert.equal(F.classify(text),'launch',text);
  for(const text of ['取消发起实验','不要发起湿试验','暂不开始模拟实验']){
    const cancelled=await R.agent({proposal:first.proposal,text});
    assert.equal(cancelled.launchCancelled,true,text);assert.equal(cancelled.launchDraft,undefined,text);
  }
  const ambiguous=await R.agent({proposal:first.proposal,text:'发起模拟实验或湿试验'});
  assert.equal(ambiguous.launchMode,null);
  const preferred=await R.agent({proposal:first.proposal,text:'不要模拟，发起湿试验'});
  assert.equal(preferred.launchMode,'real');
  for(const [text,mode] of [['模拟实验','simulation'],['湿试验','real'],['采纳这版并发起模拟实验','simulation']]){
    const launched=await R.agent({proposal:first.proposal,text});assert.equal(launched.launchMode,mode);assert.match(launched.text,/3 个样品/);
    assert.deepEqual(plain(C.devicePayload(launched.launchDraft)),plain(C.devicePayload(first.proposal)));
  }
  const next=await R.agent({threadId:'test',proposal:first.proposal,text:'调整当前工艺：旋涂 B 转速改为 2500 rpm，旋涂 B 时长改为 40 s，其余参数保持不变。'});
  assert.equal(next.intent,'adjust');assert.equal(next.changes.length,6);
  for(const sample of next.proposal.samples){assert.equal(sample.parameters.spin_speed_B,2500);assert.equal(sample.parameters.spin_duration_B,40);assert.equal(sample.parameters.reagentA_volume,60);assert.equal(sample.parameters.int_ms,300);}
  assert.deepEqual(plain(first.proposal),original);
  const one=await R.agent({proposal:next.proposal,text:'仅调整第2个样品，旋涂 B 转速改为 2800 rpm'});
  assert.equal(one.proposal.samples.length,3);assert.equal(one.proposal.samples[0].parameters.spin_speed_B,2500);assert.equal(one.proposal.samples[1].parameters.spin_speed_B,2800);
  const grouped=await R.agent({threadId:'test',text:'设计一个 9 样品湿试验：试剂总量 300 μL，A试剂分别为 30、60、90 μL，B试剂补足，C试剂 0 μL，每种配比做 3 个样品。'});
  assert.deepEqual(plain(grouped.proposal.samples.map(s=>s.parameters.reagentA_volume)),[30,30,30,60,60,60,90,90,90]);
  assert.deepEqual(plain(grouped.proposal.samples.map(s=>s.parameters.reagentB_volume)),[270,270,270,240,240,240,210,210,210]);
  for(const text of ['设计 A试剂-5 μL','设计 旋涂 B2.5 rpm × 30 s','设计 reagentA_volume="12"','设计 spin_speed_B=-12','设计 采集2次','设计 int_ms=null','设计 退火120℃']){
    const reply=await R.agent({proposal:first.proposal,draft:first.proposal,text});assert.equal(reply.proposal,undefined,text);
  }
  for(const [text,mode] of [['用当前工艺发起模拟实验','simulation'],['用当前工艺发起湿试验','real']]){
    const result=await R.agent({threadId:'test',proposal:next.proposal,text});assert.equal(result.intent,'launch');assert.equal(result.launchMode,mode);assert.deepEqual(plain(C.devicePayload(result.launchDraft)),plain(C.devicePayload(next.proposal)));
  }
  assert.deepEqual(plain(C.state),initial,'Suggestions and launch preparation never execute or create tasks');
  const large=await R.agent({text:'给配方生成工艺：A试剂 60 μL，B试剂 240 μL，C试剂 0 μL，共 17 个样品。'});
  const oversizedWet=await R.agent({proposal:large.proposal,text:'发起湿试验'});
  assert.ok(oversizedWet.launchDraft);assert.equal(oversizedWet.launchMode,'real');assert.equal(oversizedWet.launchDraft.executionIntent,undefined,'Type-specific validation is deferred to final confirmation');
  const wet=await R.agent({threadId:'test',proposal:next.proposal,text:'用当前工艺发起湿试验'});
  const confirmed=C.commitTask({...wet.launchDraft,mode:'real',executionIntent:'real',unifiedCreation:true});
  assert.equal(confirmed.r.channel,'device-preview');assert.equal(confirmed.r.source,'preview-device');
  assert.deepEqual(plain(C.devicePayload(confirmed.r.snapshot)),plain(C.devicePayload(next.proposal)));
  assert.deepEqual(plain(first.proposal),original,'Wet confirmation preserves the original suggestion');
  confirmed.r.offset=C.duration(confirmed.r);C.update();
  assert.equal(F.capture([{runId:confirmed.r.id,sampleId:confirmed.r.samples[0].id}])[0].source,'preview-device');
  const {p,r}=C.commitTask({...next.proposal,mode:'simulation',executionIntent:'simulation'});
  r.offset=C.duration(r);C.update();
  r.samples[1].parameters.reagentA_volume=90;
  const source=plain(r),refs=r.samples.slice(0,2).map(s=>({runId:r.id,sampleId:s.id})),records=F.capture(refs);
  const answer=await R.agent({plan:p,records,text:'对比这两个样品，解读原因并给出建议'});
  assert.equal(answer.intent,'analyze');assert.equal(answer.analysisContext[0].runId,r.id);
  assert.ok(answer.sections.some(s=>s.title.startsWith('参数对比')&&s.text.includes('60 → 90')));
  assert.ok(answer.sections.some(s=>s.title==='原因解读'&&s.text.includes('演示')));
  assert.equal(answer.proposal,undefined);assert.deepEqual(plain(r),source,'Analysis must not mutate actual configuration or results');
  const single=await R.agent({records:records.slice(0,1),text:'解读当前样品结果'});assert.ok(single.sections.some(s=>s.title==='对应工艺'));
  const fromRecord=await R.agent({records:records.slice(0,1),text:'旋涂 B 转速改为 2700 rpm'});
  assert.equal(fromRecord.proposal.parentId,p.id);assert.equal(fromRecord.proposal.samples[0].parameters.spin_speed_B,2700);
  const cross=F.capture([{runId:confirmed.r.id,sampleId:confirmed.r.samples[0].id},refs[0]]);
  const select=text=>F.selectAnalysisTargets(text,refs,r.id);
  assert.deepEqual(plain(select('分析第3个样品').targets),[{runId:r.id,sampleId:r.samples[2].id}]);
  assert.deepEqual(plain(select('对比样品 1 和 3').targets),plain([refs[0],{runId:r.id,sampleId:r.samples[2].id}]));
  assert.deepEqual(plain(select('把对比样品换成样品 3').targets),plain([refs[0],{runId:r.id,sampleId:r.samples[2].id}]));
  assert.deepEqual(plain(select('再加上样品 3').targets),plain([...refs,{runId:r.id,sampleId:r.samples[2].id}]));
  assert.deepEqual(plain(select('取消对比').targets),plain([refs[0]]));
  assert.deepEqual(plain(select('仅调整第3个样品，旋涂 B 转速改为 2700 rpm').targets),plain(refs));
  assert.ok(select('分析第99个样品').error);
  const crossRefs=cross.map(x=>({runId:x.runId,sampleId:x.sampleId}));
  assert.ok(F.selectAnalysisTargets('分析样品 1',crossRefs,r.id).error,'Ambiguous cross-run references require clarification');
  const previousTitle=confirmed.r.snapshot.title;confirmed.r.snapshot.title='湿试验样例';
  assert.deepEqual(plain(F.selectAnalysisTargets('解读湿试验样例的样品 2',crossRefs,r.id).targets),[{runId:confirmed.r.id,sampleId:confirmed.r.samples[1].id}]);
  confirmed.r.snapshot.title=previousTitle;
  const unclear=await R.agent({plan:confirmed.p,records:cross,text:'旋涂 B 转速改为 2900 rpm'});
  assert.equal(unclear.proposal,undefined);assert.ok(unclear.pendingAdjustment);
  const selected=await R.agent({plan:confirmed.p,records:cross,pendingAdjustment:unclear.pendingAdjustment,text:'第 2 个实验'});
  assert.equal(selected.proposal.parentId,p.id);assert.equal(selected.proposal.samples[0].parameters.spin_speed_B,2900);
  const named=await R.agent({records:cross,text:'基于第一个实验，旋涂 B 转速改为 2600 rpm'});
  assert.equal(named.proposal.parentId,confirmed.p.id);assert.equal(named.proposal.samples[0].parameters.spin_speed_B,2600);
  assert.deepEqual(plain(r),source,'Chat adjustments preserve the source run');
  const pending=await R.agent({records:[{...records[0],resultReady:false}],text:'分析结果'});assert.ok(pending.sections.some(s=>s.text.includes('等待')));
  ctx.window.ExperimentAgentTransport={request:async request=>{assert.equal(request.records[1].sampleId,records[1].sampleId);return {text:'live',intent:'analyze'};}};
  assert.equal((await R.agent({records,text:'分析结果'})).text,'live');
  ctx.window.ExperimentAgentTransport.request=async()=>{throw Error('network');};await assert.rejects(R.agent({text:'生成工艺'}),/network/);
  ctx.window.ExperimentAgentTransport.request=async()=>({text:'invalid',launchDraft:{...original,samples:[]}});await assert.rejects(R.agent({text:'发起模拟实验'}),/校验/);
  console.log('PASS: four intents; grouped recipes; immutable revision; sample-scoped changes; confirmation-only launch; snapshot-grounded analysis; missing-data handling; transport context and failures.');
})().catch(e=>{console.error(e);process.exitCode=1;});
