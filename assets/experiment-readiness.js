(function(){
  'use strict';
  const C=window.PVKExperimentCore,G=window.ExperimentRuntime;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const requirements=G.demand;
  function assess(p){const a=G.assess(p);return {...a,capacityIssues:a.need.samples>C.capacity.glassSlides?[`单次湿试验最多 ${C.capacity.glassSlides} 个样品`]:[],capacity:C.capacity};}
  function deviceOverview(){const s=G.status(),preview=window.ExperimentScene?.selectRun();return `<section class="xp-device-overview" aria-label="设备状态"><div class="lab-card-head ui-section-head xp-module-head"><h2>设备状态</h2></div><dl class="xp-device-status"><div><dt>连接状态</dt><dd><span class="xp-device-value" data-tone="${s.connected?'ok':'warning'}">${s.connected?'已连接':'连接中断'}</span></dd></div><div><dt>运行状态</dt><dd><span class="xp-device-value" data-tone="${!s.connected?'muted':s.running||preview?.mode==='simulation'?'busy':!s.available?'warning':'muted'}">${!s.connected?'未知':s.running?'执行中':preview?.mode==='simulation'?'模拟中':!s.available?'不可用':'空闲'}</span></dd></div></dl></section>`;}
  function overview(){
    const s=G.status(),items=[['玻片',s.availableSubstrates,C.capacity.glassSlides,'片'],['移液吸头',s.availablePipetteTips,C.capacity.pipetteTips,'支'],['试剂位',s.availableReagentSlots,C.capacity.reagentSlots,'位']];
    return `<section class="xp-readiness" aria-label="可用耗材"><div class="lab-card-head ui-section-head xp-module-head"><h2>可用耗材</h2></div><dl class="xp-consumable-stock">${items.map(([label,count,capacity,unit])=>`<div class="xp-consumable-item"><dt>${label}</dt><dd><strong>${Number.isFinite(count)?count:'—'}</strong><span class="lab-muted">/ ${capacity} ${unit}</span></dd><span class="xp-stock-track" data-low="${Number.isFinite(count)&&count/capacity<0.2}" aria-hidden="true"><span style="width:${Number.isFinite(count)?Math.min(100,Math.max(0,count/capacity*100)):0}%"></span></span></div>`).join('')}</dl></section>`;
  }
  function preflight(p){
    const {stock,need,issues}=assess(p);
    const card=(label,value,pass)=>`<div class="xp-preflight-card" data-pass="${pass}"><dt>${label}<span class="xp-preflight-state" role="img" aria-label="${pass?'校验通过':'校验未通过'}">${window.REEVisuals.icon(pass?'check':'warn')}</span></dt><dd>${value}</dd></div>`;
    return `<section class="xp-preflight" data-warning="${!!issues.length}" aria-label="设备与物料校验"><dl class="xp-preflight-grid">${card('设备',stock.connected?(stock.available?'可用':'不可用'):'连接中断',stock.connected&&stock.available)}${card('玻片需求 / 可用',`${need.samples} / ${stock.availableSubstrates} 片`,need.samples<=C.capacity.glassSlides&&need.samples<=stock.availableSubstrates)}${card('试剂总量需求 / 可用',`${need.volume} / ${stock.availableSolutionUl} μL`,need.volume<=stock.availableSolutionUl)}</dl>${issues.length?`<p class="lab-notice" role="alert">${issues.map(esc).join('；')}</p>`:''}</section>`;
  }
  window.ExperimentReadiness={read:G.status,requirements,assess,overview,deviceOverview,preflight,snapshot(p){const a=assess(p);if(a.issues.length)throw Error(a.issues.join('；'));return C.clone(a);}};
})();
