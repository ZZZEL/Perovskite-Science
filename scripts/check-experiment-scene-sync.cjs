const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');let now=1800000000000;
const ctx={window:{},crypto:require('node:crypto').webcrypto,Date:class extends Date{static now(){return now;}},localStorage:{getItem(){return null;},setItem(){}},console};
for(const name of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime','lab-mechanisms','experiment-scene'])vm.runInNewContext(fs.readFileSync(path.join(root,'assets',name+'.js'),'utf8'),ctx);
const C=ctx.window.PVKExperimentCore,S=ctx.window.ExperimentScene;
assert.equal(S.selectRun(),null);
const draft=C.prepareDraft();draft.mode=draft.executionIntent='simulation';draft.samples=draft.samples.slice(0,2);const {r}=C.commitTask(draft);r.speed=0;
assert.equal(S.selectRun().id,r.id);
const snapshot=JSON.stringify(r.snapshot);
for(const sample of r.samples){
  for(const [index,[a,b]] of sample.windows.entries()){
    r.offset=(a+b)/2;const frame=S.frameFor(r);
    assert.equal(frame.sampleId,sample.id);assert.equal(frame.step,index);assert.ok(frame.time>=0&&frame.time<=frame.workflow.duration);assert.ok(frame.active);
    const pose=frame.workflow.pose(frame.time);assert.ok(pose.robotTarget.every(Number.isFinite));
    assert.equal(S.frameFor(r).time,frame.time,'Same execution clock gives the same pose on both pages');
  }
  r.offset=(sample.recoveryWindow[0]+sample.recoveryWindow[1])/2;
  assert.equal(S.frameFor(r).sampleId,sample.id);assert.ok(S.frameFor(r).time>S.frameFor(r).workflow.duration-40);
}
assert.equal(JSON.stringify(r.snapshot),snapshot,'Visual mapping never mutates configuration');
r.status='queued';assert.equal(S.selectRun(),null);assert.equal(S.frameFor(r),null);
r.status='running';r.offset=20;
const real={...C.clone(r),id:'wet',mode:'real',channel:'device-preview',createdAt:now+10};C.state.runs.push(real);
assert.equal(S.selectRun().id,'wet','Physical execution takes precedence over independent simulations');
real.status='done';assert.equal(S.selectRun().id,r.id);
r.offset=C.duration(r);assert.equal(S.selectRun(),null,'Completion restores the home preview before next status tick');
r.status='done';assert.equal(S.frameFor(r).time,S.frameFor(r).workflow.duration);
const legacy=C.createPlan();legacy.parameters.repeats=1;const old=C.start(legacy,'simulation');old.speed=0;
for(const [i,[a,b]] of old.samples[0].windows.entries()){old.offset=(a+b)/2;const frame=S.frameFor(old);assert.equal(frame.step,i);assert.ok(Number.isFinite(frame.time));}
console.log('PASS: shared poses across samples/stages, recovery, legacy timelines, real-task priority, queued/completed fallback and immutable parameters.');
