(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const storageKey = 'pvk.design-schemes.v1';
  const iconPaths = {
    back: '<path d="m14 6-6 6 6 6M8 12h13"/>',
    edit: '<path d="m4 16 11-11 4 4L8 20H4v-4ZM13 7l4 4"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    file: '<path d="M6 3h8l4 4v14H6V3ZM14 3v5h5M9 13h6M9 17h6"/>',
    view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    remove: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    up: '<path d="m6 10 6-6 6 6M12 4v16"/>',
    down: '<path d="m6 14 6 6 6-6M12 4v16"/>',
    layers: '<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    undo: '<path d="M9 4 3 10l6 6M3 10h11a7 7 0 0 1 7 7v3"/>',
    clear: '<path d="M3 4h18l-7 8v5l-4 3v-8L3 4Zm13 12 5 5m0-5-5 5"/>'
  };
  const icon = (name) => `<svg class="scheme-icon" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || iconPaths.file}</svg>`;
  const actionButton = (action, label, glyph, attrs = '') => `<button class="ui-preview-action" type="button" data-scheme-action="${action}" title="${escape(label)}" aria-label="${escape(label)}" ${attrs}>${icon(glyph)}</button>`;
  const formActions = (close) => `<div class="ui-row scheme-dialog-actions">${actionButton(close, '取消', 'close')}<button class="ui-icon-button" type="submit" aria-label="保存" title="保存">${icon('check')}</button></div>`;
  const isDraft = (scheme) => !scheme.layers.length || scheme.layers.some((layer) => !layer.material.trim() || /待定|待配置|新材料|SAMs|新组分|FA[–-]Cs/.test(layer.material));
  const seeds = clone(window.PVKSchemeDemoCases?.schemes || []);

  function upgradeScheme(item) {
    // Retire only the three built-in placeholders; preserve user records and files.
    const retiredResults = new Set(['composition-review', 'interface-review', 'device-example']);
    const retiredReferences = new Set(['composition-example', 'interface-example', 'device-example-data']);
    const retiredDescriptions = new Set([
      '围绕混合阳离子组分与界面修饰开展对照研究，优先比较高温稳定性，并保留效率约束。',
      '与高温稳定性方案比较组分比例及修饰分子的选择，分析效率与稳定性之间的权衡。',
      '比较钙钛矿上下两侧保护层的组合。具体 SAM 分子和吸光层比例尚待明确。'
    ]);
    const retired = (record) => record.sourceType === 'example' && retiredResults.has(record.id);
    const { metrics, initialResults, initialReferences, ...rest } = item;
    if (retiredDescriptions.has(rest.notes)) delete rest.notes;
    if (retiredDescriptions.has(rest.description)) delete rest.description;
    const original = seeds.find((entry) => entry.id === item.id);
    return { ...rest, created: rest.created || original?.created || '',
      results: (item.results || []).filter((record) => !retired(record)),
      researchRecords: (item.researchRecords || []).filter((record) => !retired(record)),
      analysisArtifacts: Array.isArray(item.analysisArtifacts) ? item.analysisArtifacts : [],
      references: (item.references || []).filter((reference) => !(reference.example && retiredReferences.has(reference.id))) };
  }
  let schemes = clone(seeds).map(upgradeScheme);
  let nextNumber = 2;
  let storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && saved.version === 1 && Array.isArray(saved.schemes) && saved.schemes.every((scheme) =>
      typeof scheme.id === 'string' && typeof scheme.name === 'string' && Array.isArray(scheme.layers) && scheme.layers.every((layer) => typeof layer.id === 'string' && typeof layer.material === 'string'))) {
      schemes = saved.schemes.map(({ origin, ...item }) => upgradeScheme({ ...item, notes: item.notes === '由设计对话收录，设计依据与性质分析待补充。' ? '设计依据与性质分析待补充。' : item.notes }));
      nextNumber = Math.max(Number(saved.nextNumber) || 2, ...schemes.map((item) => (Number(item.id.replace(/^PSC-/, '')) || 0) + 1));
      if (JSON.stringify(schemes) !== JSON.stringify(saved.schemes)) localStorage.setItem(storageKey, JSON.stringify({ version: 1, schemes, nextNumber }));
    }
  } catch (_) { storageAvailable = false; }
  // One initial archive comes from conversation 1. Back up the previous
  // demo collection before replacing its unrelated examples and placeholders.
  const demoCases = window.PVKSchemeDemoCases;
  const demoCasesKey = 'pvk.design-scheme-demo-cases';
  try {
    if (demoCases && localStorage.getItem(demoCasesKey) !== String(demoCases.version)) {
      const previous = localStorage.getItem(storageKey);
      if (previous && !localStorage.getItem('pvk.design-schemes.backup.v2')) localStorage.setItem('pvk.design-schemes.backup.v2', previous);
      schemes = clone(demoCases.schemes).map(upgradeScheme);
      nextNumber = 2;
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, schemes, nextNumber }));
      localStorage.setItem(demoCasesKey, String(demoCases.version));
    }
  } catch (_) { schemes = clone(demoCases?.schemes || seeds).map(upgradeScheme); storageAvailable = false; }
  let selectedId = schemes[0]?.id;
  let selectedObject = 'whole';
  let previousFocus = null;
  let nameMode = 'rename';
  let layerEdit = null;
  let lastDeletion = null;
  let pendingDeletion = null;
  let descriptionContext = null;
  const scheme = () => schemes.find((item) => item.id === selectedId) || schemes[0];
  let toastTimer;
  function toast(message) {
    const element = $('#toast');
    if (!element) return;
    clearTimeout(toastTimer);
    element.textContent = message;
    element.classList.add('show');
    toastTimer = setTimeout(() => element.classList.remove('show'), 2600);
  }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, schemes, nextNumber })); }
    catch (_) { storageAvailable = false; toast('浏览器无法保存，本次修改仅保留在当前页面'); }
  }

  $('.view-container').insertAdjacentHTML('beforeend', `
    <section class="view scheme-global-view scheme-library" data-view-panel="schemes" aria-labelledby="schemeLibraryTitle">
      <div class="ui-page-stack">
        <header class="ui-page-header">
          <div class="ui-page-heading">
            <div class="ui-page-title"><h1 id="schemeLibraryTitle" class="type-page" tabindex="-1">器件方案</h1></div>
            <div class="ui-page-actions">
              <label class="sr-only" for="schemeSearch">搜索器件方案</label><input class="ui-input scheme-search" id="schemeSearch" type="search" placeholder="搜索名称、编号或材料" aria-controls="schemeList">
              <button class="btn" type="button" data-scheme-action="create" aria-label="新建器件方案">${icon('plus')}新建</button>
            </div>
          </div>
        </header>
        <div id="schemeUndo" class="card scheme-undo" role="status" hidden></div>
        <div id="schemeList" aria-label="器件方案列表"></div>
      </div>
    </section>
    <section class="view scheme-global-view scheme-detail" data-view-panel="scheme" aria-labelledby="schemeDetailTitle">
      <div class="ui-page-stack">
        <header class="ui-page-header">
          <div class="ui-page-heading">
            <div class="ui-page-title">
              <button class="ui-preview-action" type="button" data-scheme-action="back" aria-label="返回器件方案列表" title="返回器件方案">${icon('back')}</button>
              <h1 id="schemeDetailTitle" class="type-page" tabindex="-1"></h1>
              <button class="ui-preview-action" type="button" data-scheme-action="rename" aria-label="重命名器件方案" title="重命名">${icon('edit')}</button>
            </div>
            <div class="ui-page-actions">${actionButton('export', '导出器件方案', 'download')}${actionButton('delete-scheme', '删除器件方案', 'remove')}</div>
          </div>
        </header>
        <section class="card scheme-summary" aria-labelledby="schemeSummaryTitle">
          <div class="card-h"><h2 id="schemeSummaryTitle" class="type-title">器件方案信息</h2></div>
          <div id="schemeSummaryContent" class="card-b"></div>
        </section>
        <section class="card scheme-structure-card" aria-labelledby="schemeStructureTitle">
          <div class="card-h ui-card-h-inline"><h2 id="schemeStructureTitle" class="type-title">结构与组成</h2><div class="ui-card-actions">${actionButton('add-layer', '添加材料层', 'plus')}</div></div>
          <div class="scheme-structure-layout">
            <div class="scheme-layer-list">
              <div class="card-b scheme-stack-end type-caption muted"><span>基底 → 顶电极</span><span id="schemeLayerCount"></span></div>
              <div class="scheme-layer-columns type-caption muted" aria-hidden="true"><span>层序</span><span>材料 / 组分</span><span>层角色</span></div>
              <ol id="schemeStack" class="scheme-stack" aria-label="从基底到顶电极的材料层与相邻界面"></ol>
              <p id="schemeStackEmpty" class="card-b type-body muted" hidden>尚未定义材料层。</p>
            </div>
            <section id="schemeSelectedObject" class="scheme-local-detail ui-stack" aria-labelledby="schemeObjectTitle">
              <div class="scheme-object-heading"><h3 id="schemeObjectTitle" class="type-subtitle"></h3><div id="schemeObjectActions" class="scheme-actions" role="group" aria-label="当前对象操作"></div></div>
              <p id="schemeObjectContent" class="type-body scheme-description-text"></p>
            </section>
          </div>
        </section>
        <section class="ui-section" aria-labelledby="schemeResearchTitle">
          <div class="ui-section-head"><h2 id="schemeResearchTitle" class="type-title">定量结果</h2></div>
          <div id="schemeResearch" class="ui-stack"></div>
        </section>
        <section class="card ui-table-card" aria-labelledby="schemeArtifactsTitle">
          <div class="card-h"><h2 id="schemeArtifactsTitle" class="type-title">关联分析产物</h2></div>
          <div id="schemeArtifacts"></div>
        </section>
      </div>
    </section>
    <dialog class="ui-dialog ui-dialog-has-actions" id="schemeEditDialog" aria-labelledby="schemeDialogTitle">
      <div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeDialogTitle">重命名器件方案</h2>${actionButton('close-dialog', '关闭器件方案编辑', 'close')}</div>
      <form method="dialog" id="schemeNameForm" class="ui-dialog-body" novalidate><label class="ui-field"><span class="sr-only">方案名称</span><input class="ui-input" id="schemeNameInput" type="text" maxlength="80" required autocomplete="off" aria-describedby="schemeNameError"></label><p class="ui-dialog-error" id="schemeNameError" role="alert" hidden></p></form>
      <div class="ui-dialog-footer"><button class="btn btn-ghost" type="button" data-scheme-action="close-dialog">取消</button><button class="btn" type="submit" form="schemeNameForm" id="schemeNameSubmit">保存</button></div>
    </dialog>
    <dialog class="ui-dialog ui-dialog-size-compact ui-dialog-has-actions" id="schemeDeleteDialog" aria-labelledby="schemeDeleteTitle" aria-describedby="schemeDeleteMessage">
      <div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeDeleteTitle">删除器件方案</h2><button class="ui-dialog-close" type="button" data-scheme-action="close-delete" aria-label="关闭删除确认" title="关闭">${icon('close')}</button></div>
      <div class="ui-dialog-body"><p id="schemeDeleteMessage" class="type-body"></p></div>
      <div class="ui-dialog-footer"><button class="btn btn-ghost" type="button" data-scheme-action="close-delete" id="schemeDeleteCancel">取消</button><button class="btn btn-danger" type="button" data-scheme-action="confirm-delete">删除</button></div>
    </dialog>
    <dialog class="ui-dialog ui-dialog-size-wide" id="schemeEvidenceDialog" aria-labelledby="schemeEvidenceTitle">
      <div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeEvidenceTitle">结果详情</h2>${actionButton('close-evidence', '关闭详情', 'close')}</div><div class="ui-dialog-body ui-stack" id="schemeEvidenceBody"></div>
    </dialog>
    <dialog class="ui-dialog" id="schemeDescriptionDialog" aria-labelledby="schemeDescriptionTitle">
      <div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeDescriptionTitle">编辑描述</h2>${actionButton('close-description', '关闭描述编辑', 'close')}</div>
      <form method="dialog" id="schemeDescriptionForm" class="ui-dialog-body"><p class="ui-dialog-description" id="schemeDescriptionContext"></p><label class="ui-field"><span>描述</span><textarea class="ui-input" id="schemeDescriptionInput" rows="5" maxlength="2000" placeholder="补充当前对象的描述"></textarea></label>${formActions('close-description')}</form>
    </dialog>
    <dialog class="ui-dialog" id="schemeLayerDialog" aria-labelledby="schemeLayerDialogTitle">
      <div class="ui-dialog-header"><h2 class="ui-dialog-title" id="schemeLayerDialogTitle">编辑材料层</h2>${actionButton('close-layer', '关闭材料层编辑', 'close')}</div>
      <form id="schemeLayerForm" class="ui-dialog-body"><p class="ui-dialog-description" id="schemeLayerContext"></p><label class="ui-field"><span>材料 / 组分</span><input class="ui-input" id="schemeMaterialInput" required maxlength="200" autocomplete="off" placeholder="例如 PEAI 或明确的组分比例"></label><label class="ui-field"><span>层角色</span><input class="ui-input" id="schemeRoleInput" maxlength="80" list="schemeLayerRoles" placeholder="例如 界面处理"></label><datalist id="schemeLayerRoles"><option value="透明电极"><option value="电子传输层"><option value="界面处理"><option value="吸光层"><option value="空穴传输层"><option value="金属电极"></datalist>${formActions('close-layer')}</form>
    </dialog>
  `);

  // Reuse REE-Science/assets/app.js dataTableHTML: the renderer owns table semantics and width roles.
  function dataTableHTML(columns, rows, options = {}) {
    const label = options.label || '数据明细';
    const cls = 'tbl' + (options.compact ? ' tbl-compact' : '') + (options.wide ? ' tbl-wide' : '') + (options.fixed ? ' tbl-fixed' : '') + (options.className ? ' ' + options.className : '');
    const cols = options.fixed ? '<colgroup>' + columns.map((col) => {
      const width = typeof col === 'object' && col.width;
      return '<col' + (['time', 'identifier', 'object', 'category', 'status'].includes(width) ? ` class="table-col-${width}"` : '') + '>';
    }).join('') + '</colgroup>' : '';
    return `<div class="table-region" role="region" aria-label="${escape(label)}" tabindex="0"><table class="${cls}"><caption class="sr-only">${escape(label)}</caption>${cols}<thead${options.hideHeader ? ' class="sr-only"' : ''}><tr>${columns.map((col) => `<th scope="col"${typeof col === 'object' && col.num ? ' class="num"' : ''}>${escape(typeof col === 'string' ? col : col.label)}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td class="table-empty" colspan="${columns.length}">${escape(options.empty || '暂无数据')}</td></tr>`}</tbody></table></div>`;
  }
  function renderLibrary() {
    const query = $('#schemeSearch').value.trim().toLocaleLowerCase();
    const visible = schemes.filter((item) => `${item.name} ${item.id} ${item.layers.map((layer) => layer.material).join(' ')}`.normalize('NFKC').toLocaleLowerCase().includes(query.normalize('NFKC')));
    const rows = visible.map((item) => {
      const absorber = item.layers.find((layer) => layer.role === '吸光层');
      const target = `data-scheme-id="${escape(item.id)}"`;
      return `<tr data-scheme-open="${escape(item.id)}"><th scope="row"><button class="scheme-link" type="button" data-scheme-open="${escape(item.id)}" aria-label="查看${escape(item.name)}详情">${escape(item.name)}</button></th><td class="cell-nowrap"><span class="mono">${escape(item.id)}</span></td><td class="num">${item.layers.length}</td><td>${escape(absorber?.material || '吸光层待明确')}</td><td class="cell-nowrap"><div class="scheme-actions" role="group" aria-label="${escape(item.name)}的操作">${actionButton('view', '查看详情', 'view', target)}${actionButton('rename', '重命名器件方案', 'edit', target)}${actionButton('export', '导出器件方案', 'download', target)}${actionButton('delete-scheme', '删除器件方案', 'remove', target)}</div></td></tr>`;
    }).join('');
    $('#schemeList').innerHTML = `<section class="card ui-table-card">${dataTableHTML(['方案名称', { label: '方案编号', width: 'identifier' }, { label: '层数', num: true }, '吸光层组分', '操作'], rows, { label: '器件方案列表，可横向滚动', fixed: true, className: 'tbl-records scheme-list-table', empty: schemes.length ? '没有匹配的方案，请调整搜索。' : '还没有器件方案，点击右上角「新建」开始。' })}</section>`;
  }

  function navigate(view, id, focus = true) {
    if (id && schemes.some((item) => item.id === id)) selectedId = id;
    if (view === 'scheme' && !scheme()) view = 'schemes';
    $$('.view').forEach((panel) => panel.classList.toggle('active', panel.dataset.viewPanel === view));
    document.body.classList.add('scheme-page-open');
    $$('.task-item, .task-link').forEach((item) => { item.classList.remove('active'); item.removeAttribute('aria-current'); });
    $$('[data-view]').forEach((item) => { item.classList.remove('active'); item.removeAttribute('aria-current'); });
    $('#schemeLibraryNav')?.setAttribute('aria-current', 'page');
    $('#schemeLibraryNav')?.classList.add('active');
    if (view === 'schemes') renderLibrary(); else renderDetail();
    document.title = `${view === 'schemes' ? '器件方案' : scheme().name + ' · 器件方案详情'} · 钙钛矿科学发现平台`;
    window.scrollTo(0, 0);
    if (focus) $(view === 'schemes' ? '#schemeLibraryTitle' : '#schemeDetailTitle').focus({ preventScroll: true });
    const next = view === 'schemes' ? '#schemes' : `#scheme/${encodeURIComponent(selectedId)}`;
    try { if (location.hash !== next) history.pushState(null, '', next); } catch (_) { /* file previews can restrict history */ }
  }

  function open(id) { selectedObject = 'whole'; navigate('scheme', id); }
  function context() {
    const item = scheme();
    if (selectedObject.startsWith('layer:')) {
      const layer = item.layers.find((entry) => `layer:${entry.id}` === selectedObject);
      if (layer) return { type: 'layer', layer, title: layer.material, label: `${item.layers.indexOf(layer) + 1} / ${item.layers.length} · ${layer.role}` };
    }
    if (selectedObject.startsWith('interface:')) {
      const index = Number(selectedObject.split(':')[1]);
      if (item.layers[index] && item.layers[index + 1]) return { type: 'interface', index, lower: item.layers[index], upper: item.layers[index + 1], title: `${item.layers[index].material} / ${item.layers[index + 1].material}`, label: `局部界面 · 第 ${index + 1}、${index + 2} 层之间` };
    }
    selectedObject = 'whole';
    return { type: 'whole', title: item.name, label: '整体器件' };
  }
  const field = (label, value) => `<div class="ui-text-stack"><dt class="type-caption muted">${escape(label)}</dt><dd class="type-body">${escape(value)}</dd></div>`;
  const fields = (items) => `<dl class="ui-card-grid ui-field-list">${items.map(([label, value]) => field(label, value)).join('')}</dl>`;
  const formatDate = (value) => !value ? '未记录' : /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : Number.isNaN(Date.parse(value)) ? value : new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const evidenceButton = (key) => `<button class="ui-preview-action" type="button" data-scheme-evidence="${escape(key)}" title="查看结果详情" aria-label="查看结果详情">${icon('file')}</button>`;
  function description(ctx) {
    if (ctx.type === 'whole') return scheme().description ?? scheme().notes ?? '';
    if (ctx.type === 'layer') return ctx.layer.description ?? '';
    return scheme().interfaceDescriptions?.[ctx.index] ?? '';
  }
  function descriptionHTML(ctx, action = 'describe') {
    const text = description(ctx);
    return `<div class="ui-text-stack"><div class="scheme-description-heading"><span class="type-caption muted">描述</span>${actionButton(action, text ? '编辑描述' : '添加描述', 'edit')}</div><p class="type-body scheme-description-text${text ? '' : ' muted'}">${escape(text || '暂无描述')}</p></div>`;
  }

  function renderStack() {
    const item = scheme();
    if (selectedObject === 'whole' && item.layers.length) selectedObject = `layer:${item.layers[0].id}`;
    $('#schemeLayerCount').textContent = `${item.layers.length} 层`;
    $('#schemeStackEmpty').hidden = item.layers.length > 0;
    $('.scheme-layer-columns').hidden = !item.layers.length;
    const ctx = context();
    $('#schemeObjectTitle').textContent = ctx.type === 'layer' ? `第 ${item.layers.indexOf(ctx.layer) + 1} 层描述` : ctx.type === 'interface' ? `界面 ${String(ctx.index + 1).padStart(2, '0')} 描述` : '对象描述';
    $('#schemeObjectActions').innerHTML = ctx.type === 'whole' ? '' : actionButton('describe', description(ctx) ? '编辑描述' : '添加描述', 'edit') + objectActions(ctx);
    $('#schemeObjectActions').setAttribute('aria-label', ctx.type === 'whole' ? '当前对象操作' : `${ctx.title}的操作`);
    $('#schemeObjectContent').textContent = ctx.type === 'whole' ? '添加材料层后，在这里查看描述与操作。' : description(ctx) || '暂无描述';
    $('#schemeObjectContent').classList.toggle('muted', ctx.type === 'whole' || !description(ctx));
    $('#schemeStack').innerHTML = item.layers.map((layer, index) => {
      const layerKey = `layer:${layer.id}`;
      const interfaceKey = `interface:${index}`;
      return `<li><button class="scheme-layer" type="button" data-scheme-object="${escape(layerKey)}" aria-pressed="${selectedObject === layerKey}" aria-controls="schemeSelectedObject" aria-label="第${index + 1}层，${escape(layer.material)}，${escape(layer.role || '层角色待明确')}"><span class="type-code muted">${String(index + 1).padStart(2, '0')}</span><span class="type-control scheme-layer-material">${escape(layer.material)}</span><span class="type-caption muted scheme-layer-role">${escape(layer.role || '待明确')}</span></button>${index < item.layers.length - 1 ? `<button type="button" class="scheme-interface" data-scheme-object="${interfaceKey}" aria-pressed="${selectedObject === interfaceKey}" aria-controls="schemeSelectedObject" aria-label="查看${escape(layer.material)}与${escape(item.layers[index + 1].material)}之间的界面"><span></span><span class="type-caption">界面 ${String(index + 1).padStart(2, '0')}</span><span></span></button>` : ''}</li>`;
    }).join('');
  }

  const sourceLabel = (result) => result.demo && result.sourceType === 'example' ? '模拟数据' : ({ example: '示例数据', literature: '文献提取', manual: '用户录入', calculation: '计算结果', measurement: '实验数据' }[result.sourceType] || '来源未记录');
  const conditionText = (value) => value && typeof value === 'object' ? Object.entries(value).filter(([, item]) => item != null && item !== '').map(([key, item]) => `${key}：${typeof item === 'object' ? JSON.stringify(item) : item}`).join(' · ') : value || '';
  function allResults(item = scheme()) {
    const legacyRecords = (item.researchRecords || []).filter((record) => !(item.results || []).some((result) => result.id === record.id));
    return [...(item.results || []), ...legacyRecords.map((record) => ({
      ...record, object: record.object || (['measurement', 'experiment-plan'].includes(record.kind) ? { type: 'whole' } : null), structureSnapshot: record.structureSnapshot || record.snapshot,
      sourceType: record.sourceType || (record.demo ? 'example' : record.kind === 'measurement' ? 'measurement' : record.kind === 'prediction' ? 'calculation' : 'manual'),
      metrics: Array.isArray(record.metrics) ? record.metrics : [
        ['pce', '光电转换效率 PCE', '%'], ['voc', '开路电压 Voc', 'V'], ['jsc', '短路电流密度 Jsc', 'mA/cm²'], ['ff', '填充因子 FF', '%'], ['stability', '稳定时长', 'h']
      ].filter(([key]) => record.metrics?.[key] != null && record.metrics[key] !== '').map(([key, label, unit]) => ({ label, value: record.metrics[key], unit })),
      conditions: typeof record.conditions === 'object' ? Object.values(record.conditions || {}).filter(Boolean).join(' · ') : record.conditions,
      recordedAt: record.recordedAt || record.createdAt || record.created || '', citations: record.citations || []
    }))];
  }
  function resultCurrent(result, item = scheme()) {
    return result.match !== 'related' && (!result.structureSnapshot || identity(result.structureSnapshot) === identity(item.layers));
  }
  function resultObjectLabel(result, item = scheme()) {
    const layers = result.structureSnapshot || item.layers;
    const object = result.object;
    if (!object) return '关联本方案';
    if (object.type === 'whole') return '整体器件';
    if (object.type === 'layer') {
      const index = layers.findIndex((layer) => layer.id === object.layerId);
      return index < 0 ? '材料层未记录' : `第 ${index + 1} 层 · ${layers[index].material}`;
    }
    const lower = layers.find((layer) => layer.id === object.lowerLayerId);
    const upper = layers.find((layer) => layer.id === object.upperLayerId);
    return `${lower?.material || '待明确'} / ${upper?.material || '待明确'}`;
  }
  function resultObjectKey(result, item = scheme()) {
    if (!resultCurrent(result, item)) return null;
    const object = result.object;
    if (!object) return null;
    if (object.type === 'whole') return 'whole';
    if (object.type === 'layer') return item.layers.some((layer) => layer.id === object.layerId) ? `layer:${object.layerId}` : null;
    const index = item.layers.findIndex((layer) => layer.id === object.lowerLayerId);
    return index >= 0 && item.layers[index + 1]?.id === object.upperLayerId ? `interface:${index}` : null;
  }
  const metricList = (metrics) => Array.isArray(metrics) ? metrics : Object.entries(metrics || {}).map(([key, value]) => ({ key, label: key, value }));
  const isModelMetric = (metric) => [metric.key, metric.label].some((value) => /^(r[²2](?:[_\s-]?(?:train|test))?|mae(?:[_\s-]?(?:train|test))?|(?:train|test)[_\s-]?(?:r[²2]|mae)|rmse|mse|n_samples|n_features|confidence|样本数|样本量|特征数|模型.*)$/i.test(String(value || '').trim()));
  const numericValue = (value) => typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string' && /^[<>≤≥~≈]?\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?\s*\+?$/i.test(value.trim());
  const hasInputRow = (value) => value != null && typeof value === 'object' && Object.keys(value).length > 0;
  const quantitativeMetrics = (result) => metricList(result.metrics).filter((metric) => !isModelMetric(metric) && numericValue(metric.value));
  function quantitativeResults(item = scheme()) {
    return allResults(item).filter((result) => result.kind !== 'experiment-plan' && result.scope !== 'dataset' && resultObjectKey(result, item) != null &&
      (result.sourceType !== 'calculation' || (result.scope === 'object' && hasInputRow(result.inputRow))) && quantitativeMetrics(result).length);
  }
  const fileContent = (file) => file.content != null ? (typeof file.content === 'string' ? file.content : JSON.stringify(file.content, null, 2)) : null;
  const imageSource = (file) => /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(file.dataUrl || '') ? file.dataUrl : '';
  function artifactFiles(artifact) {
    return (artifact.files || []).map((file, index) => ({ ...file, id: String(file.id ?? index) }));
  }
  function allArtifacts(item = scheme()) {
    const byId = new Map((item.analysisArtifacts || []).map((artifact) => [artifact.id, artifact]));
    allResults(item).forEach((result) => {
      (result.artifacts || []).forEach((artifact, index) => {
        const entry = { object: result.object, sourceType: result.sourceType, structureSnapshot: result.structureSnapshot, recordedAt: result.recordedAt, citations: result.citations, ...artifact, id: artifact.id || `${result.id}-artifact-${index}` };
        if (!byId.has(entry.id)) byId.set(entry.id, entry);
      });
      const modelMetrics = metricList(result.metrics).filter(isModelMetric);
      if (result.chart || result.files?.length || result.rows?.length || modelMetrics.length || result.modelInfo) {
        if (!byId.has(result.id)) byId.set(result.id, { ...result, type: result.type || 'analysis', modelInfo: result.modelInfo || { metrics: modelMetrics } });
      }
    });
    return Array.from(byId.values());
  }
  function artifactType(artifact) {
    return ({ 'fit-plot': '拟合图', 'relation-curve': '关系曲线', 'prediction-table': '预测表', dataset: '数据集', analysis: '分析产物' }[artifact.type] || artifact.type || '分析产物');
  }
  function modelFields(artifact) {
    const info = artifact.modelInfo || {};
    return [
      ['模型', info.modelName ?? info.model_name], ['样本量', info.nSamples ?? info.n_samples],
      ['输入特征', Array.isArray(info.features) ? info.features.join('、') : info.features], ['目标指标', info.targetColumn ?? info.target_column],
      ['验证方式', info.validation], ...metricList(info.metrics).map((metric) => [metric.label || metric.key, metric.value])
    ].filter(([, value]) => value != null && value !== '');
  }
  function artifactDataHTML(artifact) {
    const columns = Array.isArray(artifact.columns) ? artifact.columns : [];
    const rows = Array.isArray(artifact.rows) ? artifact.rows : [];
    return columns.length && rows.length ? dataTableHTML(columns, rows.map((row) => `<tr>${columns.map((column, index) => `<td>${escape(Array.isArray(row) ? row[index] : row[typeof column === 'string' ? column : column.key || column.label])}</td>`).join('')}</tr>`).join(''), { label: artifact.title || '产物数据' }) : '';
  }
  function citationHTML(citation) {
    const reference = (scheme().references || []).find((entry) => entry.id === citation.referenceId);
    const label = `${reference?.title || '资料未收录'}${citation.location ? ` · ${citation.location}` : ''}`;
    return reference ? `<button type="button" class="scheme-link type-caption" data-scheme-reference="${escape(reference.id)}" data-citation-location="${escape(citation.location || '')}">${escape(label)}</button>` : `<span class="type-caption muted">${escape(label)}</span>`;
  }
  function resultChartHTML(result) {
    const chart = result.chart;
    const points = chart?.points?.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y)) || [];
    if (points.length < 2) return '';
    const xMin = Math.min(...points.map((point) => point.x)), xMax = Math.max(...points.map((point) => point.x));
    const yMin = Math.min(...points.map((point) => point.y)), yMax = Math.max(...points.map((point) => point.y));
    const x = (point) => 50 + (point.x - xMin) / (xMax - xMin || 1) * 540;
    const y = (point) => 166 - (point.y - yMin) / (yMax - yMin || 1) * 140;
    return `<figure class="scheme-result-chart ui-text-stack"><figcaption class="type-caption muted">${escape(chart.yLabel || '数值')} / ${escape(chart.xLabel || '变量')}</figcaption><svg viewBox="0 0 640 200" role="img" aria-label="${escape(result.title)}${chart.type === 'scatter' ? '散点图' : '曲线'}"><path d="M50 20v146h540" class="scheme-chart-axis"/>${chart.type === 'scatter' ? '' : `<polyline points="${points.map((point) => `${x(point)},${y(point)}`).join(' ')}" class="scheme-chart-line"/>`}${points.map((point) => `<circle cx="${x(point)}" cy="${y(point)}" r="3"><title>${escape(chart.xLabel || 'x')}: ${point.x}；${escape(chart.yLabel || 'y')}: ${point.y}</title></circle>`).join('')}<text x="50" y="188">${xMin}</text><text x="590" y="188" text-anchor="end">${xMax}</text><text x="42" y="30" text-anchor="end">${yMax}</text><text x="42" y="166" text-anchor="end">${yMin}</text></svg><details><summary class="scheme-link type-caption">查看${chart.type === 'scatter' ? '散点' : '曲线'}数据</summary>${dataTableHTML([chart.xLabel || '变量', chart.yLabel || '数值'], points.map((point) => `<tr><td class="num">${point.x}</td><td class="num">${point.y}</td></tr>`).join(''), { label: `${result.title}图表数据` })}</details></figure>`;
  }
  function resultHTML(result) {
    const key = resultObjectKey(result);
    const objectLabel = resultObjectLabel(result);
    const values = quantitativeMetrics(result);
    const object = key ? `<button type="button" class="scheme-link type-caption" data-scheme-research-object="${escape(result.id)}">${escape(objectLabel)}</button>` : `<span class="type-caption muted">${escape(objectLabel)}</span>`;
    return `<article class="card scheme-result" data-result-id="${escape(result.id)}" data-selected="${key != null && selectedObject !== 'whole' && key === selectedObject}">
      <div class="card-h"><div class="ui-text-stack"><h4 class="type-title">${escape(result.title)}</h4>${object}</div><div class="scheme-actions"><span class="tag">${sourceLabel(result)}</span>${evidenceButton(result.id)}</div></div>
      <div class="card-b ui-stack"><dl class="ui-card-grid ui-field-list scheme-performance-metrics">${values.map((metric) => `<div class="ui-text-stack"><dt class="type-body">${escape(metric.label || metric.key)}</dt><dd><span class="type-metric">${escape(metric.value)}</span>${metric.unit ? `<span class="type-body"> ${escape(metric.unit)}</span>` : ''}${metric.interval != null && metric.interval !== '' ? `<span class="type-caption muted scheme-metric-note">${escape(metric.intervalLabel || '区间')} ${escape(metric.interval)}</span>` : ''}</dd></div>`).join('')}</dl></div>
      <div class="card-foot ui-stack">${fields([['条件', result.conditions || '未记录'], ['方法', result.method || '未记录'], ['记录时间', result.recordedAt || '未记录'], ...(result.uncertainty?.value != null ? [[result.uncertainty.label || '不确定性', result.uncertainty.value]] : [])])}<div class="scheme-citations"><span class="type-caption muted">出处</span>${result.citations?.length ? result.citations.map(citationHTML).join('') : `<span class="type-caption muted">${escape(result.source || '未记录')}</span>`}</div></div>
    </article>`;
  }
  function renderResearch() {
    const results = quantitativeResults();
    const groups = [['layer', '材料层与组分'], ['interface', '相邻界面'], ['whole', '整体器件']];
    const plans = allResults().filter((result) => result.kind === 'experiment-plan');
    const actions = `<div class="scheme-actions" role="group" aria-label="研究记录操作"><button type="button" class="ui-preview-action" data-scheme-experiment="experiment-plan" data-scheme-id="${escape(scheme().id)}" title="制定验证计划" aria-label="制定验证计划">${icon('file')}</button><button type="button" class="ui-preview-action" data-scheme-experiment="measurement" data-scheme-id="${escape(scheme().id)}" title="录入实验结果" aria-label="录入实验结果">${icon('edit')}</button>${plans.length ? actionButton('view-plans', '查看验证计划', 'view') : ''}</div>`;
    $('#schemeResearch').innerHTML = actions + (results.length ? groups.map(([type, label]) => {
      const entries = results.filter((result) => (result.object?.type || 'whole') === type);
      return entries.length ? `<section class="ui-section" aria-labelledby="schemeResearch-${type}"><h3 id="schemeResearch-${type}" class="type-subtitle">${label}</h3><div class="ui-stack">${entries.map(resultHTML).join('')}</div></section>` : '';
    }).join('') : '<div class="card"><div class="card-b"><p class="type-body muted">暂无明确对应本方案的定量结果。</p></div></div>');
  }
  function renderArtifacts() {
    const artifacts = allArtifacts();
    $('#schemeArtifacts').innerHTML = dataTableHTML(['产物名称', '关联对象', { label: '类型', width: 'category' }, { label: '生成时间', width: 'time' }, '操作'], artifacts.map((artifact) => {
      const key = resultObjectKey(artifact);
      const object = key ? `<button type="button" class="scheme-link" data-scheme-artifact-object="${escape(artifact.id)}">${escape(resultObjectLabel(artifact))}</button>` : escape(resultObjectLabel(artifact));
      return `<tr data-artifact-id="${escape(artifact.id)}"><th scope="row"><button type="button" class="scheme-link" data-scheme-action="view-artifact" data-artifact-id="${escape(artifact.id)}">${escape(artifact.title || '未命名产物')}</button>${!resultCurrent(artifact) ? `<span class="cell-note">${artifact.match === 'related' ? '相关设计' : '历史结构'}</span>` : ''}</th><td>${object}</td><td>${escape(artifactType(artifact))}</td><td>${escape(formatDate(artifact.recordedAt))}</td><td><div class="scheme-actions">${actionButton('view-artifact', '查看分析产物', 'view', `data-artifact-id="${escape(artifact.id)}"`)}</div></td></tr>`;
    }).join(''), { label: '本方案关联的分析产物', fixed: true, className: 'scheme-artifact-table', empty: '暂无关联分析产物。' });
  }

  function renderDetail() {
    const item = scheme();
    context();
    $('#schemeDetailTitle').textContent = item.name;
    const schemeDescription = description({ type: 'whole' });
    $('#schemeSummaryContent').innerHTML = `<dl class="ui-field-list ui-stack">${[['方案编号', item.id], ['创建时间', formatDate(item.created)]].map(([label, value]) => `<div class="scheme-summary-row"><dt class="type-caption muted">${escape(label)}</dt><dd class="type-body">${escape(value)}</dd></div>`).join('')}<div class="scheme-summary-row"><dt class="type-caption muted">描述</dt><dd class="scheme-summary-description"><p class="type-body scheme-description-text${schemeDescription ? '' : ' muted'}">${escape(schemeDescription || '暂无描述')}</p>${actionButton('describe-scheme', schemeDescription ? '编辑描述' : '添加描述', 'edit')}</dd></div></dl>`;
    if (item.sourceConversationId) $('#schemeSummaryContent').insertAdjacentHTML('beforeend', `<button type="button" class="text-btn" data-scheme-action="open-conversation">查看来源会话 · 器件设计与优化</button>`);
    renderStack();
    renderResearch();
    renderArtifacts();
  }

  function objectActions(ctx) {
    if (ctx.type === 'whole') return '';
    if (ctx.type === 'interface') return actionButton('insert-layer', '在此界面插入材料层', 'plus') + actionButton('export-object', '导出界面数据', 'download');
    const index = scheme().layers.indexOf(ctx.layer);
    return actionButton('edit-layer', '编辑材料层', 'edit') + actionButton('move-up', '向上移动（基底侧）', 'up', index === 0 ? 'disabled' : '') + actionButton('move-down', '向下移动（顶电极侧）', 'down', index === scheme().layers.length - 1 ? 'disabled' : '') + actionButton('export-object', '导出材料层数据', 'download') + actionButton('remove-layer', '删除材料层', 'remove');
  }
  const normalizedMaterial = (value) => value.normalize('NFKC').replace(/\s+/g, '');
  const identity = (layers) => JSON.stringify(layers.map((layer) => normalizedMaterial(layer.material)));
  const layerId = () => `layer-${crypto.randomUUID()}`;
  const newSchemeId = () => `PSC-${String(nextNumber++).padStart(3, '0')}`;
  const contactKey = (lower, upper) => JSON.stringify([lower.id, normalizedMaterial(lower.material), upper.id, normalizedMaterial(upper.material)]);
  function commitLayers(layers, objectKey) {
    const source = scheme();
    const changed = identity(source.layers) !== identity(layers);
    const probe = { layers };
    const existing = changed && !isDraft(probe) && schemes.find((entry) => entry.id !== source.id && !isDraft(entry) && identity(entry.layers) === identity(layers));
    if (existing) { open(existing.id); toast('层序与组分相同，已打开已有方案'); return; }
    const contacts = new Map();
    source.layers.slice(0, -1).forEach((lower, index) => {
      const value = source.interfaceDescriptions?.[index];
      if (value) contacts.set(contactKey(lower, source.layers[index + 1]), value);
    });
    const interfaceDescriptions = {};
    layers.slice(0, -1).forEach((lower, index) => {
      const value = contacts.get(contactKey(lower, layers[index + 1]));
      if (value) interfaceDescriptions[index] = value;
    });
    let target = source;
    if (changed && !isDraft(source)) {
      target = { id: newSchemeId(), name: `${source.name} · 新候选`, description: description({ type: 'whole' }), derivedFrom: source.id, layers, interfaceDescriptions, results: [], references: [], created: new Date().toISOString() };
      schemes.unshift(target);
      selectedId = target.id;
    } else {
      target.layers = layers;
      target.interfaceDescriptions = interfaceDescriptions;
    }
    target.updated = new Date().toISOString().slice(0, 10);
    selectedObject = objectKey;
    persist();
    renderLibrary();
    navigate('scheme', target.id, false);
    const heading = context().type === 'whole' ? $('#schemeStructureTitle') : $('#schemeObjectTitle');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    toast(target !== source ? `已生成 ${target.id}，原方案与结果已保留` : '材料层已更新');
  }
  function editLayer(mode) {
    const ctx = context();
    const item = scheme();
    previousFocus = document.activeElement;
    layerEdit = { mode, index: mode === 'edit' ? item.layers.indexOf(ctx.layer) : mode === 'insert' ? ctx.index + 1 : item.layers.length };
    $('#schemeLayerDialogTitle').textContent = mode === 'edit' ? '编辑材料层' : mode === 'insert' ? '插入材料层' : '添加材料层';
    $('#schemeLayerContext').textContent = `${mode === 'insert' ? `${ctx.title} 之间。` : mode === 'add' ? '添加到当前顶电极侧。' : `${ctx.title}。`}${isDraft(item) ? '保存到当前器件方案。' : '层序或组分改变后，将生成新候选并保留原方案。'}`;
    $('#schemeMaterialInput').value = mode === 'edit' ? ctx.layer.material : '';
    $('#schemeRoleInput').value = mode === 'edit' ? ctx.layer.role || '' : '';
    $('#schemeLayerDialog').showModal();
    $('#schemeMaterialInput').focus();
  }
  function modifyLayer(action) {
    const ctx = context();
    if (ctx.type !== 'layer') return;
    const layers = clone(scheme().layers);
    const index = scheme().layers.indexOf(ctx.layer);
    let objectKey = selectedObject;
    if (action === 'remove-layer') { layers.splice(index, 1); objectKey = layers[Math.min(index, layers.length - 1)] ? `layer:${layers[Math.min(index, layers.length - 1)].id}` : 'whole'; }
    if (action === 'move-up' || action === 'move-down') {
      const to = index + (action === 'move-up' ? -1 : 1);
      if (to < 0 || to >= layers.length) return;
      [layers[index], layers[to]] = [layers[to], layers[index]];
    }
    commitLayers(layers, objectKey);
  }
  function objectPayload() {
    const ctx = context();
    if (ctx.type === 'whole') return schemePayload();
    const results = quantitativeResults().filter((result) => resultObjectKey(result) === selectedObject).map(quantitativePayload);
    const analysisArtifacts = allArtifacts().filter((artifact) => resultObjectKey(artifact) === selectedObject).map(artifactPayload);
    const referenceIds = new Set([...results, ...analysisArtifacts].flatMap((entry) => (entry.citations || []).map((citation) => citation.referenceId)));
    return { schemaVersion: 3, schemeId: scheme().id, type: ctx.type, direction: 'substrate-to-top-electrode', results, analysisArtifacts, references: (scheme().references || []).filter((reference) => referenceIds.has(reference.id)), ...(ctx.type === 'layer' ? { position: scheme().layers.indexOf(ctx.layer) + 1, layer: clone(ctx.layer) } : { positions: [ctx.index + 1, ctx.index + 2], lower: clone(ctx.lower), upper: clone(ctx.upper), description: description(ctx) }) };
  }
  function requestDeletion(type) {
    const item = scheme();
    const ctx = context();
    if (type === 'layer' && ctx.type !== 'layer') return;
    previousFocus = document.activeElement;
    pendingDeletion = { type, schemeId: item.id, layerId: type === 'layer' ? ctx.layer.id : null };
    $('#schemeDeleteTitle').textContent = type === 'layer' ? '删除材料层' : '删除器件方案';
    $('#schemeDeleteMessage').textContent = type === 'scheme' ? `确定删除「${item.name}」及其关联数据？` : isDraft(item) ? `确定从「${item.name}」中删除材料层「${ctx.layer.material}」？` : `删除材料层「${ctx.layer.material}」后将生成新候选，原方案保留。`;
    $('#schemeDeleteDialog').showModal();
    $('#schemeDeleteCancel').focus();
  }
  function confirmDeletion() {
    const pending = pendingDeletion;
    if (!pending) return;
    pendingDeletion = null;
    $('#schemeDeleteDialog').close();
    const item = schemes.find((entry) => entry.id === pending.schemeId);
    if (!item) return;
    selectedId = item.id;
    if (pending.type === 'scheme') deleteScheme(item.id);
    else if (item.layers.some((layer) => layer.id === pending.layerId)) {
      selectedObject = `layer:${pending.layerId}`;
      modifyLayer('remove-layer');
    }
  }
  function deleteScheme(id) {
    const index = schemes.findIndex((item) => item.id === id);
    if (index < 0) return;
    lastDeletion = { item: clone(schemes[index]), index };
    schemes.splice(index, 1);
    selectedId = schemes[0]?.id;
    persist();
    $('#schemeUndo').innerHTML = `<div class="card-b ui-row"><span class="type-body">已删除「${escape(lastDeletion.item.name)}」</span>${actionButton('undo-delete', '撤销删除器件方案', 'undo')}${actionButton('dismiss-undo', '关闭撤销提示', 'close')}</div>`;
    $('#schemeUndo').hidden = false;
    navigate('schemes');
    $('[data-scheme-action="undo-delete"]').focus();
  }
  function nameDialog(mode = 'rename') {
    nameMode = mode;
    previousFocus = document.activeElement;
    $('#schemeNameError').hidden = true;
    $('#schemeNameInput').removeAttribute('aria-invalid');
    $('#schemeDialogTitle').textContent = mode === 'create' ? '新建器件方案' : '重命名器件方案';
    $('#schemeNameSubmit').textContent = mode === 'create' ? '创建' : '保存';
    $('#schemeNameInput').value = mode === 'create' ? '' : scheme().name;
    $('#schemeEditDialog').showModal();
    $('#schemeNameInput').focus();
    $('#schemeNameInput').select();
  }
  function schemePayload() {
    const item = scheme();
    return { schemaVersion: 3, id: item.id, name: item.name, created: item.created, updated: item.updated, direction: 'substrate-to-top-electrode', identity: { layers: item.layers.map(({ material }) => ({ composition: material })) }, research: { description: description({ type: 'whole' }), interfaceDescriptions: item.interfaceDescriptions || {}, results: quantitativeResults().map(quantitativePayload), analysisArtifacts: allArtifacts().map(artifactPayload), experimentPlans: allResults().filter((result) => result.kind === 'experiment-plan').map(quantitativePayload), references: item.references || [] }, layers: item.layers };
  }
  function quantitativePayload(result) {
    const { conclusion, summary, explanation, recommendations, chart, artifacts, files, modelInfo, originalData, ...record } = result;
    return { ...record, metrics: quantitativeMetrics(result) };
  }
  function artifactPayload(artifact) {
    const { conclusion, summary, explanation, recommendations, metrics, ...record } = artifact;
    return record;
  }
  function download(payload, filename) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `${filename}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('数据已导出');
  }
  function showEvidence(id) {
    const result = allResults().find((entry) => entry.id === id);
    if (!result) return;
    previousFocus = document.activeElement;
    $('#schemeEvidenceTitle').textContent = result.title;
    $('#schemeEvidenceBody').innerHTML = fields([
      ['记录编号', result.id], ['对应器件方案', scheme().id], ['对应对象', resultObjectLabel(result)], ['数据来源', sourceLabel(result)],
      ['条件', result.conditions || '未记录'], ['方法', result.method || '未记录'], ['记录时间', result.recordedAt || '未记录'],
      ...(result.sample ? [['样品 / 批次', `${result.sample} / ${result.batch || '未记录'}`]] : []),
      ['记录采用的层序与组成', (result.structureSnapshot || scheme().layers).map((layer) => layer.material).join(' / ') || '未记录']
    ]) + (result.inputRow ? `<div class="ui-text-stack"><h3 class="type-subtitle">对应预测输入行</h3><pre class="type-body scheme-reference-content">${escape(JSON.stringify(result.inputRow, null, 2))}</pre></div>` : '') + `<div class="scheme-citations"><span class="type-caption muted">出处</span>${result.citations?.length ? result.citations.map(citationHTML).join('') : `<span class="type-caption muted">${escape(result.source || '未记录')}</span>`}</div>`;
    $('#schemeEvidenceDialog').showModal();
  }
  function showArtifact(id, fileId = null) {
    const artifact = allArtifacts().find((entry) => entry.id === id);
    if (!artifact) return;
    if (!$('#schemeEvidenceDialog').open) previousFocus = document.activeElement;
    $('#schemeEvidenceTitle').textContent = artifact.title || '分析产物';
    const files = artifactFiles(artifact);
    const file = fileId == null ? null : files.find((entry) => entry.id === fileId);
    if (file) {
      $('#schemeEvidenceTitle').textContent = file.filename || '产物文件';
      const preview = imageSource(file) ? `<img class="scheme-artifact-image" src="${escape(imageSource(file))}" alt="${escape(file.filename || artifact.title)}">` : fileContent(file) != null ? `<pre class="type-body scheme-reference-content">${escape(fileContent(file))}</pre>` : '<p class="type-body muted">尚未接入文件内容。</p>';
      $('#schemeEvidenceBody').innerHTML = `<div class="scheme-actions">${actionButton('view-artifact', '返回分析产物', 'back', `data-artifact-id="${escape(id)}"`)}</div>` + fields([['所属产物', artifact.title || '未命名产物'], ['原始路径', file.path || '未记录']]) + preview;
    } else {
      const model = modelFields(artifact);
      const fileRows = files.map((entry) => {
        const available = fileContent(entry) != null || imageSource(entry);
        const attrs = `data-artifact-id="${escape(id)}" data-file-id="${escape(entry.id)}"`;
        return `<tr><th scope="row">${escape(entry.filename || '未命名文件')}</th><td><div class="scheme-actions">${actionButton('preview-artifact-file', '预览文件', 'view', `${attrs}${available ? '' : ' disabled'}`)}${actionButton('download-artifact-file', '下载原始文件', 'download', `${attrs}${available ? '' : ' disabled'}`)}</div></td></tr>`;
      }).join('');
      $('#schemeEvidenceBody').innerHTML = fields([
        ['产物类型', artifactType(artifact)], ['关联对象', resultObjectLabel(artifact)], ['数据来源', artifact.source || sourceLabel(artifact)],
        ['生成时间', formatDate(artifact.recordedAt)], ['分析条件', artifact.conditions || '未记录'],
        ...(artifact.runId ? [['运行编号', artifact.runId]] : [])
      ]) + resultChartHTML(artifact) + artifactDataHTML(artifact) +
        (files.length ? `<div class="ui-text-stack"><h3 class="type-subtitle">产物文件</h3>${dataTableHTML(['文件名', '操作'], fileRows, { label: '分析产物文件' })}</div>` : '') +
        (model.length ? `<div class="ui-text-stack"><h3 class="type-subtitle">模型与拟合信息</h3>${fields(model)}</div>` : '') +
        `<div class="scheme-citations"><span class="type-caption muted">出处</span>${artifact.citations?.length ? artifact.citations.map(citationHTML).join('') : '<span class="type-caption muted">未记录</span>'}</div>`;
    }
    if (!$('#schemeEvidenceDialog').open) $('#schemeEvidenceDialog').showModal();
  }
  function downloadArtifactFile(artifactId, fileId) {
    const artifact = allArtifacts().find((entry) => entry.id === artifactId);
    const file = artifact && artifactFiles(artifact).find((entry) => entry.id === fileId);
    if (!file) return;
    const content = fileContent(file);
    if (content == null && !imageSource(file)) return;
    const url = content == null ? imageSource(file) : URL.createObjectURL(new Blob([content], { type: file.mimeType || 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = file.filename || '分析产物.txt'; link.click();
    if (content != null) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function showPlans() {
    const plans = allResults().filter((result) => result.kind === 'experiment-plan');
    previousFocus = document.activeElement;
    $('#schemeEvidenceTitle').textContent = '验证计划';
    $('#schemeEvidenceBody').innerHTML = dataTableHTML(['样品 / 批次', '测试方法与计划', '条件', '操作'], plans.map((plan) => `<tr><th scope="row">${escape(plan.sample || '未记录')}<span class="cell-note">${escape(plan.batch || '')}</span></th><td>${escape(plan.method || '未记录')}</td><td>${escape(plan.conditions || '未记录')}</td><td><button type="button" class="ui-preview-action" data-scheme-experiment="measurement" data-scheme-id="${escape(scheme().id)}" data-record-id="${escape(plan.id)}" title="录入这次实验的结果" aria-label="录入这次实验的结果">${icon('edit')}</button></td></tr>`).join(''), { label: '本方案的验证计划', empty: '暂无验证计划。' });
    $('#schemeEvidenceDialog').showModal();
  }
  function showReference(id, location = '') {
    const reference = (scheme().references || []).find((entry) => entry.id === id);
    if (!reference) return;
    const content = String(reference.content ?? '');
    const position = location ? content.indexOf(location) : -1;
    const preview = position < 0 ? escape(content) : `${escape(content.slice(0, position))}<mark>${escape(content.slice(position, position + location.length))}</mark>${escape(content.slice(position + location.length))}`;
    if (!$('#schemeEvidenceDialog').open) previousFocus = document.activeElement;
    $('#schemeEvidenceTitle').textContent = reference.title;
    $('#schemeEvidenceBody').innerHTML = fields([
      ['资料类型', reference.kind || '资料'], ['文件名', reference.filename || '未记录'],
      ...(reference.example ? [['数据性质', '示例资料']] : []), ...(location ? [['引用位置', location]] : []),
      ...(reference.authors ? [['作者', reference.authors]] : []), ...(reference.year ? [['年份', reference.year]] : []),
      ...(reference.doi ? [['DOI', reference.doi]] : [])
    ]) + (reference.content != null ? `<pre class="type-body scheme-reference-content">${preview}</pre>` : '<p class="type-body muted">尚未收录可预览的原文。</p>') + (reference.content != null ? `<div class="ui-row scheme-dialog-actions">${actionButton('download-reference', '下载原始资料', 'download', `data-reference-id="${escape(reference.id)}"`)}</div>` : '');
    if (!$('#schemeEvidenceDialog').open) $('#schemeEvidenceDialog').showModal();
    $('#schemeEvidenceBody mark')?.scrollIntoView({ block: 'center' });
  }
  function downloadReference(id) {
    const reference = (scheme().references || []).find((entry) => entry.id === id);
    if (!reference || reference.content == null) return;
    const url = URL.createObjectURL(new Blob([reference.content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = reference.filename || `${reference.title}.txt`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('资料已下载');
  }
  function focusResult(id) {
    const element = $$('[data-result-id]').find((entry) => entry.dataset.resultId === id);
    if (!element) return;
    element.setAttribute('tabindex', '-1');
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'center' });
  }

  $('#schemeNameForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('#schemeNameInput').value.trim();
    if (!name) { $('#schemeNameError').textContent = '请输入方案名称。'; $('#schemeNameError').hidden = false; $('#schemeNameInput').setAttribute('aria-invalid', 'true'); $('#schemeNameInput').focus(); return; }
    if (nameMode === 'create') {
      const item = { id: newSchemeId(), name, layers: [], results: [], references: [], description: '', created: new Date().toISOString(), updated: new Date().toISOString() };
      schemes.unshift(item); selectedId = item.id; selectedObject = 'whole';
    } else { scheme().name = name; scheme().updated = new Date().toISOString(); }
    persist();
    $('#schemeEditDialog').close();
    if (nameMode === 'create' || $('.scheme-detail').classList.contains('active')) navigate('scheme', selectedId);
    else { renderLibrary(); $$('[data-scheme-action="rename"]').find((button) => button.dataset.schemeId === selectedId)?.focus(); }
    toast(storageAvailable ? '器件方案已保存在本机浏览器' : '器件方案已保留在当前页面');
  });
  $('#schemeSearch').addEventListener('input', renderLibrary);
  $('#schemeNameInput').addEventListener('input', () => {
    $('#schemeNameError').hidden = true;
    $('#schemeNameInput').removeAttribute('aria-invalid');
  });
  $('#schemeLibraryNav')?.addEventListener('click', (event) => {
    event.stopImmediatePropagation();
    navigate('schemes');
  }, { capture: true });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-view="conversation"], [data-view="home"], [data-view="knowledge"], #newTaskBtn, .brand-mark, .brand-copy')) return;
    $$('.scheme-global-view').forEach((panel) => panel.classList.remove('active'));
    document.body.classList.remove('scheme-page-open');
    $('#schemeLibraryNav')?.removeAttribute('aria-current');
  }, { capture: true });
  $('#schemeDescriptionForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const ctx = descriptionContext || context();
    const value = $('#schemeDescriptionInput').value.trim();
    if (ctx.type === 'whole') { scheme().description = value; delete scheme().notes; }
    else if (ctx.type === 'layer') ctx.layer.description = value;
    else { scheme().interfaceDescriptions ??= {}; scheme().interfaceDescriptions[ctx.index] = value; }
    scheme().updated = new Date().toISOString();
    persist();
    renderDetail();
    previousFocus = $(`[data-scheme-action="${ctx.type === 'whole' ? 'describe-scheme' : 'describe'}"]`);
    $('#schemeDescriptionDialog').close();
    toast(storageAvailable ? '描述已保存在本机浏览器' : '描述已保留在当前页面');
  });
  $('#schemeLayerForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const material = $('#schemeMaterialInput').value.trim();
    if (!material) { $('#schemeMaterialInput').value = ''; $('#schemeMaterialInput').reportValidity(); return; }
    const layers = clone(scheme().layers);
    const { mode, index } = layerEdit;
    const layer = mode === 'edit' ? layers[index] : { id: layerId() };
    if (mode === 'edit' && normalizedMaterial(layer.material) !== normalizedMaterial(material)) delete layer.description;
    layer.material = material;
    layer.role = $('#schemeRoleInput').value.trim() || '待明确';
    if (mode !== 'edit') layers.splice(index, 0, layer);
    $('#schemeLayerDialog').close();
    commitLayers(layers, `layer:${layer.id}`);
  });
  $('#schemeDeleteDialog').addEventListener('close', () => { pendingDeletion = null; });
  [$('#schemeEditDialog'), $('#schemeEvidenceDialog'), $('#schemeDescriptionDialog'), $('#schemeLayerDialog'), $('#schemeDeleteDialog')].forEach((dialog) => dialog.addEventListener('close', () => {
    if (previousFocus?.isConnected && previousFocus.getClientRects().length) previousFocus.focus();
  }));
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-scheme-action]');
    if (button?.dataset.schemeAction === 'open-conversation' && scheme().sourceConversationId) { location.hash = '#conversation/' + scheme().sourceConversationId; return; }
    if (event.target.closest('#schemeEvidenceDialog [data-scheme-experiment]')) $('#schemeEvidenceDialog').close();
    const reference = event.target.closest('[data-scheme-reference]');
    if (reference) { showReference(reference.dataset.schemeReference, reference.dataset.citationLocation); return; }
    const resultLink = event.target.closest('[data-scheme-focus-result]');
    if (resultLink) { focusResult(resultLink.dataset.schemeFocusResult); return; }
    const artifactLink = event.target.closest('[data-scheme-focus-artifact]');
    if (artifactLink) { showArtifact(artifactLink.dataset.schemeFocusArtifact); return; }
    const artifactObject = event.target.closest('[data-scheme-artifact-object]');
    if (artifactObject) {
      const artifact = allArtifacts().find((entry) => entry.id === artifactObject.dataset.schemeArtifactObject);
      const key = artifact && resultObjectKey(artifact);
      if (key) {
        selectedObject = key; renderDetail();
        const target = $(key === 'whole' ? '#schemeStructureTitle' : '#schemeObjectTitle');
        target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'center' });
      }
      return;
    }
    const researchObject = event.target.closest('[data-scheme-research-object]');
    if (researchObject) {
      const result = allResults().find((entry) => entry.id === researchObject.dataset.schemeResearchObject);
      const key = result && resultObjectKey(result);
      if (!key) return;
      selectedObject = key; renderDetail();
      const target = $(key === 'whole' ? '#schemeStructureTitle' : '#schemeObjectTitle');
      target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'center' });
      return;
    }
    const openButton = event.target.closest('[data-scheme-open]');
    if (openButton && !button) { open(openButton.dataset.schemeOpen); return; }
    const object = event.target.closest('[data-scheme-object]');
    if (object) { const objectKey = object.dataset.schemeObject; selectedObject = objectKey; renderDetail(); $$('[data-scheme-object]').find((button) => button.dataset.schemeObject === objectKey)?.focus({ preventScroll: true }); return; }
    const source = event.target.closest('[data-scheme-evidence]');
    if (source) { showEvidence(source.dataset.schemeEvidence); return; }
    if (!button || button.disabled) return;
    if (button.dataset.schemeId) selectedId = button.dataset.schemeId;
    const action = button.dataset.schemeAction;
    if (action === 'view') open(selectedId);
    if (action === 'view-artifact') showArtifact(button.dataset.artifactId);
    if (action === 'preview-artifact-file') showArtifact(button.dataset.artifactId, button.dataset.fileId);
    if (action === 'download-artifact-file') downloadArtifactFile(button.dataset.artifactId, button.dataset.fileId);
    if (action === 'view-plans') showPlans();
    if (action === 'create') nameDialog('create');
    if (action === 'back') navigate('schemes');
    if (action === 'rename') nameDialog();
    if (action === 'describe' || action === 'describe-scheme') {
      previousFocus = document.activeElement;
      const ctx = action === 'describe-scheme' ? { type: 'whole', title: scheme().name, label: '整体器件' } : context();
      descriptionContext = ctx;
      $('#schemeDescriptionContext').textContent = `${ctx.label} · ${ctx.title}`;
      $('#schemeDescriptionInput').value = description(ctx);
      $('#schemeDescriptionDialog').showModal();
      $('#schemeDescriptionInput').focus();
    }
    if (action === 'export') download(schemePayload(), scheme().id);
    if (action === 'export-object') download(objectPayload(), `${scheme().id}-${selectedObject.replace(':', '-')}`);
    if (action === 'preview-reference') showReference(button.dataset.referenceId);
    if (action === 'download-reference') downloadReference(button.dataset.referenceId);
    if (action === 'delete-scheme') requestDeletion('scheme');
    if (action === 'remove-layer') requestDeletion('layer');
    if (action === 'confirm-delete') confirmDeletion();
    if (action === 'close-delete') $('#schemeDeleteDialog').close();
    if (action === 'undo-delete' && lastDeletion) {
      schemes.splice(lastDeletion.index, 0, lastDeletion.item); lastDeletion = null; persist();
      $('#schemeUndo').hidden = true; renderLibrary(); $('#schemeLibraryTitle').focus(); toast('器件方案已恢复');
    }
    if (action === 'dismiss-undo') { lastDeletion = null; $('#schemeUndo').hidden = true; $('#schemeLibraryTitle').focus(); }
    if (action === 'edit-layer') editLayer('edit');
    if (action === 'add-layer') editLayer('add');
    if (action === 'insert-layer') editLayer('insert');
    if (['move-up', 'move-down'].includes(action)) modifyLayer(action);
    if (action === 'close-dialog') $('#schemeEditDialog').close();
    if (action === 'close-evidence') $('#schemeEvidenceDialog').close();
    if (action === 'close-description') $('#schemeDescriptionDialog').close();
    if (action === 'close-layer') $('#schemeLayerDialog').close();
    if (action === 'clear-search') { $('#schemeSearch').value = ''; renderLibrary(); $('#schemeSearch').focus(); }
  });
  // Formal scheme records are global; process snapshots stay in the conversation.
  const findByLayers = (layers) => !isDraft({ layers }) && schemes.find((item) => !isDraft(item) && identity(item.layers) === identity(layers));
  function researchRecords(id) {
    const item = schemes.find((entry) => entry.id === id);
    if (!item) return [];
    return clone([...quantitativeResults(item), ...allResults(item).filter((result) => result.kind === 'experiment-plan')].map(quantitativePayload).map((result) => {
      const object = result.object || { type: 'whole' };
      const snapshot = result.structureSnapshot || item.layers;
      const layer = object.type === 'layer' && snapshot.find((entry) => entry.id === object.layerId);
      const lower = object.type === 'interface' && snapshot.find((entry) => entry.id === object.lowerLayerId);
      const upper = object.type === 'interface' && snapshot.find((entry) => entry.id === object.upperLayerId);
      const metricKeys = { '光电转换效率 PCE': 'pce', 'PCE': 'pce', '稳定时长': 'stability', '高温稳定时长': 'stability', '开路电压 Voc': 'voc', '短路电流密度 Jsc': 'jsc', '填充因子 FF': 'ff' };
      const metrics = Array.isArray(result.metrics) ? Object.fromEntries(result.metrics.map((metric) => [metric.key || metricKeys[metric.label] || metric.label, metric.value])) : result.metrics || {};
      return {
        ...result, id: result.kind ? result.id : `${item.id}::${result.id}`, sourceRecordId: result.id, schemeId: item.id,
        kind: result.kind || (result.sourceType === 'measurement' ? 'measurement' : result.sourceType === 'calculation' ? 'prediction' : 'analysis'),
        target: object.type === 'whole' ? '整体器件' : layer ? `材料层 · ${layer.material}` : `${lower?.material || '待明确'} / ${upper?.material || '待明确'}`,
        snapshot, metrics, conditions: result.inputConditions || (typeof result.conditions === 'object' ? result.conditions : {}), conditionsText: typeof result.conditions === 'string' ? result.conditions : '',
        source: sourceLabel(result), demo: result.sourceType === 'example',
        evidenceIds: (result.citations || []).map((citation) => `${item.id}::${citation.referenceId}`)
      };
    }));
  }
  function saveWorking({ layers, name, sourceId }) {
    const existing = findByLayers(layers);
    if (existing) return { scheme: clone(existing), existing: true };
    const source = schemes.find((entry) => entry.id === sourceId);
    const contacts = new Map();
    source?.layers.slice(0, -1).forEach((lower, index) => {
      if (source.interfaceDescriptions?.[index]) contacts.set(contactKey(lower, source.layers[index + 1]), source.interfaceDescriptions[index]);
    });
    const interfaceDescriptions = {};
    layers.slice(0, -1).forEach((lower, index) => {
      const value = contacts.get(contactKey(lower, layers[index + 1]));
      if (value) interfaceDescriptions[index] = value;
    });
    let target;
    if (source && isDraft(source)) {
      target = source;
      target.layers = clone(layers);
      target.name = name || target.name;
    } else {
      target = { id: newSchemeId(), name: name || '器件方案', layers: clone(layers), results: [], references: [], description: source?.description || source?.notes || '', created: new Date().toISOString().slice(0, 10), ...(source ? { derivedFrom: source.id } : {}) };
      schemes.unshift(target);
    }
    target.interfaceDescriptions = interfaceDescriptions;
    target.updated = new Date().toISOString().slice(0, 10);
    persist(); renderLibrary();
    return { scheme: clone(target), existing: false };
  }
  function saveResearchRecord(schemeId, record) {
    const target = schemes.find((entry) => entry.id === schemeId);
    if (!target) return false;
    target.results ||= [];
    const index = target.results.findIndex((entry) => entry.id === record.id);
    const saved = clone({
      id: record.id, kind: record.kind, title: `${record.kind === 'measurement' ? '实测结果' : '验证计划'} · ${record.sample}`,
      schemeId, object: { type: 'whole' }, sourceType: record.kind === 'measurement' ? 'measurement' : 'manual', source: record.source,
      sample: record.sample, batch: record.batch, method: record.method, referenceId: record.referenceId,
      inputConditions: record.conditions, conditions: Object.entries(record.conditions || {}).map(([key, value]) => value ? `${({ temperature: '温度', light: '光照', atmosphere: '气氛 / 封装', electrical: '工作条件', endpoint: '老化终点' })[key] || key}：${value}` : '').filter(Boolean).join(' · '),
      structureSnapshot: record.snapshot, recordedAt: record.created, citations: [],
      metrics: Object.entries(record.metrics || {}).map(([key, value]) => ({ key, label: key === 'pce' ? '光电转换效率 PCE' : '稳定时长', value, unit: key === 'pce' ? '%' : 'h' }))
    });
    if (index < 0) target.results.push(saved); else target.results[index] = saved;
    if (target.researchRecords) target.researchRecords = target.researchRecords.filter((entry) => entry.id !== record.id);
    persist(); renderLibrary();
    if ($('[data-view-panel="scheme"]').classList.contains('active') && selectedId === schemeId) renderDetail();
    return true;
  }
  function refreshArchive(schemeId) {
    persist(); renderLibrary();
    if ($('[data-view-panel="scheme"]').classList.contains('active') && selectedId === schemeId) renderDetail();
  }
  function saveQuantitativeResult(schemeId, result) {
    const target = schemes.find((entry) => entry.id === schemeId);
    if (!target || !result?.id || result.scope === 'dataset' || result.kind === 'experiment-plan' || !result.object ||
      !['literature', 'manual', 'measurement', 'calculation'].includes(result.sourceType) || resultObjectKey(result, target) == null ||
      (result.sourceType === 'calculation' && !hasInputRow(result.inputRow))) return false;
    const metrics = quantitativeMetrics(result);
    if (!metrics.length) return false;
    const saved = clone({
      id: result.id, title: result.title || '定量结果', kind: result.sourceType === 'measurement' ? 'measurement' : result.kind,
      scope: 'object', object: result.object, sourceType: result.sourceType, source: result.source,
      metrics, conditions: conditionText(result.conditions), method: result.method || '', recordedAt: result.recordedAt || '',
      inputRow: result.inputRow, sample: result.sample, batch: result.batch, uncertainty: result.uncertainty,
      structureSnapshot: result.structureSnapshot || target.layers, citations: result.citations || []
    });
    target.results ||= [];
    const index = target.results.findIndex((entry) => entry.id === saved.id);
    if (index < 0) target.results.push(saved); else target.results[index] = saved;
    refreshArchive(schemeId);
    return true;
  }
  function saveAnalysisArtifact(schemeId, artifact) {
    const target = schemes.find((entry) => entry.id === schemeId);
    if (!target || !artifact?.id || !(artifact.chart || artifact.files?.length || artifact.rows?.length || modelFields(artifact).length)) return false;
    const saved = clone({
      id: artifact.id, title: artifact.title || '分析产物', type: artifact.type || 'analysis', object: artifact.object,
      scope: 'dataset', sourceType: artifact.sourceType, source: artifact.source, match: artifact.match,
      runId: artifact.runId, recordedAt: artifact.recordedAt || '', conditions: conditionText(artifact.conditions),
      structureSnapshot: artifact.structureSnapshot || target.layers, citations: artifact.citations || [],
      files: artifact.files || [], chart: artifact.chart, columns: artifact.columns, rows: artifact.rows, modelInfo: artifact.modelInfo
    });
    target.analysisArtifacts ||= [];
    const index = target.analysisArtifacts.findIndex((entry) => entry.id === saved.id);
    if (index < 0) target.analysisArtifacts.push(saved); else target.analysisArtifacts[index] = saved;
    refreshArchive(schemeId);
    return true;
  }
  window.PVKDesignLibrary = {
    navigate, open,
    getReferences: () => schemes.map((item) => ({ cat: 'scheme', id: item.id, text: item.id + ' · ' + item.name })),
    list: () => clone(schemes), get: (id) => clone(schemes.find((item) => item.id === id) || null),
    findByLayers: (layers) => clone(findByLayers(layers) || null), saveWorking,
    getResearchRecords: researchRecords, saveResearchRecord, renderChart: resultChartHTML,
    saveQuantitativeResult, saveAnalysisArtifact,
    getQuantitativeResults: (id) => { const item = schemes.find((entry) => entry.id === id); return clone(item ? quantitativeResults(item).map(quantitativePayload) : []); },
    getAnalysisArtifacts: (id) => { const item = schemes.find((entry) => entry.id === id); return clone(item ? allArtifacts(item).map(artifactPayload) : []); }
  };
  renderLibrary();
  let hash = location.hash;
  try { hash = decodeURIComponent(hash); } catch (_) { /* Ignore malformed deep links. */ }
  if (hash === '#schemes') navigate('schemes', null, false);
  else if (hash.startsWith('#scheme/')) open(hash.slice(8));
})();
