const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const memory=new Map(),ctx={window:{},crypto:require('node:crypto').webcrypto,Date,setTimeout,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)}};
for(const file of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime','experiment-agent-cases'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/'+file+'.js'),'utf8'),ctx);
const C=ctx.window.PVKExperimentCore,F=ctx.window.ExperimentAgentFlow,K=ctx.window.ExperimentAgentCases;
const snapshot=()=>JSON.stringify(C.state),plain=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 assert.deepEqual(Array.from(K.list,x=>x.id),['generate','adjust','analyze']);
 assert.equal(K.prepare('launch'),null,'Launch is a transition, not a case');
 assert.equal(K.prepare('analyze').taskId,null,'Analysis never silently chooses a task');
 const before=snapshot(),spec=K.prepare('generate');
 let proposal=null,launch;
 for(const step of spec.steps){
  assert.equal(F.classify(step.text),step.intent,step.text);
  const reply=await F.respond({text:step.text,proposal});assert.ok(reply[step.expect],step.text);
  proposal=reply.proposal||proposal;if(reply.launchDraft)launch=reply;
 }
 assert.equal(proposal.samples.length,3);
 assert.ok(proposal.samples.every(s=>s.parameters.reagentA_volume===60&&s.parameters.reagentB_volume===240&&s.parameters.reagentC_volume===0));
 assert.ok(proposal.samples.every(s=>C.deviceFields.every(([key])=>Number.isFinite(s.parameters[key]))));
 assert.equal(launch.launchMode,null);
 assert.deepEqual(plain(C.devicePayload(launch.launchDraft)),plain(C.devicePayload(proposal)));
 assert.equal(snapshot(),before,'Advice and launch preparation cannot submit tasks');
 const adjustment=K.prepare('adjust'),original=JSON.stringify(adjustment.baseline);
 let revised=adjustment.baseline;
 for(const step of adjustment.steps){
  assert.equal(F.classify(step.text),step.intent,step.text);
  const reply=await F.respond({text:step.text,proposal:revised});assert.ok(reply[step.expect]);
  if(reply.proposal){
   assert.ok(reply.changes.length>0,'Agent must propose changes, without user supplying new values');
   assert.ok(reply.sections.some(s=>s.title==='下一轮工艺建议'));
   reply.proposal.samples.forEach((s,i)=>{
    for(const key of ['reagentA_volume','reagentB_volume','reagentC_volume','int_ms','avg_cnt'])assert.equal(s.parameters[key],revised.samples[i].parameters[key]);
    assert.notEqual(s.parameters.spin_speed_B,revised.samples[i].parameters.spin_speed_B);
    assert.notEqual(s.parameters.spin_duration_B,revised.samples[i].parameters.spin_duration_B);
   });
   revised=reply.proposal;
  }
  if(reply.launchDraft){assert.equal(reply.launchMode,'real');assert.deepEqual(plain(C.devicePayload(reply.launchDraft)),plain(C.devicePayload(revised)));}
 }
 assert.equal(JSON.stringify(adjustment.baseline),original);assert.equal(snapshot(),before);
 const missing=await F.respond({text:K.prepare('analyze').steps[0].text});assert.equal(missing.analysisContext,undefined);assert.match(missing.text,/关联/);
 const first=C.commitTask(proposal),other=C.commitTask({...proposal,title:'另一个任务'});
 for(const item of [first,other]){item.r.offset=C.duration(item.r);C.update();}
 const analysis=K.prepare('analyze',null,first.p.id);
 assert.equal(analysis.taskId,first.p.id);
 assert.equal(K.prepare('analyze').taskId,null,'Even with records present, the user chooses the task');
 let targets=first.r.samples.map(s=>({runId:first.r.id,sampleId:s.id}));
 const recordBefore=snapshot();
 for(const step of analysis.steps){
  assert.equal(F.classify(step.text),step.intent,step.text);
  const selection=F.selectAnalysisTargets(step.text,targets,first.r.id);assert.ok(!selection.error,selection.error);targets=selection.targets;
  const reply=await F.respond({text:step.text,records:F.capture(targets),plan:first.p});
  assert.ok(reply.analysisContext);assert.ok(reply.analysisContext.every(r=>r.taskId===first.p.id));assert.equal(reply.proposal,undefined);
  if(/概览/.test(step.text)){assert.equal(reply.analysisContext.length,3);assert.ok(reply.sections.some(s=>s.title==='任务记录'&&s.text.includes('3 个')));}
  if(/重点对比/.test(step.text))assert.equal(reply.analysisContext.length,2);
 }
 assert.equal(snapshot(),recordBefore,'Analysis cannot rewrite source data');
 const all=F.selectAnalysisTargets('再概览全部样品',targets,first.r.id);assert.equal(all.targets.length,3);
 const pending=await F.respond({text:'任务完成了多少？',records:F.capture(all.targets).map(r=>({...r,resultReady:false})),plan:first.p});assert.match(pending.sections[0].text,/0 个/);
 const src=fs.readFileSync(path.join(__dirname,'../assets/experiment-agent.js'),'utf8');assert.doesNotMatch(src,/<details|<summary|<pre/);
 console.log('PASS: three cases, four intents, fixed recipe, feedback-based full process, launch transitions, user-selected task analysis and source preservation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
