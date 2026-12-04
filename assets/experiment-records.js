(function () {
  'use strict';
  const C=window.PVKExperimentCore, uid=()=>crypto.randomUUID(), copy=C.clone;
  const original={sampleState:C.sampleState,result:C.result,spectrum:C.spectrum,metrics:C.metrics,update:C.update,resultType:C.resultType,payload:C.payload};
  const manual=r=>r?.channel==='manual';
  function commit(fn){
    const before=copy(C.state);
    try {const out=fn();localStorage.setItem('pvk.experiments.v1',JSON.stringify(C.state));return out;}
    catch(e){Object.assign(C.state,before);throw Error('记录未保存：'+e.message);}
  }
  function audit(r,kind,detail,operator){r.events||=[];r.events.push({id:uid(),at:Date.now(),kind,detail,operator});r.updatedAt=Date.now();}
  function requireOperator(operator){if(!operator?.trim())throw Error('请填写操作者。');return operator.trim();}
  function attachment(r,id,file){const s=r?.samples.find(s=>s.id===id);if(!s)throw Error('样品不存在');return commit(()=>{r.attachments||=[];r.attachments.push({id:uid(),sampleId:id,fileId:file.id,fileName:file.name,fileSize:file.size,at:Date.now(),source:'external-file'});audit(r,'attachment','补充外部文件：'+file.name,'研究员');});}
  let dbPromise;
  function database(){return dbPromise||=(new Promise((resolve,reject)=>{const q=indexedDB.open('pvk-experiment-raw-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);}));}
  async function rawTransaction(mode,fn){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('files',mode),q=fn(tx.objectStore('files'));let value;q.onsuccess=()=>{value=q.result;};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('原始文件未保存'));});}
  async function importFile(r,id,file){if(!file||file.size===0)throw Error('请选择非空原始文件。');if(file.size>25*1024*1024)throw Error('单文件上限为 25 MB。');const key=uid();await rawTransaction('readwrite',s=>s.put({id:key,blob:file,name:file.name,type:file.type,size:file.size}));try{attachment(r,id,{id:key,name:file.name,size:file.size});}catch(e){await rawTransaction('readwrite',s=>s.delete(key));throw e;}}
  async function download(id){const f=await rawTransaction('readonly',s=>s.get(id));if(!f)throw Error('此浏览器中找不到原始文件。');const a=document.createElement('a'),url=URL.createObjectURL(f.blob);a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function data(){return C.state.runs.flatMap(r=>r.samples.flatMap(s=>manual(r)?(s.measurements||[]).map(m=>({id:m.id,run:r,sample:s,measurement:m,source:m.source,at:m.occurredAt})):C.hasSampleResult(r,s)?[{id:r.id+':'+s.id,run:r,sample:s,measurement:C.result(r,s),source:r.source,at:r.finishedAt||r.createdAt}]:[]));}
  function conclusion(r,text,operator){operator=requireOperator(operator);if(!text?.trim())throw Error('请填写分析结论。');return commit(()=>{r.analyses||=[];r.analyses.push({id:uid(),text:text.trim(),operator,at:Date.now(),evidence:data().filter(x=>x.run.id===r.id).map(x=>x.id)});audit(r,'analysis','保存人工分析结论',operator);});}
  const completeness=s=>({steps:new Set((s.records||[]).map(x=>x.step)).size,evidence:(s.measurements||[]).length>0});
  C.sampleState=(r,s)=>manual(r)?{status:s.executionStatus,step:Math.min(5,completeness(s).steps),progress:completeness(s).steps/6}:original.sampleState(r,s);
  C.resultType=r=>manual(r)?'measured':original.resultType(r);
  C.metrics=(r,s)=>manual(r)?{rpm:null,temperature:null,volume:null,peak_nm:null,pl_au:null}:original.metrics(r,s);
  C.result=(r,s)=>{if(!manual(r))return original.result(r,s);const m=s.measurements.at(-1);return {sample_id:s.id,sample:s.label,cs_percent:s.cs,status:s.executionStatus,peak_nm:m?.peak_nm??null,pl_au:m?.pl_au??null,excitation_nm:m?.excitation_nm??null,source:m?.source||r.source,result_type:'measured',source_note:m?.sourceNote||'',run_id:r.id,measurement_id:m?.id||null,...s.parameters};};
  C.spectrum=(r,s)=>manual(r)?[]:original.spectrum(r,s);
  C.payload=r=>manual(r)?{schema:'pvk.experiment.manual.v2',notice:'操作者记录与导入数据；未连接自动化设备。',run:copy(r)}:original.payload(r);
  C.update=()=>{const simulated=C.state.runs.filter(r=>!manual(r)&&r.status==='running');const finished=[];simulated.forEach(r=>{if(C.elapsed(r)>=C.duration(r)){r.offset=C.duration(r);r.status=r.samples.some(s=>Number.isFinite(C.failureTime(r,s)))?'partial':'done';r.finishedAt=Date.now();finished.push(r);}});if(finished.length)C.save();return finished;};
  const prepare=C.prepareDraft;C.prepareDraft=(source,parent)=>{const d=prepare(source,parent);if(parent)d.samples=d.samples.map(s=>({...s,originSampleId:s.id,id:'sample-'+uid()}));return d;};
  window.ExperimentRecords={manual,completeness,importFile,download,data,conclusion};
})();
