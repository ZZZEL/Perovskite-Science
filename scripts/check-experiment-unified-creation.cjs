const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const memory = new Map();
const ctx = {window:{}, crypto:require('node:crypto').webcrypto, Date, setTimeout,
  localStorage:{getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)}};
vm.createContext(ctx);
for (const name of ['experiment-core','experiment-device','experiment-records','experiment-agent-flow','experiment-runtime'])
  vm.runInContext(read('assets/'+name+'.js'), ctx);
const C=ctx.window.PVKExperimentCore, G=ctx.window.ExperimentRuntime;
const stateBefore=()=>JSON.stringify({state:C.state,stock:G.status()});
const neutral=C.prepareDraft(); delete neutral.mode; delete neutral.executionIntent; neutral.unifiedCreation=true;
let before=stateBefore();
assert.throws(()=>C.commitTask(neutral),/请选择实验方法/);
assert.equal(stateBefore(),before,'No type means no task, run, or inventory changes');
neutral.samples=Array.from({length:17},(_,i)=>({...C.newSample(),label:'样品 '+(i+1)}));
assert.deepEqual(plain(C.validateDevice(neutral)),[],'Shared configuration has no wet-only capacity limit');
const parameters=plain(neutral.samples);
const wet={...neutral,mode:'real',executionIntent:'real'};
before=stateBefore(); assert.throws(()=>C.commitTask(wet),/16/); assert.equal(stateBefore(),before);
const simulation=C.commitTask({...neutral,mode:'simulation',executionIntent:'simulation'});
assert.equal(simulation.r.mode,'simulation'); assert.equal(simulation.r.samples.length,17);
assert.deepEqual(plain(simulation.r.snapshot.samples),parameters);
assert.deepEqual(plain(neutral.samples),parameters,'Submission preserves the prepared configuration');
const small={...neutral,samples:neutral.samples.slice(0,2),mode:'real',executionIntent:'real'};
G.receiveStatus({connected:false}); before=stateBefore();
assert.throws(()=>C.commitTask(small),/连接/); assert.equal(stateBefore(),before);
G.receiveStatus({connected:true});
const stock=G.status().availableSubstrates;
const real=C.commitTask(small);
assert.equal(real.r.mode,'real'); assert.equal(real.r.channel,'device-preview');
assert.equal(G.status().availableSubstrates,stock-2);

// Execute the actual entry/routing and form-rendering functions with a small DOM boundary.
const source=read('assets/experiments.js');
const section=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a);return source.slice(a,b);};
const storage=new Map(), location={hash:'#experiments/new'};
const ui={C,location,sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  history:{pushState:(_a,_b,url)=>location.hash=url,replaceState:(_a,_b,url)=>location.hash=url},
  window:{PerovskiteDemo:{showView(){}},ExperimentPlatform:{toast(){}},ExperimentReadiness:{assess:p=>G.assess(p),preflight:()=>'<section>wet-readiness</section>'}},
  root:{scrollTop:0,querySelector:()=>null},document:{getElementById:()=>null},
  dispose(){},render(){},esc:String,reviewConfig:()=>'<section>config</section>',sampleEditor:()=>'<section>samples</section>',basicFields:()=>'<section>basic</section>',button:()=>''};
vm.createContext(ui);
vm.runInContext("let creationDraft=null,editingSample=null,creating=false,selectedPlan=null,tab='config',error='',laboratoryOnly=false,modeFilter='all',selectedSample=null,selectedStep=null;const DRAFT_KEY='draft';"+
  section('  function stashDraft()', '  const icon=')+
  section('  function reuseConfiguration(', '  function provenance(')+
  section('  function route()', '  function dispose(')+
  section('  function basicFields(', '  function sampleEditor(')+
  section('  function executionChoice(', '  function sourceCard(')+
  section('  function showCreationStep(', '  function persistSamples(')+
  "const saveForm=()=>true;const entry={"+section('createFromAgent(draft,', ',createFromResearch(')+'};'+
  'globalThis.test={beginCreation,reuseConfiguration,route,restoreDraft,showCreationStep,planView,executionChoice,entry,get draft(){return creationDraft},set draft(value){creationDraft=value},get creating(){return creating}};',ui);
