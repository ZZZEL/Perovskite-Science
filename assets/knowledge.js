(function () {
  'use strict';
  const root = document.querySelector('[data-view-panel="knowledge"]');
  const { toast } = window.PerovskiteDemo;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const paths = {
    back: '<path d="m14 6-6 6 6 6M8 12h13"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    trash: '<path d="M5 7h14M10 11v6M14 11v6M8 7l1-3h6l1 3M7 7l1 14h8l1-14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
    file: '<path d="M6 3h8l5 5v13H6V3Zm8 0v6h5M9 13h7M9 17h7"/>', folder: '<path d="M3 7V4h6l3 3h9v13H3V7Z"/>',
    chat: '<path d="M4 4h16v13H9l-5 4V4Z"/>', download: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>'
  };
  const icon = (name) => `<svg class="ui-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.file}</svg>`;
  const format = (name) => name.includes('.') ? name.split('.').pop().toUpperCase() : '文件';
  const sizeLabel = (bytes) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  const normalize = (text) => String(text || '').normalize('NFKC').toLocaleLowerCase();
  const localPath = (path) => typeof path === 'string' && /^\.\/assets\/case-data\/[\w\u0080-\uffff/ .()-]+$/.test(path) && !path.includes('..');
  const textFormats = new Set(['TXT', 'MD', 'CSV', 'TSV', 'JSON']);
  const allowed = new Set(['PDF', 'DOC', 'DOCX', 'XLS', 'XLSX']);
  const isResourceAllowed = file => window.PVKFiles.allowed(file.name) || Boolean(file.experimentId && /\.(csv|json)$/i.test(file.name));
  let docs = [], removed = new Set(), db = null, pending = [], busy = false, initialized = false;
  let groups = [], selected = null, query = '';
  let fileMenu = null, fileMenuTrigger = null;
  const expandedGroups = new Set();
  const visibleFileLimit = 5;
  const hiddenKey = (sessionId, id) => JSON.stringify([sessionId, id]);
  const fileCategories = [
    { id: 'user', title: '我的上传', empty: '暂无' },
    { id: 'ai', title: '对话输出', empty: '暂无' }
  ];
  const categoryOf = (file) => file.origin === 'ai' ? 'ai' : 'user';
  const canDownload = (file) => file.blob instanceof Blob || typeof file.content === 'string' || localPath(file.path);
  const action = (name, label, symbol, attrs = '', disabled = false) => `<button type="button" class="ui-preview-action" data-kb-action="${name}" title="${esc(label)}" aria-label="${esc(label)}" ${attrs}${disabled ? ' disabled' : ''}>${icon(symbol)}</button>`;
  const csv = (columns, rows) => [columns.map((c) => typeof c === 'object' ? c.label || c.key : c), ...rows].map((row) => row.map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');

  root.innerHTML = `<div class="wrap kb-page ui-page-stack">
    <header class="ui-page-header"><div class="ui-page-heading"><div class="ui-page-title"><h1 id="kbTitle" class="type-page">资料库</h1></div><div class="ui-page-actions"><label class="ui-section-search"><span class="sr-only">搜索会话或文件</span><input type="search" class="kb-search" id="kbSearch" placeholder="搜索会话或文件…" aria-controls="kbMineList"></label></div></div></header>
    <div id="kbMatches" class="sr-only" role="status"></div><div id="kbMineList" class="ui-stack kb-session-list" aria-busy="true"><p class="kb-empty" role="status">正在读取资料…</p></div>
  </div>`;

  function collect(includeHidden = false) {
    const sessions = window.PVKSessionFiles.list();
    const used = new Set(), references = [];
    const result = sessions.map((session) => {
      const files = new Map();
      const script = session.caseStudy && window.PVKDemoCases.forSession(session);
      const builtin = script && (script.id === 'stability' ? window.PVKDeviceDemo.documents : script.documents || []);
      function add(file) {
        if (!file?.name || !isResourceAllowed(file)) return;
        const bundled = window.PVKFiles.get(file.name);
        if (bundled && !file.blob) Object.assign(file, { blob: window.PVKFiles.blob(file.name), mime: bundled.mime, content: file.content || bundled.text, size: sizeLabel(bundled.size) });
        const previous = files.get(file.id);
        files.set(file.id, { origin: 'user', ...previous, ...file, resourceCategory: file.resourceCategory || previous?.resourceCategory, sessionId: session.id, kinds: [...new Set([...(previous?.kinds || []), ...(file.kinds || [])])] });
      }
      function mention(value, messageIndex, role) {
        const input = typeof value === 'string' ? { name: value } : value;
        if (!input?.name) return;
        const resourceId = input.resourceId || (session.files || []).findLast((f) => f.name === input.name && f.resourceId)?.resourceId;
        const saved = docs.find((d) => resourceId ? d.id === resourceId : d.sessionId === session.id && d.title === input.name);
        const source = builtin && builtin.find((d) => d.name === input.name);
        if (saved) used.add(saved.id);
        const id = saved ? 'doc:' + saved.id : 'name:' + input.name;
        const previous = files.get(id);
        add({ id, name: input.name, origin: saved?.origin || input.origin || (role === 'assistant' ? 'ai' : previous?.origin || 'user'), resourceCategory: saved?.resourceCategory || input.resourceCategory || source?.resourceCategory, kinds: ['提及'], ...(source ? { content: source.text, path: source.path } : {}), ...(saved ? { blob: saved.blob, content: saved.text || undefined, uploaded: saved.uploaded, documentId: saved.id } : {}), size: saved?.size || (input.size != null ? sizeLabel(input.size) : ''), messageIndex: previous?.messageIndex ?? messageIndex });
      }
      (session.files || []).forEach((file) => mention(file));
      (session.files || []).filter(file => file.experimentId && typeof file.content === 'string').forEach(file => add({ ...file, id: 'name:' + file.name, origin: 'ai', resourceCategory: '实验数据', kinds: ['产出'], content: file.content }));
      (session.messages || []).forEach((message, messageIndex) => {
        (message.files || []).forEach((file) => mention(file, messageIndex, message.role));
        (message.references || []).forEach((reference) => {
          if (reference.cat === 'file') mention(reference.id, messageIndex);
          if (reference.cat !== 'document') return;
          const document = docs.find((d) => d.id === reference.id);
          if (document) { used.add(document.id); add({ id: 'doc:' + document.id, documentId: document.id, name: document.title, origin: document.origin || 'user', resourceCategory: document.resourceCategory, content: document.text || undefined, blob: document.blob, size: document.size, kinds: ['提及'], messageIndex }); }
          else references.push({ sessionId: session.id, reference, messageIndex });
        });
      });
      docs.filter((d) => d.sessionId === session.id).forEach((d) => { used.add(d.id); mention({ name: d.title, resourceId: d.id }); });
      const stepIndex = (source) => source ? source.messageIndex ?? session.messages.findIndex((m) => m.role === (source.role || 'assistant') && m.step === source.step) : undefined;
      const addProcess = (process, cursor) => {
        (process.deliverables || []).forEach((file) => add({ id: 'out:' + file.filename, name: file.filename, origin: 'ai', resourceCategory: file.resourceCategory, content: file.columns?.length && file.rows?.length ? csv(file.columns, file.rows) : file.content, mime: file.mime, kinds: ['产出'], messageIndex: stepIndex({ step: cursor }) }));
        [...(process.composition || []), ...(process.interfaces || [])].forEach((object) => (object.artifacts || []).forEach((artifact) => {
          const messageIndex = stepIndex(artifact.source || object.source || (cursor ? { step: cursor } : null));
          const resourceCategory = artifact.resourceCategory || object.resourceCategory || (object.analysisResult?.model_used ? 'training' : undefined);
          if (artifact.columns?.length && artifact.rows?.length) add({ id: 'table:' + artifact.id, name: artifact.filename || (artifact.title || artifact.id) + '.xlsx', content: csv(artifact.columns, artifact.rows), origin: 'ai', resourceCategory, kinds: ['产出'], messageIndex });
          (artifact.files || []).forEach((file) => add({ ...file, id: 'out:' + (file.id || file.name || file.path), name: file.name || file.filename || file.path?.split('/').pop(), origin: file.origin || 'ai', resourceCategory: file.resourceCategory || resourceCategory, kinds: ['产出'], messageIndex }));
        }));
      };
      if (script) {
        const cursor = session.caseStudy.cursor, progress = window.PVKConversationFlow.progress(session.id);
        for (let turn = 1; turn <= cursor; turn++) addProcess(script.workbench(turn, session.caseStudy.schemeId, turn === cursor ? progress : undefined), turn);
        if (script.id === 'stability') {
          const available = window.PVKDeviceDemo.availableReport(cursor, progress, session);
          window.PVKDeviceDemo.reportTurns.filter((turn) => turn <= available).forEach((turn) => {
            const report = window.PVKDeviceDemo.report(turn);
            add({ id: `report:${report.version}:pdf`, name: `器件设计报告-v${report.version}.pdf`, origin: 'ai', kinds: ['产出'], messageIndex: stepIndex({ step: turn }) });
          });
        }
      } else addProcess(session.researchProcess || {});
      const idTime = /^chat-([a-z0-9]+)-/.exec(session.id)?.[1];
      return { id: session.id, title: session.title, time: session.updatedAt || session.createdAt || (idTime ? parseInt(idTime, 36) : null), updated: Boolean(session.updatedAt), files: [...files.values()] };
    });
    const index = new Map(result.flatMap((group) => group.files.map((file) => [hiddenKey(group.id, file.id), file])));
    references.forEach(({ sessionId, reference, messageIndex }) => {
      let file = index.get(reference.id);
      if (!file) {
        try {
          const [sourceSessionId, id] = JSON.parse(reference.id);
          const document = typeof id === 'string' && id.startsWith('doc:') && docs.find((d) => d.id === id.slice(4));
          if (document) file = { id, sessionId: sourceSessionId, name: document.title, documentId: document.id, origin: document.origin || 'user', resourceCategory: document.resourceCategory, blob: document.blob, content: document.text || undefined, size: document.size };
        } catch (_) { /* Unrecognized legacy references remain in their messages. */ }
      }
      if (!file) return;
      if (file.documentId) used.add(file.documentId);
      const group = result.find((g) => g.id === sessionId);
      const existing = group.files.find((f) => hiddenKey(sessionId, f.id) === reference.id || f.referenceId === reference.id);
      if (existing) { existing.kinds = [...new Set([...existing.kinds, '提及'])]; existing.messageIndex ??= messageIndex; }
      else group.files.push({ ...file, id: 'ref:' + reference.id, referenceId: reference.id, sessionId, kinds: ['提及'], messageIndex });
    });
    if (!includeHidden) result.forEach((group) => { group.files = group.files.filter((file) => !removed.has(hiddenKey(group.id, file.id))); });
    const unassigned = docs.filter((d) => !d.demo && !used.has(d.id) && !sessions.some((s) => s.id === d.sessionId)).map((d) => ({ id: 'doc:' + d.id, documentId: d.id, name: d.title, origin: d.origin || 'user', resourceCategory: d.resourceCategory, content: d.text || undefined, blob: d.blob, size: d.size, kinds: ['提及'], sessionId: 'unassigned' })).filter((d) => includeHidden || !removed.has(hiddenKey('unassigned', d.id)));
    if (unassigned.length) result.push({ id: 'unassigned', title: '未归属资料', files: unassigned });
    result.forEach((group) => { group.files = group.files.filter(isResourceAllowed); });
    return result.filter((group) => group.id !== 'unassigned' || group.files.length);
  }
  function routeSelection() { try { return location.hash.startsWith('#resources/') ? decodeURIComponent(location.hash.slice(11)) : null; } catch (_) { return null; } }
  function sessionTime(group) {
    const date = group.time ? new Date(group.time) : null;
    if (!date || !Number.isFinite(date.getTime())) return '<span class="kb-session-time">时间未记录</span>';
    const text = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(date).replaceAll('/', '-');
    return `<time class="kb-session-time" datetime="${date.toISOString()}" title="${group.updated ? '更新于' : '创建于'} ${text}">${text}</time>`;
  }
  function fileRow(file, group, hidden = false) {
    const attrs = `data-id="${esc(file.id)}" data-session="${esc(group.id)}"`;
    return `<article class="kb-file-row" role="listitem" data-doc-id="${esc(file.id)}" data-origin="${file.origin === 'ai' ? 'ai' : 'user'}" aria-label="${esc(file.name)}"${hidden ? ' hidden' : ''}>
      <span class="kb-mf-fmt" aria-hidden="true">${window.PVKFiles.icon(file.name)}</span>
      <span class="kb-mf-name" title="${esc(file.name)}">${esc(file.name)}</span>
      <button type="button" class="ui-preview-action" data-kb-action="more" ${attrs} title="更多操作" aria-label="${esc(file.name)}的更多操作" aria-haspopup="menu" aria-expanded="false">${window.REEVisuals.icon('more-horizontal')}</button>
    </article>`;
  }
  function categorySection(group, category, index) {
    const files = group.files.filter((file) => categoryOf(file) === category.id);
    const key = hiddenKey(group.id, category.id), expanded = expandedGroups.has(key);
    const id = `kbCategoryFiles${index}-${category.id}`;
    return `<section class="kb-file-category" data-resource-category="${category.id}" aria-labelledby="${id}Title">
      <div class="kb-category-head"><h3 class="type-body" id="${id}Title">${category.title}</h3></div>
      <div class="kb-session-files" id="${id}" role="list" aria-label="${esc(group.title)} · ${category.title}"${files.length ? '' : ' hidden'}>${files.map((file, i) => fileRow(file, group, i >= visibleFileLimit && !expanded)).join('')}</div>
      ${files.length ? '' : `<p class="kb-category-empty type-caption muted">${category.empty}</p>`}
      ${files.length > visibleFileLimit ? `<button type="button" class="kb-files-toggle" data-kb-action="toggle-files" data-session="${esc(group.id)}" data-category="${category.id}" aria-expanded="${expanded}" aria-controls="${id}">${expanded ? '显示更少' : '显示更多'}</button>` : ''}
    </section>`;
  }
  function closeFileMenu(restoreFocus = false) {
    fileMenu?.remove(); fileMenu = null;
    const trigger = fileMenuTrigger; fileMenuTrigger = null;
    trigger?.setAttribute('aria-expanded', 'false'); trigger?.removeAttribute('aria-controls');
    if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
  }
  function openFileMenu(trigger, file, last = false) {
    const alreadyOpen = trigger === fileMenuTrigger;
    closeFileMenu();
    if (alreadyOpen) return;
    const attrs = `data-id="${esc(file.id)}" data-session="${esc(file.sessionId)}"`;
    const canLocate = file.sessionId !== 'unassigned' && Number.isInteger(file.messageIndex) && file.messageIndex >= 0;
    fileMenu = document.createElement('div'); fileMenu.id = 'kbFileMenu'; fileMenu.className = 'pl-menu kb-file-menu';
    fileMenu.setAttribute('role', 'menu'); fileMenu.setAttribute('aria-label', file.name + '的操作');
    const item = (name, label, symbol, enabled = true) => `<button type="button" class="pl-mi" role="menuitem" data-kb-action="${name}" ${attrs}${enabled ? '' : ' disabled aria-disabled="true"'}>${icon(symbol)}${label}</button>`;
    fileMenu.innerHTML = item('preview', '预览', 'eye') + item('source', '在对话中查看', 'chat', canLocate) + item('download', '下载', 'download', canDownload(file));
    document.body.append(fileMenu); fileMenuTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true'); trigger.setAttribute('aria-controls', fileMenu.id);
    window.REEDropdown.place(fileMenu, trigger);
    const items = [...fileMenu.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    items[last ? items.length - 1 : 0].focus({ preventScroll: true });
  }
  function render() {
    closeFileMenu();
    groups = collect(); selected = routeSelection();
    if (selected && !groups.some((g) => g.id === selected)) { selected = null; history.replaceState(null, '', '#resources'); }
    const term = normalize(query);
    const visible = groups.map((group) => ({ ...group, files: normalize(group.title).includes(term) ? group.files : group.files.filter((file) => normalize(`${file.name} ${file.label || ''} ${file.content || ''}`).includes(term)) })).filter((group) => group.files.length);
    const list = document.getElementById('kbMineList');
    list.innerHTML = visible.map((group, index) => `<section class="ui-section kb-session" data-resource-session="${esc(group.id)}" aria-labelledby="kbSessionTitle${index}">
      <div class="ui-section-head"><h2 class="ui-section-title type-title kb-session-title" id="kbSessionTitle${index}">${group.id === 'unassigned' ? `<span class="kb-session-label">${esc(group.title)}</span>` : `<a class="kb-session-link" href="#conversation/${encodeURIComponent(group.id)}">${window.REEVisuals.icon('chat')}<span>${esc(group.title)}</span></a>`}</h2>${sessionTime(group)}</div>
      <div class="kb-session-body">${fileCategories.map((category) => categorySection(group, category, index)).join('')}</div>
    </section>`).join('') || '<p class="kb-empty type-body muted" role="status">' + (query ? '没有匹配的会话或文件' : '暂无会话资料') + '</p>';
    document.getElementById('kbMatches').textContent = visible.length ? '资料列表已更新' : query ? '没有匹配的会话或文件' : '暂无会话资料';
    list.setAttribute('aria-busy', initialized ? 'false' : 'true');
    if (root.classList.contains('active')) document.title = '资料库 · 钙钛矿科学发现平台';
  }
  function scrollToSession() {
    if (!root.classList.contains('active')) return;
    const section = Array.from(root.querySelectorAll('[data-resource-session]')).find((el) => el.dataset.resourceSession === routeSelection());
    section?.scrollIntoView({ block: 'start' });
  }
  function navigate(id) {
    query = ''; document.getElementById('kbSearch').value = '';
    location.hash = id ? '#resources/' + encodeURIComponent(id) : '#resources'; render(); scrollToSession();
  }
  function dialog(id, title, content, footer = '', wide = false, options = {}) {
    const previous = document.activeElement, urls = [], el = document.createElement('dialog');
    const scroll = { left: window.scrollX, top: window.scrollY };
    el.id = id; el.className = `ui-dialog${wide ? ' ui-dialog-size-wide' : ''}${footer ? ' ui-dialog-has-actions' : ''}${options.card ? ' kb-preview-dialog' : ''}`;
    el.setAttribute('aria-labelledby', id + 'Title');
    el.innerHTML = options.card
      ? `<header class="card-h ui-card-h-inline"><div class="ui-card-heading"><h2 class="ui-dialog-title" id="${id}Title" title="${esc(title)}">${esc(title)}</h2></div><div class="ui-card-actions">${options.actions || ''}${action('close', '关闭预览', 'close')}</div></header><div class="card-b" id="kbPreviewContent" tabindex="0" role="region" aria-label="文件内容">${content}</div>`
      : `<header class="ui-dialog-header"><h2 class="ui-dialog-title" id="${id}Title">${esc(title)}</h2><button type="button" class="ui-dialog-close" data-kb-action="close" aria-label="关闭弹窗">${icon('close')}</button></header><div class="ui-dialog-body">${content}</div>${footer ? `<footer class="ui-dialog-footer">${footer}</footer>` : ''}`;
    document.body.append(el);
    el.addEventListener('close', () => { urls.forEach((url) => URL.revokeObjectURL(url)); el.remove(); if (previous?.isConnected) previous.focus({ preventScroll: true }); else document.getElementById('kbSearch').focus({ preventScroll: true }); });
    el.addEventListener('click', (event) => { if (event.target !== el || busy) return; const r = el.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) el.close(); });
    el.addEventListener('cancel', (event) => { if (busy) event.preventDefault(); });
    el.objectUrl = (blob) => { const url = URL.createObjectURL(blob); urls.push(url); return url; };
    el.showModal(); window.scrollTo({ ...scroll, behavior: 'instant' }); return el;
  }
  function preview(file) {
    const el = dialog('kbPreview', file.name, '', '', true, { card: true });
    const body = el.querySelector('#kbPreviewContent'), ext = format(file.name);
    if (ext === 'PDF' && (file.blob || localPath(file.path))) {
      const object = document.createElement('object'); object.className = 'kb-preview-pdf'; object.type = 'application/pdf'; object.data = (file.blob ? el.objectUrl(file.blob) : file.path) + '#toolbar=0'; object.setAttribute('aria-label', file.name); object.textContent = '浏览器暂不支持 PDF 预览。'; body.append(object);
    } else if (typeof file.content === 'string' && file.content.length) {
      const pre = document.createElement('pre'); pre.className = 'kb-preview-text'; pre.textContent = file.content; body.append(pre);
    } else body.insertAdjacentHTML('beforeend', `<p class="ui-dialog-description">${canDownload(file) ? '此文件格式暂不支持预览。' : '此会话仅保留了文件名，尚未保存原文件内容。'}</p>`);
  }
  function syncWorkbenchPreviews(session) {
    const state = session.workbench || (session.workbench = {});
    if (!initialized) return (state.previewFiles || []).map((id) => `file-${encodeURIComponent(id)}`);
    const files = collect(true).find((group) => group.id === session.id)?.files || [];
    const requested = [...new Set(state.previewFiles || [])].filter((id) => files.some((file) => file.id === id));
    state.previewFiles = requested;
    document.querySelectorAll('[data-resource-preview-session]').forEach((panel) => {
      const id = panel.dataset.workbenchPanel;
      if (panel.dataset.resourcePreviewSession !== session.id || !requested.some((fileId) => `file-${encodeURIComponent(fileId)}` === id)) {
        if (panel.previewURL) URL.revokeObjectURL(panel.previewURL);
        panel.remove(); document.getElementById(`tab-${id}`)?.remove();
      }
    });
    requested.forEach((fileId) => {
      const key = `file-${encodeURIComponent(fileId)}`;
      if (document.getElementById(`tab-${key}`)) return;
      const file = files.find((entry) => entry.id === fileId);
      if (!file) return;
      const tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'workbench-tab tab wp-tab';
      tab.id = `tab-${key}`; tab.dataset.workbenchTab = key; tab.title = file.name; tab.textContent = file.name;
      tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `panel-${key}`);
      tab.setAttribute('aria-selected', 'false'); tab.tabIndex = -1;
      document.querySelector('.workbench-tabs .tabbar-track').insertBefore(tab, document.querySelector('.workbench-tabs .tabbar-slider'));
      const panel = document.createElement('section');
      panel.className = 'workbench-panel research-document-panel resource-preview-panel';
      panel.id = `panel-${key}`; panel.dataset.workbenchPanel = key;
      panel.dataset.resourcePreviewSession = session.id; panel.dataset.resourcePreviewFile = fileId;
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id);
      const header = document.createElement('header'); header.className = 'report-preview-header';
      const title = document.createElement('span'); title.className = 'report-preview-name'; title.title = file.name; title.textContent = file.name;
      const downloadButton = document.createElement('button'); downloadButton.type = 'button'; downloadButton.className = 'btn btn-ghost btn-sm';
      downloadButton.dataset.kbAction = 'download'; downloadButton.dataset.id = file.id; downloadButton.dataset.session = session.id;
      downloadButton.innerHTML = window.REEVisuals.icon('download') + '<span>下载</span>';
      downloadButton.setAttribute('aria-label', `下载 ${file.name}`);
      header.append(title, downloadButton);
      const body = document.createElement('div'); body.className = 'resource-preview-body'; body.tabIndex = 0; body.setAttribute('role', 'region'); body.setAttribute('aria-label', `${file.name}预览`);
      const extName = format(file.name);
      if (extName === 'PDF' && (file.blob instanceof Blob || localPath(file.path))) {
        const object = document.createElement('object'); object.className = 'resource-preview-pdf'; object.type = 'application/pdf';
        panel.previewURL = file.blob instanceof Blob ? URL.createObjectURL(file.blob) : null;
        object.data = (panel.previewURL || file.path) + '#toolbar=0'; object.setAttribute('aria-label', file.name);
        object.textContent = '浏览器暂不支持 PDF 预览。'; body.append(object);
      } else if (typeof file.content === 'string' && file.content.length) {
        const pre = document.createElement('pre'); pre.className = 'kb-preview-text'; pre.textContent = file.content; body.append(pre);
      } else if (file.blob instanceof Blob && /\.(docx|xlsx)$/i.test(file.name)) {
        body.textContent = '正在读取文件…';
        window.PVKFilePreview.renderOffice(file.blob, file.name).then((content) => { if (body.isConnected) body.replaceChildren(content); }).catch(() => {
          if (body.isConnected) body.textContent = '无法读取文件内容，可下载原文件查看。';
        });
      } else {
        const message = document.createElement('p'); message.className = 'ui-dialog-description';
        message.textContent = canDownload(file) ? '此文件格式暂不支持内容预览。' : '此会话仅保留了文件名，尚未保存原文件内容。'; body.append(message);
      }
      panel.append(header, body); document.querySelector('#workbenchPane').append(panel);
    });
    return requested.map((id) => `file-${encodeURIComponent(id)}`);
  }
  function download(file) {
    if (!canDownload(file)) return;
    const blob = file.blob || (typeof file.content === 'string' ? new Blob([file.content], { type: file.mime || 'text/plain;charset=utf-8' }) : null);
    const link = document.createElement('a'), url = blob ? URL.createObjectURL(blob) : file.path;
    link.href = url; link.download = file.name; document.body.append(link); link.click(); link.remove();
    if (blob) setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function transaction(stores, mutate) {
    if (!db) return Promise.resolve();
    return new Promise((resolve, reject) => { const tx = db.transaction(stores, 'readwrite'); mutate(tx); tx.oncomplete = resolve; tx.onabort = () => reject(tx.error || new Error('保存失败')); tx.onerror = () => {}; });
  }
  const requestResult = (request) => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  async function openStorage() {
    try {
      db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('perovskite-knowledge-v1', 1);
        request.onupgradeneeded = () => { request.result.createObjectStore('documents', { keyPath: 'id' }); request.result.createObjectStore('settings'); };
        request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); request.onblocked = () => reject(new Error('存储被占用'));
      });
      [docs, removed] = await Promise.all([requestResult(db.transaction('documents').objectStore('documents').getAll()), requestResult(db.transaction('settings').objectStore('settings').get('resource-hidden-v1')).then((value) => new Set(value || []))]);
      db.onversionchange = () => { db.close(); db = null; toast('本地存储连接已关闭，本次文件修改仅在当前页面有效'); };
    } catch (_) { db?.close(); db = null; toast('当前浏览器无法保存本地资料，本次修改仅在当前页面有效'); }
  }
  async function captureFiles(files, sessionId) {
    await ready;
    const chosen = Array.from(files);
    files = chosen.filter((file) => window.PVKFiles.allowed(file.name) && file.size <= 20 * 1024 * 1024);
    if (chosen.length !== files.length) toast('仅支持 PDF、Word、Excel 文件，单个文件不超过 20 MB');
    const records = await Promise.all(Array.from(files).map(async (file) => ({ id: 'upload-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)), title: file.name, blob: file, size: sizeLabel(file.size), text: textFormats.has(format(file.name)) ? await file.slice(0, 200000).text() + (file.size > 200000 ? '\n\n[预览已截断，完整内容请下载原文件]' : '') : '', uploaded: new Date().toISOString(), ...(sessionId ? { sessionId } : {}) })));
    try { await transaction('documents', (tx) => records.forEach((record) => tx.objectStore('documents').put(record))); }
    catch (_) { toast('原文件未能保存到浏览器，本次页面仍可预览和下载'); }
    docs.push(...records); render();
    return records.map((d) => ({ name: d.title, size: d.blob.size, resourceId: d.id }));
  }
  function openUpload(sessionId) {
    selected = sessionId;
    if (!selected || selected === 'unassigned') return;
    pending = [];
    const el = dialog('kbUpload', '添加文件', `<p class="ui-dialog-description">添加到「${esc(groups.find((g) => g.id === selected)?.title)}」</p><div class="kb-upload-zone" id="kbDropZone">${icon('upload')}<span class="type-body">拖拽文件到这里，或选择文件</span><button class="btn btn-ghost" type="button" data-kb-action="choose">选择文件</button><input type="file" id="kbFileInput" multiple accept=".pdf,.doc,.docx,.xls,.xlsx" hidden><span class="type-caption muted">PDF、Word、Excel · 单个文件 ≤ 20 MB</span></div><div class="kb-upload-list" id="kbPending" hidden></div><p class="ui-dialog-error" id="kbUploadError" role="alert" hidden></p>`, '<button class="btn btn-ghost" type="button" data-kb-action="close">取消</button><button class="btn" type="button" id="kbSaveUpload" data-kb-action="save-upload" disabled>添加文件</button>');
    el.dataset.session = selected;
    el.querySelector('input').addEventListener('change', (e) => { queueFiles(e.target.files); e.target.value = ''; });
    const zone = el.querySelector('#kbDropZone');
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-dragging'); });
    zone.addEventListener('dragleave', (e) => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('is-dragging'); });
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('is-dragging'); queueFiles(e.dataTransfer.files); });
  }
  function uploadError(message) { const el = document.getElementById('kbUploadError'); el.textContent = message; el.hidden = !message; }
  function queueFiles(files) {
    const rejected = [];
    for (const file of files) {
      if (!allowed.has(format(file.name))) { rejected.push(`${file.name}：不支持的文件格式`); continue; }
      if (file.size > 20 * 1024 * 1024) { rejected.push(`${file.name}：超过 20 MB`); continue; }
      if (!pending.some((f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified)) pending.push(file);
    }
    uploadError(rejected.join('；')); renderPending();
  }
  function renderPending() {
    const list = document.getElementById('kbPending'); list.hidden = !pending.length;
    list.innerHTML = pending.map((f, i) => `<div class="kb-upload-file">${icon('file')}<span class="type-body">${esc(f.name)}</span><span class="type-caption">${sizeLabel(f.size)}</span>${action('remove-pending', `移除 ${f.name}`, 'close', `data-index="${i}"`)}</div>`).join('');
    document.getElementById('kbSaveUpload').disabled = !pending.length;
  }
  async function saveUpload() {
    if (busy || !pending.length) return;
    const el = document.getElementById('kbUpload'); busy = true;
    el.querySelectorAll('button, input').forEach((c) => { c.disabled = true; }); document.getElementById('kbSaveUpload').textContent = '正在保存…';
    try { await captureFiles(pending, el.dataset.session); el.close(); toast(`已添加 ${pending.length} 份文件${db ? '' : '（仅本次页面有效）'}`); }
    catch (_) { uploadError('文件读取失败，请重试。'); el.querySelectorAll('button, input').forEach((c) => { c.disabled = false; }); document.getElementById('kbSaveUpload').textContent = '添加文件'; }
    finally { busy = false; }
  }
  function remove(file) {
    const el = dialog('kbRemove', '移除资料', `<p class="type-body">从资料列表中移除「${esc(file.name)}」？</p><p class="ui-dialog-description">来源消息和原文件会保留。</p><p class="ui-dialog-error" role="alert" hidden></p>`, '<button class="btn btn-ghost" type="button" data-kb-action="close">取消</button><button class="btn btn-danger" type="button" id="kbConfirmRemove">移除</button>');
    el.querySelector('#kbConfirmRemove').addEventListener('click', async (event) => {
      event.target.disabled = true; busy = true;
      const next = new Set(removed).add(hiddenKey(file.sessionId, file.id));
      try { await transaction('settings', (tx) => tx.objectStore('settings').put([...next], 'resource-hidden-v1')); removed = next; render(); document.getElementById('kbPreview')?.close(); el.close(); toast('已从资料列表移除'); }
      catch (_) { const error = el.querySelector('[role="alert"]'); error.hidden = false; error.textContent = '移除未能保存，请重试。'; event.target.disabled = false; }
      finally { busy = false; }
    });
  }
  function assign(file) {
    const sessions = groups.filter((g) => g.id !== 'unassigned');
    if (!sessions.length) { toast('请先创建一个会话'); return; }
    const el = dialog('kbAssign', '归入会话', `<label class="ui-field"><span>选择会话</span><select class="ui-input" id="kbAssignSession">${sessions.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join('')}</select></label><p class="ui-dialog-error" role="alert" hidden></p>`, '<button class="btn btn-ghost" type="button" data-kb-action="close">取消</button><button class="btn" type="button" id="kbConfirmAssign">归入会话</button>');
    el.querySelector('#kbConfirmAssign').addEventListener('click', async (event) => {
      const record = docs.find((d) => d.id === file.documentId), sessionId = el.querySelector('select').value;
      event.target.disabled = true; busy = true;
      try { const next = { ...record, sessionId }; await transaction('documents', (tx) => tx.objectStore('documents').put(next)); Object.assign(record, next); document.getElementById('kbPreview')?.close(); el.close(); navigate(sessionId); toast('文件已归入会话'); }
      catch (_) { const error = el.querySelector('[role="alert"]'); error.hidden = false; error.textContent = '未能保存，请重试。'; event.target.disabled = false; }
      finally { busy = false; }
    });
  }
  document.getElementById('kbSearch').addEventListener('input', (e) => { query = e.target.value; expandedGroups.clear(); render(); });
  document.addEventListener('pointerdown', (event) => {
    if (fileMenu && !fileMenu.contains(event.target) && event.target !== fileMenuTrigger && !fileMenuTrigger?.contains(event.target)) closeFileMenu();
  });
  document.addEventListener('focusin', (event) => {
    if (fileMenu && !fileMenu.contains(event.target) && event.target !== fileMenuTrigger) closeFileMenu();
  });
  document.addEventListener('keydown', (event) => {
    const trigger = event.target.closest('[data-kb-action="more"]');
    if (trigger && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const file = groups.find((g) => g.id === trigger.dataset.session)?.files.find((f) => f.id === trigger.dataset.id);
      if (file) openFileMenu(trigger, file, event.key === 'ArrowUp');
      return;
    }
    if (!fileMenu?.contains(event.target)) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      closeFileMenu(true); return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = [...fileMenu.querySelectorAll('[role="menuitem"]:not(:disabled)')], index = items.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
    items[next].focus({ preventScroll: true });
  });
  window.addEventListener('resize', () => closeFileMenu(true));
  document.addEventListener('scroll', (event) => {
    if (!fileMenu || fileMenu.contains(event.target)) return;
    const rect = fileMenuTrigger.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) closeFileMenu();
    else window.REEDropdown.place(fileMenu, fileMenuTrigger);
  }, true);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-kb-action]'); if (!button || button.disabled) return;
    const name = button.dataset.kbAction, sessionId = button.dataset.session || selected;
    if (name === 'toggle-files') {
      const scroll = { left: window.scrollX, top: window.scrollY };
      const key = hiddenKey(sessionId, button.dataset.category);
      const expanded = !expandedGroups.has(key);
      if (expanded) expandedGroups.add(key); else expandedGroups.delete(key);
      const section = button.closest('[data-resource-category]');
      const rows = [...section.querySelectorAll('.kb-file-row')];
      rows.forEach((row, index) => { row.hidden = !expanded && index >= visibleFileLimit; });
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? '显示更少' : '显示更多';
      window.scrollTo({ ...scroll, behavior: 'instant' });
      return;
    }
    const file = groups.find((g) => g.id === sessionId)?.files.find((d) => d.id === button.dataset.id) || (['preview', 'workbench-preview', 'download'].includes(name) ? collect(true).find((g) => g.id === sessionId)?.files.find((d) => d.id === button.dataset.id) : null);
    if (name === 'more' && file) { openFileMenu(button, file); return; }
    if (fileMenu?.contains(button)) closeFileMenu(true);
    if (name === 'close' && !busy) button.closest('dialog').close();
    if (name === 'open') navigate(sessionId);
    if (name === 'back') navigate(null);
    if (name === 'conversation' || name === 'source') { button.closest('dialog')?.close(); window.PVKSessionFiles.open(sessionId, file?.messageIndex); }
    if (name === 'preview' && file) preview(file);
    if (name === 'workbench-preview' && file) window.PVKWorkbenchContext.openFilePreview(file.id);
    if (name === 'download' && file) download(file);
    if (name === 'remove' && file) remove(file);
    if (name === 'assign' && file) assign(file);
    if (name === 'upload') openUpload(sessionId);
    if (name === 'choose') document.getElementById('kbFileInput').click();
    if (name === 'save-upload') saveUpload();
    if (name === 'remove-pending') { pending.splice(Number(button.dataset.index), 1); renderPending(); }
    if (name === 'clear') { query = ''; document.getElementById('kbSearch').value = ''; render(); document.getElementById('kbSearch').focus(); }
  });
  document.addEventListener('pvk:sessions-changed', () => { if (root.classList.contains('active')) render(); });
  document.addEventListener('pvk:execution-progress', () => { if (root.classList.contains('active')) render(); });
  window.addEventListener('hashchange', () => { render(); scrollToSession(); }); window.addEventListener('popstate', () => { render(); scrollToSession(); });
  window.PVKResources = { render, captureFiles, syncWorkbenchPreviews, openWorkbenchPreviewByName(name, sessionId) {
    const file = collect(true).find((group) => group.id === sessionId)?.files.find((entry) => entry.name === name);
    if (file) window.PVKWorkbenchContext.openFilePreview(file.id);
  }, fileNameHTML(name, sessionId) {
    const file = collect(true).find((g) => g.id === sessionId)?.files.find((f) => f.name === name);
    if (!file) return null;
    return `<button type="button" class="kb-mf-open" data-kb-action="workbench-preview" data-id="${esc(file.id)}" data-session="${esc(sessionId)}" title="预览 ${esc(name)}"><span class="kb-mf-name">${esc(name)}</span></button>`;
  } };
  window.PVKKnowledge = { getReferences: () => [...new Map(collect().flatMap((group) => group.files.map((file) => { const id = file.referenceId || hiddenKey(group.id, file.id); return [id, { cat: 'document', id, text: file.name }]; }))).values()] };
  const ready = openStorage().then(() => { initialized = true; render(); scrollToSession(); window.PVKWorkbenchContext.refreshMessages(); window.PVKWorkbenchContext.refreshWorkbench(); });
  render();
})();
