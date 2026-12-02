(function () {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const library = window.PVKDesignLibrary;
  const context = window.PVKWorkbenchContext;
  const button = (action, label, attrs = '', cls = 'outline-btn') => `<button type="button" class="${cls}" data-scheme-experiment="${action}" ${attrs}>${escape(label)}</button>`;
  let pendingExperiment;
  let returnFocus;
  const conditions = [['temperature', '温度'], ['light', '光照'], ['atmosphere', '气氛 / 封装'], ['electrical', '电气工作条件'], ['endpoint', '老化终点 / 指标定义']];
  document.body.insertAdjacentHTML('beforeend', `
    <dialog class="ui-dialog ui-dialog-size-wide" id="schemeExperimentDialog" aria-labelledby="schemeExperimentTitle"><div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeExperimentTitle">实验验证</h2>${button('close-experiment', '关闭', '', 'ghost-btn')}</div><form id="schemeExperimentForm" class="ui-dialog-body ui-stack"><p class="type-caption muted" id="schemeExperimentScheme"></p><div class="research-form-grid">
      <label class="ui-field"><span>记录类型</span><select name="kind"><option value="experiment-plan">验证计划</option><option value="measurement">实测结果</option></select></label>
      <label class="ui-field"><span>样品编号</span><input class="ui-input" name="sample" maxlength="100" required></label>
      <label class="ui-field"><span>制备批次</span><input class="ui-input" name="batch" maxlength="100"></label>
      <label class="ui-field"><span>对应预测</span><select name="referenceId"></select></label>
      ${conditions.map(([key, label]) => `<label class="ui-field"><span>${label}</span><input class="ui-input" name="${key}" maxlength="200" ${key === 'temperature' ? 'placeholder="例如 100°C"' : ''}></label>`).join('')}
      <label class="ui-field"><span>实测 PCE（%）</span><input class="ui-input" name="pce" type="number" min="0" max="100" step="any"></label>
      <label class="ui-field"><span>实测稳定时长（h）</span><input class="ui-input" name="stability" type="number" min="0" step="any"></label>
      </div><label class="ui-field"><span>制备 / 测试方法与计划</span><textarea class="ui-input" name="method" rows="3" maxlength="2000" required></textarea></label><p class="type-caption muted" id="schemeExperimentHint"></p><div class="research-actions">${button('close-experiment', '取消')}<button class="primary-btn" type="submit">保存记录</button></div></form></dialog>`);
  function showDialog(id) { returnFocus = document.activeElement; $(id).showModal(); }
  $('#schemeExperimentDialog').addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }); });
  function openExperiment(schemeId, kind, recordId) {
    const item = library.get(schemeId);
    if (!item) return context.toast('请先保存或选择全局器件方案');
    const existing = recordId && library.getResearchRecords(item.id).find((record) => record.id === recordId);
    pendingExperiment = { schemeId: item.id, snapshot: clone(existing?.snapshot || item.layers), id: existing?.id || `EXP-${crypto.randomUUID().slice(0, 8).toUpperCase()}` };
    const form = $('#schemeExperimentForm'); form.reset();
    form.elements.referenceId.innerHTML = '<option value="">暂不关联预测</option>' + library.getResearchRecords(item.id).filter((record) => record.kind === 'prediction').map((record) => `<option value="${record.id}">${escape(record.title)} · ${escape(record.id)}</option>`).join('');
    form.elements.kind.value = kind;
    form.elements.sample.value = existing?.sample || '';
    form.elements.batch.value = existing?.batch || '';
    form.elements.method.value = existing?.method || '';
    form.elements.referenceId.value = existing?.referenceId || '';
    conditions.forEach(([key]) => { form.elements[key].value = existing?.conditions?.[key] || ''; });
    $('#schemeExperimentScheme').textContent = `${item.id} · ${item.name} · 保存运行时材料层与厚度`;
    updateExperimentForm(); showDialog('#schemeExperimentDialog');
  }
  function updateExperimentForm() {
    const form = $('#schemeExperimentForm');
    const measured = form.elements.kind.value === 'measurement';
    ['pce', 'stability'].forEach((key) => { form.elements[key].disabled = !measured; form.elements[key].setCustomValidity(''); });
    $('#schemeExperimentHint').textContent = measured ? '至少填写一项实测指标。未提供的条件保留为待补充，记录保存至当前器件方案。' : '保存待验证计划，实测指标在测试完成后录入。';
  }
  $('#schemeExperimentForm').elements.kind.addEventListener('change', updateExperimentForm);
  ['pce', 'stability'].forEach((key) => $('#schemeExperimentForm').elements[key].addEventListener('input', () => $('#schemeExperimentForm').elements.pce.setCustomValidity('')));
  $('#schemeExperimentForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!pendingExperiment || !library.get(pendingExperiment.schemeId)) return context.toast('目标器件方案已删除');
    if (!form.elements.sample.value.trim() || !form.elements.method.value.trim()) return context.toast('请填写样品编号和测试方法');
    const measured = form.elements.kind.value === 'measurement';
    if (measured && form.elements.pce.value === '' && form.elements.stability.value === '') { form.elements.pce.setCustomValidity('至少填写一项实测指标'); form.elements.pce.reportValidity(); return; }
    const record = { ...pendingExperiment, kind: form.elements.kind.value, target: '整体器件', sample: form.elements.sample.value.trim(), batch: form.elements.batch.value.trim(), method: form.elements.method.value.trim(), source: '用户录入', referenceId: form.elements.referenceId.value || null, conditions: Object.fromEntries(conditions.map(([key]) => [key, form.elements[key].value.trim()])), metrics: measured ? Object.fromEntries(['pce', 'stability'].filter((key) => form.elements[key].value !== '').map((key) => [key, Number(form.elements[key].value)])) : {}, created: new Date().toISOString() };
    library.saveResearchRecord(record.schemeId, record);
    $('#schemeExperimentDialog').close(); context.toast(measured ? '实测结果已保存到对应器件方案' : '验证计划已保存');
  });
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-scheme-experiment]');
    if (!target) return;
    if (target.dataset.schemeExperiment === 'close-experiment') return $('#schemeExperimentDialog').close();
    openExperiment(target.dataset.schemeId, target.dataset.schemeExperiment, target.dataset.recordId);
  });
})();
