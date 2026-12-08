const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
let wall=1800000000000,mono=0,saved=null;
function runtime(){
  const ctx={window:{},crypto:require('node:crypto').webcrypto,Date:class extends Date{static now(){return wall;}},performance:{now:()=>mono},localStorage:{getItem:key=>key==='pvk.experiments.v1'?saved:null,setItem:(key,value)=>{if(key==='pvk.experiments.v1')saved=value;}},console};
  const load=name=>vm.runInNewContext(fs.readFileSync(path.join(root,'assets',name+'.js'),'utf8'),ctx);
  for(const name of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime','lab-mechanisms','experiment-scene'])load(name);
  return {ctx,load,C:ctx.window.PVKExperimentCore};
}
const {C,ctx,load}=runtime(),draft=C.prepareDraft();draft.samples=draft.samples.slice(0,1);const {r}=C.commitTask(draft);
assert.equal(r.speed,1);assert.equal(C.elapsed(r),0);
for(let i=1;i<=10;i++){mono+=1000;wall+=1000;assert.equal(C.elapsed(r),i);}
assert.equal(ctx.window.ExperimentScene.frameFor(r).elapsed,10);
C.save();mono+=1000;wall+=1000;
const reopened=runtime();assert.equal(reopened.C.elapsed(reopened.C.run(r.id)),11,'Refresh preserves the elapsed position');
wall+=3600000;mono+=1000;assert.equal(C.elapsed(r),12,'System clock correction cannot skip execution');
wall-=7200000;mono+=1000;assert.equal(C.elapsed(r),13,'System clock correction cannot rewind execution');
r.offset=17;r.anchor=wall;r.speed=24;C.elapsed(r);mono+=1000;wall+=1000;const before=C.elapsed(r);assert.equal(before,41);
load('experiment-runtime');assert.equal(r.speed,1);assert.equal(C.elapsed(r),before,'Migration preserves active progress');mono+=1000;wall+=1000;assert.equal(C.elapsed(r),42);
r.offset=C.elapsed(r);r.status='paused';const paused=C.elapsed(r);mono+=5000;wall+=5000;assert.equal(C.elapsed(r),paused);
r.status='running';r.anchor=wall;assert.equal(C.elapsed(r),paused);mono+=1000;wall+=1000;assert.equal(C.elapsed(r),paused+1);
const source=fs.readFileSync(path.join(root,'assets/experiments.js'),'utf8');
assert.doesNotMatch(source,/speed:[^,}]*24/,'Replay never inherits legacy acceleration');
assert.match(source,/lab-time-digits/);assert.match(source,/padStart\(2,'0'\)/);
console.log('PASS: 1x clock, reload continuity, monotonic seconds, scene clock, active migration, pause/resume and fixed timer digits.');
