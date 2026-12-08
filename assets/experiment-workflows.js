(function(){
  'use strict';
  const C=window.PVKExperimentCore,R=window.ExperimentRecords;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date=t=>new Date(t).toLocaleString('zh-CN',{hour12:false});

  function execution(r,id){const s=r.samples.find(s=>s.id===id)||r.samples[0];return `<section class="lab-card"><div class="lab-card-head ui-section-head"><h2>历史工序记录</h2><span class="lab-muted">只读</span></div><label class="lab-field">样品<select class="lab-select" data-record-sample>${r.samples.map(x=>`<option value="${esc(x.id)}" ${x.id===s.id?'selected':''}>${esc(x.label)}</option>`).join('')}</select></label><div class="lab-table-wrap"><table class="tbl lab-table"><thead><tr><th>工序</th><th>时间</th><th>记录人</th><th>记录</th></tr></thead><tbody>${(s.records||[]).map(v=>`<tr><td>${esc(C.stepsFor(r)[v.step]?.name||'未知工序')}</td><td>${date(v.occurredAt)}</td><td>${esc(v.operator)}</td><td>${esc(JSON.stringify(v.actual))} ${esc(v.note)}</td></tr>`).join('')||'<tr><td colspan="4">暂无历史工序记录</td></tr>'}</tbody></table></div></section>`;}
  function results(r,id){const s=r.samples.find(s=>s.id===id)||r.samples[0];return `<section class="lab-card"><h2>历史表征记录</h2><div class="lab-table-wrap"><table class="tbl lab-table"><thead><tr><th>样品</th><th>时间</th><th>峰位 / nm</th><th>PL / a.u.</th><th>原始文件</th></tr></thead><tbody>${(s.measurements||[]).map(m=>`<tr><td>${esc(s.label)}</td><td>${date(m.occurredAt)}</td><td>${m.peak_nm??'—'}</td><td>${m.pl_au??'—'}</td><td>${m.fileId?`<button class="lab-link" data-raw-file="${esc(m.fileId)}">下载</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="5">暂无表征记录</td></tr>'}</tbody></table></div></section>${analysis(r)}`;}
  const drafts=new Map();
  function capture(root){
    const card=root.querySelector('[data-analysis-run]');if(!card)return;
    const note=card.querySelector('[data-workflow="analysis"]'),attachment=card.querySelector('[data-workflow="attachment"]');
    drafts.set(card.dataset.analysisRun,{text:note.elements.text.value,sampleId:attachment.elements.sampleId.value,file:attachment.elements.rawFile.files[0],noteOpen:note.closest('details').open,attachmentOpen:attachment.closest('details').open});
  }
  function restore(root){
    const card=root.querySelector('[data-analysis-run]'),draft=card&&drafts.get(card.dataset.analysisRun);if(!draft)return;
    const note=card.querySelector('[data-workflow="analysis"]'),attachment=card.querySelector('[data-workflow="attachment"]');
    note.elements.text.value=draft.text;note.closest('details').open=draft.noteOpen;
    if([...attachment.elements.sampleId.options].some(o=>o.value===draft.sampleId))attachment.elements.sampleId.value=draft.sampleId;
    attachment.closest('details').open=draft.attachmentOpen;
    if(draft.file){const transfer=new DataTransfer();transfer.items.add(draft.file);attachment.elements.rawFile.files=transfer.files;}
  }
  function editing(root){return !!root.querySelector('.xp-analysis-card') && (root.querySelector('.xp-analysis-card')?.contains(document.activeElement)||!!root.querySelector('.xp-analysis-card button[type="submit"]:disabled'));}
  function analysis(r){return `<section class="lab-card xp-analysis-card" data-analysis-run="${esc(r.id)}" aria-label="分析与备注">
    <div class="lab-card-head ui-section-head"><h2>分析与备注</h2></div>
    ${(r.analyses||[]).length?`<div class="xp-analysis-list">${r.analyses.map(a=>`<article class="xp-analysis"><div class="xp-analysis-meta lab-muted"><span>${esc(a.operator)}</span><time datetime="${new Date(a.at).toISOString()}">${date(a.at)}</time></div><p>${esc(a.text)}</p></article>`).join('')}</div>`:''}
    <details class="xp-note-editor"><summary class="lab-link">添加备注</summary><form data-workflow="analysis" class="xp-record-form"><label class="lab-field">备注内容<textarea class="lab-input" name="text" rows="3" required maxlength="3000"></textarea></label><button class="btn btn-sm" type="submit">保存备注</button></form></details>
    <section class="xp-analysis-attachments" aria-label="附件"><h3>附件</h3><details class="xp-attachment-editor"><summary class="lab-link">添加附件</summary><form data-workflow="attachment" class="xp-record-form"><label class="lab-field">关联样品<select class="lab-select" name="sampleId">${r.samples.map(s=>`<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}</select></label><label class="lab-field">文件<input class="lab-input" type="file" name="rawFile" required></label><button class="btn btn-sm" type="submit">上传附件</button></form></details>
    ${(r.attachments||[]).length?`<ul class="xp-attachment-list">${r.attachments.map(f=>`<li><button type="button" class="lab-link" data-raw-file="${esc(f.fileId)}">${esc(f.fileName)}</button><span class="lab-muted">${esc(r.samples.find(s=>s.id===f.sampleId)?.label||'外部附件')}</span></li>`).join('')}</ul>`:''}</section></section>`;}
  function bind(root,current,refresh,choose){root.addEventListener('change',e=>{if(e.target.matches('[data-record-sample]'))choose(e.target.value);});root.addEventListener('click',async e=>{const b=e.target.closest('[data-raw-file]');if(b)try{await R.download(b.dataset.rawFile);}catch(err){window.ExperimentPlatform.toast(err.message);}});root.addEventListener('submit',async e=>{const form=e.target;if(!['analysis','attachment'].includes(form.dataset.workflow))return;e.preventDefault();const {r}=current(),data=Object.fromEntries(new FormData(form)),button=form.querySelector('[type=submit]');button.disabled=true;try{if(form.dataset.workflow==='analysis')R.conclusion(r,data.text,'研究员');else await R.importFile(r,data.sampleId,data.rawFile);const draft=drafts.get(r.id);if(draft){if(form.dataset.workflow==='analysis'){draft.text='';draft.noteOpen=false;}else{draft.file=null;draft.attachmentOpen=false;}}const card=root.querySelector('[data-analysis-run]'),liveForm=card?.dataset.analysisRun===r.id?card.querySelector(`[data-workflow="${form.dataset.workflow}"]`):null;if(liveForm){liveForm.reset();liveForm.closest('details').open=false;}refresh();window.ExperimentPlatform.toast(form.dataset.workflow==='analysis'?'备注已保存':'附件已上传');}catch(err){window.ExperimentPlatform.toast(err.message);}finally{if(button.isConnected)button.disabled=false;}});}
  window.ExperimentWorkflows={execution,results,analysis,bind,capture,restore,editing};
})();