const T=ui.test;
for(const oldType of ['real','simulation']){
  T.draft=null;storage.set('draft',JSON.stringify({...neutral,unifiedCreation:undefined,mode:oldType,executionIntent:oldType}));
  location.hash='#experiments/new/'+oldType;T.route();
  assert.equal(location.hash,'#experiments/new');assert.equal(T.draft.mode,undefined);assert.equal(T.draft.executionIntent,undefined);
}
const parent=plain(real.p),originalParent=JSON.stringify(parent);
T.reuseConfiguration(parent,real.r);
assert.equal(T.draft.parentId,parent.id);assert.equal(T.draft.executionIntent,undefined);
assert.deepEqual(plain(T.draft.samples.map(s=>s.parameters)),plain(parent.samples.map(s=>s.parameters)));
assert.equal(JSON.stringify(parent),originalParent);
T.reuseConfiguration(parent,null,{review:true});assert.equal(T.draft.uiStep||0,0);assert.equal(T.draft.executionIntent,undefined);
const proposal={...plain(neutral),mode:'real',executionIntent:'real'},originalProposal=JSON.stringify(proposal);
T.entry.createFromAgent(proposal,{review:true});
assert.equal(T.draft.uiStep,0);assert.equal(T.draft.executionIntent,undefined);assert.equal(JSON.stringify(proposal),originalProposal);
assert.match(T.planView(T.draft),/type="submit"[^>]*disabled/);
assert.doesNotMatch(T.executionChoice(T.draft),/checked|wet-readiness/);
T.entry.createFromAgent(proposal,{review:true,preferredMode:'real'});
assert.equal(T.draft.executionIntent,'real');assert.equal(T.draft.uiStep,2);assert.doesNotMatch(T.executionChoice(T.draft),/wet-readiness/);assert.match(T.planView(T.draft),/wet-readiness/);assert.doesNotMatch(T.planView(T.draft),/name="executionIntent"/);
assert.match(T.planView(T.draft),/type="submit"[^>]*disabled/,'17 wet samples cannot submit');
T.draft.uiStep=0;assert.match(T.planView(T.draft),/name="executionIntent"/);assert.doesNotMatch(T.planView(T.draft),/wet-readiness/);T.draft.uiStep=2;
const samples=JSON.stringify(T.draft.samples);
T.draft.mode=T.draft.executionIntent='simulation';
assert.doesNotMatch(T.executionChoice(T.draft),/wet-readiness/);
assert.doesNotMatch(T.planView(T.draft),/type="submit"[^>]*disabled/);
assert.equal(JSON.stringify(T.draft.samples),samples);
delete T.draft.executionIntent;T.draft.uiStep=0;T.showCreationStep(1);assert.equal(T.draft.uiStep,0,'Method is required before sample configuration');
T.draft.uiStep=1;T.draft.mode=T.draft.executionIntent='real';T.showCreationStep(2);
assert.equal(T.draft.uiStep,2,'Earlier steps validate independently from type');
T.beginCreation();assert.equal(T.draft.executionIntent,'real','Reopening a draft preserves an explicit user choice');
assert.doesNotMatch(read('experiments.html'),/id="createExperimentMenu"/);
assert.doesNotMatch(read('assets/experiment-platform.js'),/#experiments\/new\/(real|simulation)/);
assert.doesNotMatch(read('assets/experiment-agent.js'),/pendingLaunch|launchCard|resolveLaunch/);
assert.doesNotMatch(read('assets/experiment-workflows.js'),/startView/);
console.log('PASS: unified entries, legacy URL/draft migration, no inherited type on reuse, Agent preference, basic-information method selection, 17-sample simulation/wet boundary, immutable snapshots and atomic readiness rejection.');
