(function(){
  'use strict';
  const C=window.PVKExperimentCore,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const group=(title,body)=>`<fieldset class="lab-recipe-group"><legend>${title}</legend>${body}</fieldset>`;
  const input=(q,key,label)=>{const [,name,unit]=C.deviceFields.find(f=>f[0]===key);return `<label class="lab-field ui-field"><span>${label||name} · ${unit}</span><input class="lab-input" name="${key}" data-sample-field="${key}" type="number" min="0" max="${Number.MAX_SAFE_INTEGER}" step="1" value="${q[key]??''}" aria-label="${name}（${unit}）" required></label>`;};
  const facts=items=>`<dl class="lab-facts">${items.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  function editor(s){const q=s.parameters;return group('试剂用量',`<div class="lab-recipe-fields lab-solution-fields">${['A','B','C'].map(k=>input(q,'reagent'+k+'_volume')).join('')}</div><div class="lab-mixture-summary lab-muted" aria-live="polite">${mixture(q)}</div>`)+group('旋涂参数',`<div class="lab-spin-grid"><span class="lab-muted">旋涂程序</span><span class="lab-muted">转速 · rpm</span><span class="lab-muted">时长 · s</span>${['A','B','C'].map((k,i)=>`<span>旋涂 ${k}</span>${input(q,'spin_speed_'+k,'转速')}${input(q,'spin_duration_'+k,'时长')}`).join('')}</div>`)+`<div class="lab-process-fields">${group('振荡参数',`<div class="lab-recipe-fields">${input(q,'shake_temperature','温度')}${input(q,'shake_speed','转速')}</div>`)}${group('PL 光谱采集',`<div class="lab-recipe-fields">${input(q,'int_ms')}${input(q,'avg_cnt')}</div><span class="lab-muted">每个样品采集 1 次光谱</span>`)}</div>`;}
  function mixture(q){return `A : B : C = ${C.solutionRatio(q)} · 合计 ${C.solutionVolume(q)} μL`;}
  function review(p){
    const headers=[['样品',''],['A / B / C 试剂用量','μL'],...['A','B','C'].map(n=>['旋涂 '+n,'rpm · s']),['振荡参数','°C · rpm'],['PL 光谱采集','积分 ms · 平均次数']];
    return `<div class="lab-table-wrap lab-device-review" role="region" aria-label="样品配置表" tabindex="0"><table class="tbl lab-table lab-review-table"><thead><tr>${headers.map(([label,unit])=>`<th scope="col">${label}${unit?`<span class="lab-muted">${unit}</span>`:''}</th>`).join('')}</tr></thead><tbody>${C.sampleDefinitions(p).map(s=>{const q=s.parameters;return `<tr><th scope="row">${esc(s.label)}</th><td>${esc(C.solutionRatio(q))}</td>${['A','B','C'].map(k=>`<td>${esc(q['spin_speed_'+k])} · ${esc(q['spin_duration_'+k])}</td>`).join('')}<td>${esc(q.shake_temperature)} · ${esc(q.shake_speed)}</td><td>${esc(q.int_ms)} · ${esc(q.avg_cnt)}<span class="lab-muted">采集 ${esc(q.capture_times)} 次 · 间隔 ${esc(q.interval_sec)} s</span></td></tr>`;}).join('')}</tbody></table></div>`;
  }
  const conditions=q=>C.deviceConditions(q);
  function snapshot(r,s){return `<div class="lab-spectrum-description"><h2><span class="lab-spectrum-sample">${esc(s.label)}</span> · 运行条件</h2>${facts(conditions(s.parameters))}</div>`;}
  function stageParameters(items){return items.length?`<div class="lab-stage-parameters" aria-label="环节参数">${facts(items)}</div>`:'<div class="lab-stage-parameters" aria-hidden="true"></div>';}
  function telemetry(r,s,i,record){const step=C.stepsFor(r)[i];
    const metric=['工序进度',record.value==null?null:Math.floor(record.value),'% ',record.recovering?'表征完成 · 样品归位中':i===2?'静置反应':''];
    const badge=status=>`<span class="lab-badge" data-state="${status}">${({done:'已完成',running:'执行中',waiting:'等待中',failed:'异常'})[status]||status}</span>`;
    const sec=Math.floor(record.seconds*10)/10,elapsed=sec.toFixed(1);
    return `<section class="lab-current-stage" aria-label="所选工序"><div class="lab-stage-heading"><h3>${step.name}</h3><span aria-label="工序状态">${badge(record.status)}</span></div><span class="lab-muted lab-stage-equipment">${step.equipment}</span><div class="lab-telemetry" aria-label="工序数据">${[metric,['工序用时',record.started?elapsed:null,'秒','']].map(([l,v,u,h])=>`<div><span class="lab-muted">${l}</span><strong><span class="lab-telemetry-value">${v??'—'}</span><small class="lab-muted">${u}</small></strong>${h?`<span class="lab-muted lab-metric-hint">${h}</span>`:''}</div>`).join('')}</div>${stageParameters(C.deviceStageConditions(s.parameters,i))}</section>`;
  }
  window.ExperimentDeviceUI={editor,mixture,review,stageParameters,snapshot,telemetry};
})();
