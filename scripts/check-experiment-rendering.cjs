const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),raf=new Map(),listeners=new Map();let next=0,intersection,active=true;
const ctx={window:{},crypto:require('node:crypto').webcrypto,Date,console,localStorage:{getItem(){return null;},setItem(){}},
  matchMedia:()=>({matches:false}),requestAnimationFrame:f=>{raf.set(++next,f);return next;},cancelAnimationFrame:id=>raf.delete(id),
  document:{hidden:false,addEventListener:(key,f)=>listeners.set(key,f),removeEventListener:key=>listeners.delete(key)},
  IntersectionObserver:class{constructor(f){intersection=f;}observe(){}disconnect(){this.disconnected=true;}}
};
for(const name of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime','lab-mechanisms','experiment-scene'])vm.runInNewContext(fs.readFileSync(path.join(root,'assets',name+'.js'),'utf8'),ctx);
const C=ctx.window.PVKExperimentCore,S=ctx.window.ExperimentScene,draft=C.prepareDraft();draft.mode=draft.executionIntent='simulation';draft.samples=draft.samples.slice(0,1);
const {r}=C.commitTask(draft);r.speed=0;
let run=null,poses=0,configured=0;const host={dataset:{}},model={configureMechanisms(){configured++;},prepareRobotMotion(){},poseMechanisms(){poses++;}};
const driver=S.bind(model,host,{getRun:()=>run,isActive:()=>active,metadata:{parts:[],specs:[]}});
assert.equal(raf.size,0,'Preview does not keep a polling RAF');
run=r;driver.refresh();assert.equal(raf.size,1);assert.equal(configured,1);
const frame=ms=>{const pending=[...raf.values()];raf.clear();pending.forEach(f=>f(ms));};
r.offset=1;frame(40);assert.equal(raf.size,1);assert.ok(poses>=2);
r.status='paused';driver.refresh();assert.equal(raf.size,0,'Pause cancels the pending animation frame');
const paused=poses;driver.refresh();assert.equal(poses,paused,'Identical paused pose is not rendered again');
r.status='running';driver.refresh();assert.equal(raf.size,1);
ctx.document.hidden=true;listeners.get('visibilitychange')();assert.equal(raf.size,0,'Background tab stops polling');
ctx.document.hidden=false;listeners.get('visibilitychange')();assert.equal(raf.size,1);
intersection([{isIntersecting:false}]);assert.equal(raf.size,0,'Offscreen model stops polling');
intersection([{isIntersecting:true}]);assert.equal(raf.size,1);
active=false;driver.refresh();assert.equal(raf.size,0,'Inactive route stops polling');
active=true;r.status='done';r.offset=C.duration(r);driver.refresh();assert.equal(raf.size,0,'Finished record stops polling');
run=null;driver.refresh();assert.equal(host.dataset.sceneState,'preview');assert.equal(raf.size,0);
driver.dispose();assert.equal(listeners.size,0);assert.equal(raf.size,0);

const esbuild=require('esbuild');
const bundled=esbuild.buildSync({entryPoints:[path.join(__dirname,'experiment-scene.entry.js')],bundle:true,platform:'node',format:'cjs',write:false,nodePaths:(process.env.NODE_PATH||'').split(path.delimiter)}).outputFiles[0].text;
const mod={exports:{}};new Function('module','exports','require',bundled)(mod,mod.exports,require);
const THREE=require('three'),source=new THREE.BoxGeometry(),a=mod.exports.geometryView(source),b=mod.exports.geometryView(source);
assert.notEqual(a,source);assert.notEqual(a,b);assert.equal(a.attributes.position.array,source.attributes.position.array,'No copy of the CAD vertex buffer');
assert.equal(a.index.array,b.index.array,'Mounts reuse CPU indices');
let sourceDisposed=0,bDisposed=0;source.addEventListener('dispose',()=>sourceDisposed++);b.addEventListener('dispose',()=>bDisposed++);
a.dispose();assert.equal(sourceDisposed,0);assert.equal(bDisposed,0,'Releasing one mount does not dispose another mount');
assert.deepEqual(a.groups,source.groups);assert.notEqual(a.groups,source.groups);
console.log('PASS: idle/pause/hidden/offscreen/route/completed RAF shutdown, resume, unchanged pose deduplication and independent GPU disposal with shared CPU arrays.');
