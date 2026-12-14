(function () {
  'use strict';

  const iconPaths = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    home: '<path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/>',
    'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4V4Z"/><path d="M20 4h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-2h3V4Z"/>',
    'chevron-left': '<path d="M11 4 7 8l4 4"/>',
    'chevron-right': '<path d="m7 4 4 4-4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    message: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.3-.7L4 20l1.6-3.7A7.2 7.2 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
    layers: '<path d="m12 3 8 4.2-8 4.2-8-4.2L12 3Z"/><path d="m4 12 8 4.2 8-4.2M4 16.8l8 4.2 8-4.2"/>',
    database: '<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7"/>',
    activity: '<path d="M3 12h4l2-7 4 14 2-7h6"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 3-4 3 2 4-6"/>',
    flask: '<path d="M9 3h6M10 3v5l-5.5 9.2A2 2 0 0 0 6.2 20h11.6a2 2 0 0 0 1.7-2.8L14 8V3"/><path d="M8 15h8"/>',
    more: '<circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/>',
    nodes: '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="m8 11 8-4M8 13l8 4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-.9.9-1.8 1.1-1.8 2.5M12 16.5h.01"/>',
    share: '<circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/>',
    download: '<path d="M12 3v11M8 10l4 4 4-4M5 20h14"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M22 12h-2M12 22v-2M2 12h2"/>',
    trending: '<path d="M4 16 10 10l4 4 6-7"/><path d="M15 7h5v5"/>',
    sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    paperclip: '<path d="m8 12 5.7-5.7a3 3 0 1 1 4.2 4.2L10 18.4a4.5 4.5 0 0 1-6.4-6.4l8.5-8.5"/>',
    at: '<circle cx="12" cy="12" r="8"/><path d="M16 13.5a2.8 2.8 0 1 1-1.6-2.5v3.2c0 1.1 1.4 1.3 1.6-.1V9"/>',
    'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    play: '<path d="m8 5 10 7-10 7V5Z"/>',
    undo: '<path d="M9 8 5 12l4 4"/><path d="M5 12h8a5 5 0 0 1 5 5"/>',
    redo: '<path d="m15 8 4 4-4 4"/><path d="M19 12h-8a5 5 0 0 0-5 5"/>',
    expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M21 16v5h-5"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    refresh: '<path d="M19 8a8 8 0 1 0 1 7"/><path d="M19 4v4h-4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5M10 13h5M10 17h5"/>',
    grip: '<path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01"/>',
    trash: '<path d="M5 7h14M10 11v6M14 11v6M8 7l1-3h6l1 3M7 7l1 14h8l1-14"/>',
    pencil: '<path d="m4 16-.8 4.8L8 20l11-11-3.8-3.8L4 16Z"/><path d="m13 6 3.8 3.8"/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="1"/><path d="M16 8V5H5v11h3"/>',
    'chevron-up': '<path d="m5 15 7-7 7 7"/>',
    'chevron-down': '<path d="m5 9 7 7 7-7"/>'
  };
  document.querySelectorAll('.icon').forEach((el) => {
    const key = Array.from(el.classList).find((name) => name.indexOf('icon-') === 0)?.replace('icon-', '');
    if (key && iconPaths[key]) el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + iconPaths[key] + '</svg>';
  });

  let layers = [
    { id: 'ito', role: '透明电极', material: 'ITO', thickness: 150, note: '底部透明导电层' },
    { id: 'sno2', role: '电子传输层', material: 'SnO₂', thickness: 30, note: '稳定性关键层' },
    { id: 'passivation', role: '其他', material: 'BAI', thickness: 1.2, note: '候选界面分子' },
    { id: 'perovskite', role: '钙钛矿吸光层', material: 'FA₀.₈Cs₀.₂Pb(I₀.₈Br₀.₂)₃', thickness: 600, note: '稳定性候选组分' },
    { id: 'spiro', role: '空穴传输层', material: 'Spiro-OMeTAD', thickness: 180, note: '传输与能级匹配' },
    { id: 'au', role: '金属电极', material: 'Au', thickness: 80, note: '顶电极' }
  ].map(PVKLayerTypes.normalize);
  let selectedId = 'perovskite';
  let history = [];
  let future = [];
  let selectedTask = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const toastEl = $('#toast');
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function hydrateIcon(el) {
    const key = Array.from(el.classList).find((name) => name.indexOf('icon-') === 0)?.replace('icon-', '');
    if (key && iconPaths[key]) el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + iconPaths[key] + '</svg>';
  }
  $$('[data-sidebar-icon]').forEach((el) => { el.outerHTML = window.REEVisuals.icon(el.dataset.sidebarIcon); });
  function renderAllStructure() { saveSessions(); window.PVKResearch?.setContext(); }

  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
  function escapeAttr(value) { return escapeHtml(value).replace(/`/g, '&#96;'); }
  function applyReeConversationShell() {
    const layout = $('.conversation-layout');
    const chatColumn = $('.chat-column', layout);
    const contextColumn = $('.context-column', layout);
    if (!layout || !chatColumn || !contextColumn || layout.dataset.reeShell === 'true') return;

    /* Keep the business markup, but mount it into the same structural contract
       used by REE-Science: chat-page → chat-flow / composer / work-panel. */
    layout.classList.add('chat-page', 'has-panel', 'workbench-collapsed');
    layout.dataset.reeShell = 'true';
    const center = document.createElement('div');
    center.className = 'conversation-center';
    layout.insertBefore(center, chatColumn);

    const stream = $('#chatStream', chatColumn);
    const flow = document.createElement('div');
    flow.className = 'chat-flow';
    const flowCol = document.createElement('div');
    flowCol.className = 'chat-col';
    if (stream) flowCol.appendChild(stream);
    flow.appendChild(flowCol);
    center.appendChild(flow);

    const composerWrap = $('.composer-wrap', chatColumn);
    const composerDock = $('.composer.is-dock', composerWrap);
    if (composerWrap && composerDock) {
      center.appendChild(composerDock);
      composerWrap.remove();
    }

    const split = document.createElement('div');
    split.className = 'wp-split';
    split.tabIndex = 0;
    split.setAttribute('role', 'separator');
    split.setAttribute('aria-label', '调整工作台宽度');
    layout.insertBefore(split, contextColumn);
    contextColumn.classList.add('work-panel-wrap');
    $('.workbench-shell', contextColumn)?.classList.add('work-panel');
    $('.workbench-tabs', contextColumn)?.classList.add('wp-tabs');
    $$('.workbench-tab', contextColumn).forEach((tab) => tab.classList.add('wp-tab'));
    $('.workbench-pane', contextColumn)?.classList.add('wp-body');
    chatColumn.remove();
    window.PVKSubagents.mount(center);
  }
  function mountWorkbenchPanels() {
    const pane = $('#workbenchPane');
    if (!pane) return;
    $$('.view-container > [data-workbench-panel]').forEach((panel) => pane.appendChild(panel));
  }
  const workbenchDomains = ['interface', 'composition'];
  function syncWorkbenchTabControls() {
    $$('.workbench-tab-item').forEach((item) => {
      if (!item.querySelector('.workbench-tab')) item.remove();
    });
    $$('.workbench-tab').forEach((tab) => {
      if (tab.dataset.workbenchTab === 'agents') return;
      let item = tab.closest('.workbench-tab-item');
      if (!item) {
        item = document.createElement('div');
        item.className = 'workbench-tab-item';
        item.setAttribute('role', 'presentation');
        tab.before(item); item.append(tab);
        const label = document.createElement('span');
        label.className = 'workbench-tab-label';
        label.append(...tab.childNodes); tab.append(label);
        const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.classList.add('ui-icon', 'workbench-tab-icon');
        icon.setAttribute('viewBox', '0 0 24 24');
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor');
        icon.setAttribute('stroke-width', '1.5');
        icon.setAttribute('stroke-linecap', 'round');
        icon.setAttribute('stroke-linejoin', 'round');
        icon.setAttribute('aria-hidden', 'true');
        const glyphs = {
          interface: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',
          composition: '<path d="M5 4v16h15M9 15l4-5 4 2 4-7"/>'
        };
        icon.innerHTML = glyphs[tab.dataset.workbenchTab] || '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Zm0 0v6h6M8 13h8M8 17h6"/>';
        tab.prepend(icon);
        const close = document.createElement('button');
        close.type = 'button'; close.className = 'workbench-tab-close';
        close.dataset.workbenchClose = tab.dataset.workbenchTab;
        close.innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
        item.append(close);
      }
      item.hidden = tab.hidden;
      const close = item.querySelector('.workbench-tab-close');
      close.hidden = tab.hasAttribute('data-workbench-placeholder');
      close.setAttribute('aria-label', `关闭${tab.textContent}`);
      close.title = `关闭${tab.textContent}`;
    });
  }
  function syncWorkbench(session) {
    if (!session) return;
    const data = session.researchProcess || {};
    const completed = window.PVKConversationFlow.workbenchTabs(session);
    const available = workbenchDomains.filter((domain) => {
      if (domain === 'interface' && window.PVKRecipeConfirmation.pending(session)) return false;
      if (domain === 'interface' && window.PVKRecipeConfirmation.chosen(session)) return true;
      return session.caseStudy ? completed.includes(domain)
        : completed.includes(domain) || Boolean(data[{ composition: 'composition', interface: 'interfaces' }[domain]]?.length);
    });
    // Each conversation starts in the agent workspace; later user choices persist.
    if (!session.workbench) {
      session.workbench = { tabs: [], open: true, autoOpenBlocked: false };
      session.tab = 'agents';
    }
    const state = session.workbench;
    // Retain the selected preview during startup, before the business preview renderer mounts.
    const previewTabs = window.PVKDeviceDemoUI ? window.PVKDeviceDemoUI.syncReportTabs(session)
      : (state.previewReports || []).map((cursor) => `report-${cursor}`);
    available.push(...previewTabs);
    available.push(...(window.PVKResources ? window.PVKResources.syncWorkbenchPreviews(session)
      : (state.previewFiles || []).map((id) => `file-${encodeURIComponent(id)}`)));
    state.closedTabs = (state.closedTabs || []).filter((domain) => workbenchDomains.includes(domain));
    const added = available.filter((domain) => !(state.availableTabs || state.tabs || []).includes(domain) && !state.closedTabs.includes(domain));
    state.availableTabs = available;
    const visible = available.filter((domain) => !state.closedTabs.includes(domain));
    const hasAgents = window.PVKSubagents.hasActivity(session);
    delete state.agentsAvailable;
    state.tabs = visible;
    if (!state.autoOpenBlocked) state.open = true;
    if (added.length && session.tab !== 'agents') session.tab = added.includes(session.tab) ? session.tab : added.at(-1);
    if (session.tab !== 'agents' && !visible.includes(session.tab)) session.tab = visible[0] || 'agents';
    $$('.workbench-tab').forEach((tab) => {
      if (tab.dataset.workbenchTab === 'agents') { tab.hidden = false; return; }
      tab.removeAttribute('data-workbench-placeholder');
      if (workbenchDomains.includes(tab.dataset.workbenchTab)) tab.setAttribute('aria-controls', `panel-${tab.dataset.workbenchTab}`);
      tab.hidden = !visible.includes(tab.dataset.workbenchTab);
    });
    const agentDivider = $('.workbench-agent-divider');
    if (agentDivider) agentDivider.hidden = visible.length === 0;
    syncWorkbenchTabControls();
    window.PVKSubagents.setSections(Boolean(visible.length), hasAgents);
    setWorkbenchTab(session.tab);
    window.PVKWorkbenchShell.refresh();
  }
  function openWorkbench(tabName, { animate = false } = {}) {
    if (tabName === 'retrieval') { window.PVKConversationFlow.revealRetrieval(); return; }
    const session = sessions.find((item) => item.id === selectedTask);
    if (!session?.workbench) return;
    const state = session.workbench;
    if (tabName && tabName !== 'agents' && !(state.availableTabs || state.tabs).includes(tabName)) return;
    const changed = session.tab !== tabName;
    if (tabName === 'agents' && changed) state.agentReturnTab = session.tab || state.emptyTab || 'interface';
    if (tabName) state.closedTabs = (state.closedTabs || []).filter((id) => id !== tabName);
    state.open = true; state.autoOpenBlocked = false;
    state.emptyOpen = state.tabs.length === 0;
    if (tabName) session.tab = tabName;
    syncWorkbench(session);
    if (changed && tabName === 'agents') window.PVKSubagents.reveal(animate);
  }
  function setWorkbenchOpen(open) {
    const session = sessions.find((item) => item.id === selectedTask);
    if (!session?.workbench) return;
    if (!open) window.PVKWorkbenchShell.preserveWidth();
    session.workbench.open = open;
    session.workbench.emptyOpen = open && session.workbench.tabs.length === 0;
    session.workbench.autoOpenBlocked = !open;
    syncWorkbench(session);
    saveSessions();
    $(open ? '#workbenchCollapse' : '#workbenchReopen')?.focus({ preventScroll: true });
  }
  function closeWorkbenchTab(tabName) {
    const session = sessions.find((item) => item.id === selectedTask);
    const state = session?.workbench;
    if (!state?.tabs.includes(tabName)) return;
    const tabs = $$('.workbench-tab:not([hidden])').map((tab) => tab.dataset.workbenchTab);
    const index = tabs.indexOf(tabName);
    if (workbenchDomains.includes(tabName)) {
      state.closedTabs = [...new Set([...(state.closedTabs || []), tabName])];
    } else if (tabName.startsWith('report-')) {
      state.previewReports = (state.previewReports || []).filter((key) => `report-${key}` !== tabName);
    } else if (tabName.startsWith('file-')) {
      state.previewFiles = (state.previewFiles || []).filter((id) => `file-${encodeURIComponent(id)}` !== tabName);
    }
    if (session.tab === tabName) session.tab = tabs[index + 1] || tabs[index - 1] || null;
    syncWorkbench(session);
    const target = $('.workbench-tab.active')
      || (window.PVKSubagents.hasActivity(session) ? $('#workbenchAgentToggle') : $('.conversation-main .cmd-input'));
    target?.focus({ preventScroll: true });
  }
  function setWorkbenchTab(tabName) {
    const session = sessions.find((item) => item.id === selectedTask);
    if (session) $('#workbenchShell').dataset.session = session.id;
    const empty = Boolean(session?.workbench && !session.workbench.tabs.length);
    const agentSelected = tabName === 'agents' || empty;
    const panelName = agentSelected ? 'agents' : (session?.workbench?.tabs || workbenchDomains).includes(tabName) ? tabName : null;
    if (session) {
      session.tab = panelName;
      if (!agentSelected) session.workbench.agentReturnTab = panelName;
    }
    $$('.workbench-tab').forEach((tab) => {
      const active = !tab.hidden && tab.dataset.workbenchTab === panelName;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      const close = tab.closest('.workbench-tab-item')?.querySelector('.workbench-tab-close');
      if (close) close.tabIndex = active ? 0 : -1;
    });
    $$('.workbench-pane > [data-workbench-panel]').forEach((panel) => {
      const active = panel.dataset.workbenchPanel === panelName;
      panel.classList.toggle('active', active);
      panel.setAttribute('aria-hidden', String(!active));
    });
    const emptyPanel = $('#workbenchEmpty');
    emptyPanel.setAttribute('aria-labelledby', `tab-${empty && !agentSelected ? panelName : 'interface'}`);
    emptyPanel.querySelector('p').textContent = panelName === 'composition' ? '暂无组分分析' : '暂无器件结构';
    window.PVKWorkbenchShell.syncPreviewHeader();
    window.PVKSubagents.syncView();
    if (selectedTask) saveSessions();
    window.PVKWorkbenchShell.paintTabs(true);
    window.PVKSubagents.revealNavigation($('.workbench-tab.active'));
  }
  function mountConversationArchitecture() {
    mountWorkbenchPanels();
    window.PVKWorkbenchShell.mount($('.conversation-layout'));
    setWorkbenchTab(null);
  }
  function showView(viewName, updateRoute = true) {
    if (viewName === 'experiments') { window.location.assign('./experiments.html' + (location.hash.startsWith('#experiments') ? location.hash : '#experiments')); return; }
    const aliases = { schemes: 'home', scheme: 'home', task: 'conversation', workbench: 'composition', plan: 'composition', evidence: 'retrieval', loop: 'interface', candidates: 'composition', run: 'conversation' };
    viewName = aliases[viewName] || viewName;
    const panelName = viewName === 'conversation' ? 'composition' : viewName;
    const isKnowledge = viewName === 'knowledge';
    const isHome = viewName === 'home';
    if (isHome || isKnowledge) window.PVKConversationFlow.settle(sessions.find((item) => item.id === selectedTask));
    $$('[data-view-panel]').forEach((panel) => panel.classList.toggle('active', panel.dataset.viewPanel === (isHome ? 'home' : isKnowledge ? 'knowledge' : 'conversation')));
    $$('[data-view]').forEach((item) => {
      const active = isHome ? item.dataset.view === 'home' : isKnowledge ? item.dataset.view === 'knowledge' : item.dataset.view === 'conversation' && item.dataset.task === selectedTask;
      item.classList.toggle('active', active);
      item.closest('.task-item')?.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });
    if (workbenchDomains.includes(panelName) && viewName !== 'conversation') openWorkbench(panelName);
    if (updateRoute) setRoute(isHome ? '#home' : isKnowledge ? '#resources' : '#conversation/' + encodeURIComponent(selectedTask));
    closeTaskMenu();
    document.title = isHome ? '钙钛矿科学发现平台' : isKnowledge ? '资料库 · 钙钛矿科学发现平台' : (sessions.find((item) => item.id === selectedTask)?.title || '对话') + ' · 钙钛矿科学发现平台';
    if (isKnowledge) window.PVKResources?.render();
    $$('.page-tab[data-view-target]').forEach((tab) => tab.classList.toggle('active', tab.dataset.viewTarget === viewName));
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.PVKWorkbenchShell.refresh();
  }
  window.PerovskiteDemo = { showView, toast };
  function openDevice() { showView('workbench'); }
  function addChatMessage(text, references = []) {
    const session = sessions.find((item) => item.id === selectedTask);
    if (!session || window.PVKConversationFlow.busy(session)) return;
    if (session.caseStudy && (!session.recipeSelection || session.recipeSelection.demo)) {
      const script = window.PVKDemoCases.forSession(session);
      const next = script.steps[session.caseStudy.cursor];
      if (next && text.replace(/\s/g, '') === next.user.replace(/\s/g, '')) { advanceCase(text, references); return; }
      session.messages.push({ role: 'user', text, references });
      const reply = !next ? script.completion
        : '已记录你的补充内容。当前为预设案例演示，这条补充会保留在对话中。下一条预设内容已填入输入框，可继续演示“' + next.title + '”。';
      // A non-scripted confirmation may change the design constraints. Keep it
      // visible without silently treating it as approval of the scripted plan.
      const message = { role: 'assistant', text: reply };
      session.messages.push(message);
      presentReply(session, message); fillCaseInput(session); saveSessions(); return;
    }
    session.messages.push({ role: 'user', text, references });
    const question = /界面|SAM/i.test(text) ? '请补充相邻层的材料、拟比较的分子和评价指标。' : /组分|稳定|效率|PCE/i.test(text) ? '请补充当前组分、测试条件，以及效率和稳定性的目标。' : /结构|器件|层序/i.test(text) ? '请按基底到顶电极的顺序描述各层材料；未明确的组成可以先保留为待定。' : '可以继续补充研究背景、已有资料和希望解决的具体问题。';
    const message = { role: 'assistant', text: '已记录你的研究需求。' + question };
    session.messages.push(message);
    presentReply(session, message);
    saveSessions();
    const flow = $('#chatStream').closest('.chat-flow');
    flow.scrollTop = flow.scrollHeight;
  }
  function submitChat() {
    const input = $('#chatInput');
    const session = sessions.find((item) => item.id === selectedTask);
    const files = session?.pendingFiles || [];
    const text = input.value.trim() || files.map((file) => file.name).join('\n');
    if (!text || composing || window.PVKConversationFlow.busy(sessions.find((item) => item.id === selectedTask))) return;
    const references = files.map((file) => ({ cat: 'file', id: file.name, text: file.name }));
    session.pendingFiles = [];
    input.value = '';
    renderChatFiles();
    addChatMessage(text, references);
    saveSessions();
    syncSendButtons();
  }
  function openSubagents() { window.PVKSubagents.open(); }
  function closeSubagents() { window.PVKSubagents.close(); }
  // Conversations own messages, working inputs and research process snapshots.
  const sessionStorageKey = 'pvk.conversations.v1';
  let sessions = window.PVKDemoCases.cases.map((item) => window.PVKDemoCases.history(item.id));
  let demoCatalogVersion = 0;
  let homeFiles = [];
  let composing = false;
  let storageWarned = false;
  try {
    const saved = JSON.parse(localStorage.getItem(sessionStorageKey));
    if (saved?.version === 1 && Array.isArray(saved.sessions) && saved.sessions.every((item) =>
      typeof item.id === 'string' && typeof item.title === 'string' && Array.isArray(item.messages) && item.messages.every((message) => ['user', 'assistant'].includes(message.role) && typeof message.text === 'string') &&
      Array.isArray(item.layers) && item.layers.every((layer) => typeof layer.id === 'string' && typeof layer.material === 'string' && typeof layer.role === 'string'))) {
      sessions = saved.sessions;
      demoCatalogVersion = Number(saved.demoCatalogVersion) || 0;
      sessions.forEach((session) => {
        if (session.workbenchVersion !== 4) session.tab = ({ data: 'retrieval', retrieval: 'retrieval', composition: 'composition', interface: 'interface' })[session.tab] || (session.id === 'interface' ? 'interface' : 'composition');
      });
      sessions.forEach((session) => session.messages.forEach((message) => {
        if (message.role === 'assistant') message.text = message.text.replace(/\n当前为前端交互演示，尚未执行真实检索或模型计算。/g, '');
      }));
      $('#homeInput').value = typeof saved.homeDraft === 'string' ? saved.homeDraft : '';
      window.PVKComposer.get('homeInput').restore(saved.homeDraftParts);
      homeFiles = Array.isArray(saved.homeFiles) ? saved.homeFiles.filter((file) => typeof file.name === 'string') : [];
      homeFiles.push(...(saved.homeDraftParts || []).filter((part) => part.cat === 'file').map((part) => ({ name: part.id })));
    }
  } catch (_) { /* Storage is optional for direct file previews. */ }

  // Preserve edits and notes from the former canned demo as an ordinary chat.
  // Create a clean case separately so upgrading never erases an existing chat.
  const legacyDemos = sessions.filter((session) => session.demo && !session.caseStudy);
  legacyDemos.forEach((session) => { session.demo = false; });
  if (legacyDemos.length && !sessions.some((session) => session.caseStudy)) {
    sessions.unshift(window.PVKDemoCases.history('stability', 'case-' + Date.now().toString(36)));
  }

  // Upgrade only the exact, untouched placeholders. Existing research stays intact.
  function createDemoSession(caseId) {
    const id = sessions.some((session) => session.id === caseId) ? 'case-' + caseId + '-' + Date.now().toString(36) : caseId;
    return window.PVKDemoCases.history(caseId, id);
  }
  if (demoCatalogVersion < 2) {
    const placeholders = {
      interface: ['界面层筛选方案', '请描述需要筛选的界面材料、相邻层组成与评价目标。此对话尚未运行模型。'],
      composition: ['Cs 组分探索', '请补充当前 FA / Cs 比例、卤素组成及测试条件，明确本轮组分探索的目标。此对话尚未运行模型。']
    };
    sessions = sessions.filter((session) => {
      const old = placeholders[session.id];
      return !(old && session.title === old[0] && !session.caseStudy && !session.layers.length && !session.draft && !session.draftParts?.length && !session.files?.length && !session.researchProcess && !session.compositionChoices?.length && session.messages.length === 1 && session.messages[0].role === 'assistant' && session.messages[0].text === old[1]);
    });
    window.PVKDemoCases.cases.forEach((item) => {
      if (!sessions.some((session) => session.caseStudy && window.PVKDemoCases.forSession(session).id === item.id)) sessions.push(createDemoSession(item.id));
    });
    demoCatalogVersion = 2;
  }
  if (demoCatalogVersion < 3) {
    sessions = sessions.map((session) => {
      if (!session.demo || !session.caseStudy || session.caseStudy.mode) return session;
      const script = window.PVKDemoCases.forSession(session);
      const archive = window.PVKDemoCases.history(script.id, session.id);
      const reused = new Set();
      archive.messages = archive.messages.map((message) => {
        const previous = session.messages.find((item) => !reused.has(item) && item.role === message.role && (item.step === message.step || item.text === message.text));
        if (!previous) return message;
        reused.add(previous); return { ...message, ...previous };
      });
      archive.messages.push(...session.messages.filter((message) => !reused.has(message)));
      const autoDraft = session.draft?.trim() === script.steps[session.caseStudy.cursor]?.user.trim();
      return { ...session, caseStudy: { ...session.caseStudy, ...archive.caseStudy }, messages: archive.messages,
        layers: session.layers.length ? session.layers : archive.layers,
        files: [...(session.files || []), ...archive.files.filter((file) => !session.files?.some((previous) => previous.name === file.name))],
        subagents: archive.subagents, draft: autoDraft ? '' : session.draft || '', draftParts: autoDraft ? [] : session.draftParts };
    });
    demoCatalogVersion = 3;
  }
  if (demoCatalogVersion < 4) {
    // Refresh process metadata in completed presets without replacing user text or live progress.
    sessions.forEach((session) => {
      if (!session.demo || session.caseStudy?.mode !== 'history') return;
      const script = window.PVKDemoCases.forSession(session);
      session.messages.forEach((message) => {
        if (message.role !== 'assistant' || !Number.isInteger(message.step) || !script.steps[message.step - 1]) return;
        const template = window.PVKDemoCases.turn(script.id, message.step - 1)[1];
        Object.assign(message, { plan: template.plan, caseId: template.caseId, workflow: template.workflow, operations: template.operations });
      });
    });
    demoCatalogVersion = 4;
  }

  if (demoCatalogVersion < 5 && window.PVKCompositionRun) {
    demoCatalogVersion = 5;
  }

  if (demoCatalogVersion < 6 && window.PVKCompositionRun) {
    const latest = window.PVKCompositionRun.researchProcess.composition[0];
    const archive = sessions.find((session) => session.id === window.PVKCompositionRun.id);
    const record = archive?.researchProcess?.composition?.find((object) => object.id === latest.id);
    if (record) {
      Object.assign(record, JSON.parse(JSON.stringify({
        constituents: latest.constituents, recommendation: latest.recommendation,
        analysisResult: latest.analysisResult, modelOrigin: latest.modelOrigin, artifacts: latest.artifacts
      })));
    }
    demoCatalogVersion = 6;
  }

  if (demoCatalogVersion < 7 && window.PVKInterfaceRun) {
    demoCatalogVersion = 7;
  }

  if (demoCatalogVersion < 8) {
    // Upgrade recognized scripted turns only, preserving notes, drafts, files,
    // progress and independently edited text in both live and archived chats.
    sessions.forEach((session) => {
      if (window.PVKDeviceDemo.previousSteps || !session.caseStudy || session.caseStudy.version >= 4 || window.PVKDemoCases.forSession(session).id !== 'stability') return;
      session.messages.forEach((message) => {
        if (!Number.isInteger(message.step)) return;
        const step = window.PVKCompleteCase.steps[message.step - 1];
        const previous = window.PVKDeviceDemo.legacySteps[message.step - 1];
        if (!step) return;
        if (message.role === 'assistant' && message.stage === step.title) {
          const template = window.PVKDemoCases.turn('stability', message.step - 1)[1];
          const text = message.text;
          Object.assign(message, template, { text: text === previous.answer ? template.text : text });
        }
        if (message.role === 'user' && message.text === previous.user) {
          message.text = step.user;
          message.files = step.files || [];
        }
      });
      if (session.caseStudy.cursor >= 1) {
        session.files = session.files || [];
        window.PVKDeviceDemo.initialFiles.forEach((name) => { if (!session.files.some((file) => file.name === name)) session.files.push({ name, simulated: true }); });
      }
      const next = session.caseStudy.cursor;
      if (session.draft === window.PVKDeviceDemo.legacySteps[next]?.user) {
        session.draft = window.PVKCompleteCase.steps[next]?.user || '';
        session.draftParts = [{ text: session.draft }];
      }
      session.subagents = window.PVKCompleteCase.calls(session.caseStudy.cursor);
    });
    demoCatalogVersion = 8;
  }

  if (demoCatalogVersion < 9) {
    const script = window.PVKDemoCases.get('stability');
    const prior = window.PVKDeviceDemo.previousSteps;
    sessions.forEach((session) => {
      if (!session.caseStudy || session.caseStudy.version >= 4 || window.PVKDemoCases.forSession(session).id !== 'stability') return;
      const oldCursor = session.caseStudy.cursor;
      const cursor = session.caseStudy.mode === 'history' ? 3 : oldCursor >= 15 ? 3 : oldCursor >= 14 ? 2 : oldCursor ? 1 : 0;
      const isScripted = (message) => {
        if (!Number.isInteger(message.step)) return false;
        return [prior[message.step - 1], window.PVKDeviceDemo.legacySteps[message.step - 1]].some((step) => step && message.text === (message.role === 'user' ? step.user : step.answer));
      };
      const notes = session.messages.filter((message) => !isScripted(message)).map((message) => ({ role: message.role, text: message.text, references: message.references || [], files: message.files || [] }));
      session.caseStudy.previousTranscript = session.messages;
      session.caseStudy.previousWorkbench = { layers: session.layers, selectedLayer: session.selectedLayer, schemeId: session.caseStudy.schemeId };
      const autoDraft = [...prior, ...window.PVKDeviceDemo.legacySteps].some((step) => step.user === session.draft);
      session.messages = script.steps.slice(0, cursor).flatMap((_, index) => window.PVKDemoCases.turn('stability', index));
      session.messages.push(...notes);
      session.caseStudy.cursor = cursor; session.caseStudy.version = 4;
      session.subagents = script.calls(cursor);
      if (cursor) session.layers = JSON.parse(JSON.stringify(script.structure));
      if (autoDraft) { session.draft = script.steps[cursor]?.user || ''; session.draftParts = [{ text: session.draft }]; }
      session.files = session.files || [];
      script.steps.slice(0, cursor).flatMap((step) => step.files || []).forEach((name) => { if (!session.files.some((file) => file.name === name)) session.files.push({ name, simulated: true }); });
    });
    if ([...prior, ...window.PVKDeviceDemo.legacySteps].some((step) => step.user === $('#homeInput').value)) $('#homeInput').value = script.steps[0].user;
    demoCatalogVersion = 9;
  }

  if (demoCatalogVersion < 10) {
    // This Demo now reserves one complete history for each homepage case.
    // Keep a recoverable snapshot of the former collection outside the sidebar.
    const current = sessions.find((session) => location.hash === '#conversation/' + session.id);
    try {
      const previous = localStorage.getItem(sessionStorageKey);
      if (previous && !localStorage.getItem('pvk.conversations.backup.v10')) localStorage.setItem('pvk.conversations.backup.v10', previous);
    } catch (_) { /* The in-memory demo remains usable without storage. */ }
    sessions = window.PVKDemoCases.cases.map((script) => window.PVKDemoCases.history(script.id));
    if (current?.caseStudy && current.id !== current.caseStudy.id) setRoute('#conversation/' + current.caseStudy.id, true);
    demoCatalogVersion = 10;
  }

  if (demoCatalogVersion < 11) {
    sessions.forEach((session) => {
      if (!session.caseStudy) return;
      const updates = window.PVKDemoCases.forSession(session).workbenchAnswerUpdates || {};
      session.messages.forEach((message) => {
        if (message.role === 'assistant' && updates[message.text]) message.text = updates[message.text];
      });
    });
    demoCatalogVersion = 11;
  }

  if (demoCatalogVersion < 12) {
    const renames = window.PVKDemoFileRenames || {};
    const rename = (value) => typeof value === 'string' ? Object.entries(renames).reduce((text, [before, after]) => text.split(before).join(after), value) : value;
    sessions.forEach((session) => {
      const migrateReference = (reference) => {
        if (reference.cat === 'document') {
          const next = rename(reference.id).replace(/report:([12]):(?:html|md)/g, 'report:$1:pdf');
          if (next !== reference.id) { reference.id = next; reference.text = rename(reference.text); }
        } else if (reference.cat === 'file' && session.caseStudy) { reference.id = rename(reference.id); reference.text = rename(reference.text); }
      };
      (session.draftParts || []).forEach(migrateReference);
      (session.messages || []).forEach((message) => { (message.references || []).forEach(migrateReference); });
      if (!session.caseStudy) return;
      (session.files || []).forEach((file) => { if (file.simulated) file.name = rename(file.name); });
      (session.messages || []).forEach((message) => {
        if (!message.step) return;
        message.files = (message.files || []).map(rename);
        message.text = rename(message.text).replace(/HTML \/ Markdown|HTML 和 Markdown/g, 'PDF');
      });
      session.draft = rename(session.draft);
    });
    demoCatalogVersion = 12;
  }

  if (demoCatalogVersion < 13) {
    sessions.forEach((session) => {
      if (session.caseStudy?.id !== 'stability' || session.caseStudy.mode !== 'history') return;
      const reply = session.messages.find((message) => message.role === 'assistant' && message.step === 1);
      if (reply) Object.assign(reply, window.PVKDemoCases.turn('stability', 0)[1]);
      window.PVKLayerComposition.seedHistory(session);
      session.caseStudy.version = 5;
    });
    demoCatalogVersion = 13;
  }

  if (demoCatalogVersion < 14) {
    sessions.forEach((session) => window.PVKDeviceDemo.upgradeSession(session));
    homeFiles.forEach((file) => { if (file.simulated && file.name === 'stability_results.docx') file.name = '稳定性测试要求.docx'; });
    demoCatalogVersion = 14;
  }

  if (demoCatalogVersion < 15) {
    sessions.forEach((session) => window.PVKRecipeConfirmation.upgradeDemo(session));
    demoCatalogVersion = 15;
  }

  if (demoCatalogVersion < 16) {
    sessions.forEach((session) => {
      if (!session.caseStudy) return;
      const updates = window.PVKDemoCases.forSession(session).workbenchAnswerUpdates || {};
      session.messages.forEach((message) => {
        if (message.role === 'assistant' && updates[message.text]) message.text = updates[message.text];
      });
    });
    demoCatalogVersion = 16;
  }

  // Migrate former inline tokens without restoring interactive reference labels.
  sessions.forEach((session) => {
    const parts = session.draftParts;
    if (!Array.isArray(parts)) return;
    const pending = new Map((session.pendingFiles || []).map((file) => [file.name, file]));
    parts.filter((part) => part.cat === 'file').forEach((part) => {
      if (window.PVKFiles.allowed(part.id) && !pending.has(part.id)) pending.set(part.id, (session.files || []).find((file) => file.name === part.id) || { name: part.id });
    });
    session.pendingFiles = [...pending.values()];
    session.draft = parts.filter((part) => typeof part.text === 'string' && part.cat !== 'file').map((part) => part.text).join('');
    session.draftParts = session.draft ? [{ text: session.draft }] : [];
  });

  function fillCaseInput(session) {
    if (!session.caseStudy || $('#chatInput').value.trim()) return;
    if (session.recipeSelection && !session.recipeSelection.demo) return;
    if (window.PVKRecipeConfirmation.pending(session)) return;
    const script = window.PVKDemoCases.forSession(session);
    if (script.requiresLayerComposition && session.caseStudy.cursor === 1 && !window.PVKLayerComposition.canCompleteResearch(session)) return;
    const next = script.steps[session.caseStudy.cursor];
    if (next) $('#chatInput').value = next.user;
    syncSendButtons();
  }
  function advanceCase(userText, references = []) {
    const session = sessions.find((item) => item.id === selectedTask);
    if (!session?.caseStudy || window.PVKConversationFlow.busy(session)) return;
    const script = window.PVKDemoCases.forSession(session); const step = script.steps[session.caseStudy.cursor];
    if (!step) return;
    if (window.PVKRecipeConfirmation.pending(session)) { toast('请先在对话卡片中选用一套完整配方'); return; }
    if (script.requiresLayerComposition && session.caseStudy.cursor === 1 && !window.PVKLayerComposition.canCompleteResearch(session)) {
      toast('请先在器件结构中选中吸光层并完成组分研究'); return;
    }
    const number = ++session.caseStudy.cursor;
    const [user, message] = window.PVKDemoCases.turn(script.id, number - 1, userText, references);
    session.messages.push(user);
    if (step.files) session.files.push(...step.files.filter((name) => !session.files.some((file) => file.name === name)).map((name) => ({ name, simulated: true })));
    session.messages.push(message);
    window.PVKRecipeConfirmation.prepareDemo(session, message);
    window.PVKRecipeConfirmation.adaptFollowup(session, message);
    session.subagents = script.calls(number);
    session.layers = JSON.parse(JSON.stringify(layers));
    presentReply(session, message); fillCaseInput(session); updateSessionContext(session); renderAllStructure();
    saveSessions();
    const flow = $('#chatStream').closest('.chat-flow'); flow.scrollTop = flow.scrollHeight;
  }

  document.addEventListener('pvk:execution-progress', (event) => {
    const session = sessions.find((item) => item.id === event.detail.sessionId);
    if (!session || selectedTask !== session.id) return;
    if (!session.caseStudy) { updateSessionContext(session); return; }
    const script = window.PVKDemoCases.forSession(session);
    const progress = window.PVKConversationFlow.progress(session.id);
    if (!session.recipeSelection && script.designReady?.(session.caseStudy.cursor, progress) && !session.layers.length) {
      layers = JSON.parse(JSON.stringify(script.structure)); selectedId = layers.find((layer) => /吸光/.test(layer.role))?.id || layers[0]?.id; history = []; future = [];
      session.layers = JSON.parse(JSON.stringify(layers));
    }
    session.subagents = script.calls(session.caseStudy.cursor, progress);
    updateSessionContext(session); renderAllStructure();
  });
  // Reconcile restored execution after the workbench modules load,
  // including a reload during an autonomous run.
  document.addEventListener('DOMContentLoaded', () => {
    const session = sessions.find((item) => item.id === selectedTask);
    if (session?.caseStudy) document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: session.id } }));
  }, { once: true });

  function saveSessions() {
    const session = sessions.find((item) => item.id === selectedTask);
    if (session) {
      session.layers = JSON.parse(JSON.stringify(layers));
      session.selectedLayer = selectedId;
      session.draft = $('#chatInput').value;
      session.draftParts = window.PVKComposer.get('chatInput').parts();
      if ($('#workbenchShell').dataset.session === session.id)
        session.tab = $('.workbench-tab.active:not([data-workbench-placeholder])')?.dataset.workbenchTab || session.tab || null;
      session.workbenchVersion = 4;
    }
    try { localStorage.setItem(sessionStorageKey, JSON.stringify({ version: 1, demoCatalogVersion, sessions, homeDraft: $('#homeInput').value, homeDraftParts: window.PVKComposer.get('homeInput').parts(), homeFiles })); }
    catch (_) { if (!storageWarned) { toast('浏览器无法保存记录，本次内容会保留到页面关闭'); storageWarned = true; } }
    document.dispatchEvent(new CustomEvent('pvk:sessions-changed'));
  }
  function setRoute(route, replace = false) {
    if (location.hash === route) return;
    try { window.history[replace ? 'replaceState' : 'pushState'](null, '', route); }
    catch (_) { location.hash = route; }
  }
  // Size each attachment strip from its own bubble, including after pane resizing.
  const messageFileWidths = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => {
      const files = target.previousElementSibling;
      if (files?.classList.contains('case-files')) files.style.width = target.getBoundingClientRect().width + 'px';
    });
  });
  function messageFilesHTML(message, session) {
      const fileNames = [...new Set([...(message.files || []), ...(message.references || []).filter((reference) => ['file', 'document'].includes(reference.cat)).map((reference) => reference.cat === 'file' ? reference.id : reference.text)])].filter(window.PVKFiles.allowed);
      return fileNames.length ? `<div class="case-files" role="list" tabindex="0" aria-label="本条消息的资料，可横向滚动">${fileNames.map((name) => {
        const nameHTML = window.PVKDeviceDemoUI?.fileNameHTML(name, message, session) || window.PVKResources?.fileNameHTML(name, session.id) || `<div class="kb-mf-open" title="${escapeAttr(name)}"><span class="kb-mf-name">${escapeHtml(name)}</span></div>`;
        return window.PVKFiles.card(name, nameHTML, { preview: true });
      }).join('')}</div>` : '';
  }
  function renderMessages(session) {
    messageFileWidths.disconnect();
    $('#chatStream').innerHTML = session.messages.map((message, messageIndex) => {
      const text = escapeHtml(message.text).replace(/\n/g, '<br>');
      const files = messageFilesHTML(message, session);
      return message.role === 'user' ? `<article class="message-row user-row chat-msg is-user" data-message-index="${messageIndex}" aria-label="你的消息">${files}${text || !files ? `<div class="chat-bubble-user">${text}</div>` : ''}</article>` : window.PVKConversationFlow.render(message, session, messageIndex, files);
    }).join('');
    $$('#chatStream .case-files + .chat-bubble-user').forEach((bubble) => messageFileWidths.observe(bubble));
  }
  function presentReply(session, message) {
    window.PVKConversationFlow.prepare(session, message);
    renderMessages(session);
    syncSendButtons();
    window.PVKConversationFlow.play(() => { fillCaseInput(session); syncSendButtons(); saveSessions(); });
  }
  function renderSessionList() {
    $('.task-list').innerHTML = sessions.length ? sessions.map((session) => `<div class="task-item sess-row"><button type="button" class="task-link sess-item" data-view="conversation" data-task="${escapeAttr(session.id)}" title="${escapeAttr(session.title)}"><span class="task-copy sess-t">${escapeHtml(session.title)}</span></button><button type="button" class="task-options sess-more" title="对话操作" aria-label="${escapeAttr(session.title)}的操作" aria-haspopup="menu" aria-expanded="false">${window.REEVisuals.icon('more-horizontal')}</button></div>`).join('') : '<div class="sess-empty">暂无对话</div>';
  }
  function updateSessionContext(session) {
    if (window.PVKLayerComposition.sync(session) && !session.workbench?.autoOpenBlocked) session.tab = 'composition';
    document.body.classList.toggle('is-fresh-conversation', !session.demo);
    $('.conversation-center').classList.toggle('is-case-conversation', Boolean(session.caseStudy));
    window.PVKSubagents.setConversation(session);
    window.PVKResearch?.setContext();
    syncWorkbench(session);
  }
  function openSession(id, updateRoute = true) {
    window.PVKConversationFlow.settle(sessions.find((item) => item.id === selectedTask));
    saveSessions();
    const session = sessions.find((item) => item.id === id);
    if (!session) { toast('该对话不存在或已删除'); showView('home', updateRoute); return; }
    const script = session.caseStudy ? window.PVKDemoCases.forSession(session) : null;
    if (!session.recipeSelection && script?.designReady?.(session.caseStudy.cursor) && !session.layers.length) session.layers = JSON.parse(JSON.stringify(script.structure));
    selectedTask = id;
    layers = JSON.parse(JSON.stringify(session.layers));
    selectedId = session.selectedLayer || layers[0]?.id || null;
    history = []; future = [];
    $('#chatInput').value = session.draft || '';
    window.PVKComposer.get('chatInput').restore(session.draftParts);
    renderChatFiles();
    fillCaseInput(session);
    renderMessages(session);
    updateSessionContext(session);
    showView('conversation', updateRoute);
    renderAllStructure();
    syncSendButtons();
    if (session.caseStudy) requestAnimationFrame(() => {
      if (selectedTask !== session.id) return;
      const flow = $('#chatStream').closest('.chat-flow'); flow.scrollTop = flow.scrollHeight;
    });
  }
  function syncSendButtons() {
    $('#homeSendBtn').disabled = !$('#homeInput').value.trim() && !homeFiles.length;
    const busy = window.PVKConversationFlow.busy(sessions.find((item) => item.id === selectedTask));
    $('#sendBtn').disabled = busy || (!$('#chatInput').value.trim() && !sessions.find((item) => item.id === selectedTask)?.pendingFiles?.length);
    $('#sendBtn').setAttribute('aria-label', busy ? '正在生成回复' : '发送');
  }
  function renderHomeFiles() {
    const filesByName = new Map();
    homeFiles.forEach((file) => { if (window.PVKFiles.allowed(file.name) && !filesByName.has(file.name)) filesByName.set(file.name, file); });
    homeFiles = [...filesByName.values()];
    renderPendingFiles('homeInput', 'homeFiles', homeFiles);
  }
  function renderChatFiles() {
    renderPendingFiles('chatInput', 'chatFiles', sessions.find((item) => item.id === selectedTask)?.pendingFiles || []);
  }
  function renderPendingFiles(inputId, listId, files) {
    let list = document.getElementById(listId);
    if (!list) {
      list = document.createElement('div');
      list.id = listId; list.className = 'case-files composer-files';
      list.setAttribute('role', 'list'); list.tabIndex = 0;
      list.setAttribute('aria-label', '待发送的附件，可横向滚动');
      document.getElementById(inputId).before(list);
    }
    list.hidden = !files.length;
    list.innerHTML = files.map((file) => window.PVKFiles.card(file.name,
      `<div class="kb-mf-open" title="${escapeAttr(file.name)}"><span class="kb-mf-name">${escapeHtml(file.name)}</span></div>`,
      { remove: inputId === 'homeInput' ? 'home' : 'chat' })).join('');
  }
  function startConversation(event) {
    event?.preventDefault();
    const text = $('#homeInput').value.trim() || homeFiles.map((file) => file.name).join('\n');
    if (!text || composing) return;
    const references = homeFiles.map((file) => ({ cat: 'file', id: file.name, text: file.name }));
    saveSessions();
    const id = 'chat-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const promptText = $('#homeInput').value;
    const script = window.PVKDemoCases.cases.find((item) => promptText.replace(/\s/g, '') === item.steps[0].user.replace(/\s/g, '')
      && (item.steps[0].files || []).every((name) => homeFiles.some((file) => file.name === name)));
    const session = script ? window.PVKDemoCases.seed(script.id, id) : { id, title: Array.from(text.split('\n')[0]).slice(0, 24).join(''), messages: [], layers: [], draft: '', files: [] };
    session.createdAt = new Date().toISOString();
    session.files = homeFiles.slice();
    sessions.unshift(session);
    renderSessionList();
    $('#homeInput').value = ''; homeFiles = []; renderHomeFiles();
    openSession(session.id);
    $('#chatInput').value = '';
    if (script) advanceCase(text, references);
    else addChatMessage(text, references);
    $('#chatInput').focus();
  }
  function restoreRoute() {
    let hash;
    try { hash = decodeURIComponent(location.hash); } catch (_) { hash = '#home'; }
    if (hash === '#knowledge' || hash === '#resources' || hash.startsWith('#resources/')) { showView('knowledge', false); return; }
    if (hash === '#experiments' || hash.startsWith('#experiments/')) { showView('experiments', false); return; }
    if (hash === '#conversation' || hash.startsWith('#conversation/')) {
      const id = hash === '#conversation' ? sessions[0]?.id : hash.slice(14);
      if (id && sessions.some((item) => item.id === id)) { openSession(id, false); return; }
      toast('该对话不存在或已删除');
    }
    showView('home', false);
    if (hash && hash !== '#home') setRoute('#home', true);
  }

  applyReeConversationShell();
  mountConversationArchitecture();
  renderSessionList();
  $('#sideNav').addEventListener('click', (event) => {
    const item = event.target.closest('[data-view]');
    if (!item) return;
    event.preventDefault();
    if (item.dataset.task) openSession(item.dataset.task);
    else { saveSessions(); showView(item.dataset.view); }
  });
  let taskMenu = null;
  let taskMenuTrigger = null;
  function closeTaskMenu(restoreFocus = false) {
    taskMenu?.remove();
    taskMenu = null;
    taskMenuTrigger?.setAttribute('aria-expanded', 'false');
    taskMenuTrigger?.removeAttribute('aria-controls');
    taskMenuTrigger?.closest('.sess-row').classList.remove('is-menu-open');
    if (restoreFocus) taskMenuTrigger?.focus({ preventScroll: true });
    taskMenuTrigger = null;
  }
  function handleMenuKeys(event, menu, close) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      close(true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = $$('[role="menuitem"]', menu);
    const index = items.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next].focus({ preventScroll: true });
  }
  function editSession(row, deleting) {
    const link = $('.task-link', row);
    const session = sessions.find((item) => item.id === link.dataset.task);
    const trigger = $('.task-options', row);
    if (!session) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'ui-dialog ui-dialog-has-actions ui-dialog-size-compact';
    dialog.setAttribute('aria-labelledby', 'sessionEditTitle');
    dialog.innerHTML = '<header class="ui-dialog-header"><h2 class="ui-dialog-title" id="sessionEditTitle">' + (deleting ? '删除对话' : '重命名对话') + '</h2><button type="button" class="ui-dialog-close" aria-label="关闭">' + window.REEVisuals.icon('close') + '</button></header>'
      + '<div class="ui-dialog-body"><form id="sessionEditForm" class="ui-dialog-form">' + (deleting ? '<p>确定删除「' + escapeHtml(session.title) + '」？此操作将移除该对话记录。</p>' : '<label class="ui-field"><span>对话名称</span><input class="ui-input" id="sessionEditName" value="' + escapeAttr(session.title) + '" required maxlength="100"></label>') + '</form></div>'
      + '<footer class="ui-dialog-footer"><button type="button" class="btn btn-ghost" data-session-cancel>取消</button><button type="submit" form="sessionEditForm" class="btn' + (deleting ? ' btn-danger' : '') + '">' + (deleting ? '删除对话' : '保存') + '</button></footer>';
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => {
      dialog.remove();
      (trigger.isConnected ? trigger : $('#newTaskBtn')).focus({ preventScroll: true });
    });
    $('.ui-dialog-close', dialog).addEventListener('click', () => dialog.close());
    $('[data-session-cancel]', dialog).addEventListener('click', () => dialog.close());
    $('form', dialog).addEventListener('submit', (event) => {
      event.preventDefault();
      if (deleting) {
        window.PVKConversationFlow.settle(session);
        sessions = sessions.filter((item) => item.id !== session.id);
        row.remove();
        if (!sessions.length) $('.task-list').innerHTML = '<div class="sess-empty">暂无对话</div>';
        if (selectedTask === session.id) { selectedTask = null; showView('home'); }
      } else {
        const input = $('#sessionEditName');
        const value = input.value.trim();
        input.setCustomValidity(value ? '' : '请输入对话名称');
        if (!input.reportValidity()) return;
        session.title = value;
        $('.task-copy', row).textContent = value;
        link.title = value;
        trigger.setAttribute('aria-label', value + '的操作');
        if (selectedTask === session.id) document.title = value + ' · 钙钛矿科学发现平台';
      }
      saveSessions(); dialog.close(); toast(deleting ? '对话已删除' : '对话已重命名');
    });
    $('#sessionEditName', dialog)?.addEventListener('input', (event) => event.target.setCustomValidity(''));
    dialog.showModal();
    if (deleting) $('[data-session-cancel]', dialog).focus();
    else { $('#sessionEditName').focus(); $('#sessionEditName').select(); }
  }
  function openTaskMenu(button, last = false) {
    const alreadyOpen = button === taskMenuTrigger;
    closeTaskMenu();
    if (alreadyOpen) return;
    closeAccountMenu();
    const row = button.closest('.task-item');
    taskMenuTrigger = button;
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-controls', 'taskActionsMenu');
    row.classList.add('is-menu-open');
    taskMenu = document.createElement('div');
    taskMenu.id = 'taskActionsMenu';
    taskMenu.className = 'task-menu pl-menu session-menu';
    taskMenu.setAttribute('role', 'menu');
    taskMenu.setAttribute('aria-label', '对话操作：' + $('.task-copy', row).textContent);
    taskMenu.innerHTML = '<button type="button" class="pl-mi" role="menuitem" data-task-action="rename">' + window.REEVisuals.icon('edit') + '重命名</button><button type="button" class="pl-mi session-delete" role="menuitem" data-task-action="delete">' + window.REEVisuals.icon('trash') + '删除对话</button>';
    document.body.appendChild(taskMenu);
    window.REEDropdown.place(taskMenu, button);
    const items = $$('[role="menuitem"]', taskMenu);
    items[last ? items.length - 1 : 0].focus({ preventScroll: true });
    taskMenu.addEventListener('keydown', (event) => handleMenuKeys(event, taskMenu, closeTaskMenu));
    taskMenu.addEventListener('click', (event) => {
      const action = event.target.closest('[data-task-action]')?.dataset.taskAction;
      if (!action) return;
      closeTaskMenu(); editSession(row, action === 'delete');
    });
  }
  $('#sideNav').addEventListener('click', (event) => {
    const button = event.target.closest('.task-options');
    if (button) openTaskMenu(button);
  });
  $('#sideNav').addEventListener('keydown', (event) => {
    const button = event.target.closest('.task-options');
    if (!button || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault(); openTaskMenu(button, event.key === 'ArrowUp');
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.task-options, .task-menu')) closeTaskMenu();
  });
  document.addEventListener('focusin', (event) => {
    if (!event.target.closest('.task-options, .task-menu')) closeTaskMenu();
  });
  window.addEventListener('resize', () => closeTaskMenu());
  // Search adapts PVK sessions to REE's shared search dialog and result anatomy.
  const sessionSearchButton = $('#sessionSearchBtn');
  const sessionSearchDialog = $('#sessionSearchDialog');
  const sessionSearchInput = $('#sessionSearchInput');
  function renderSessionSearch() {
    const words = sessionSearchInput.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches = sessions.filter((session) => {
      const texts = (session.messages || []).map((message) => String(message.text || ''));
      const haystack = [session.title, ...texts].join('\n').toLocaleLowerCase();
      return words.every((word) => haystack.includes(word));
    });
    const results = matches.slice(0, 5).map((session) => `<a class="hit-item is-link session-search-result" href="#conversation/${escapeAttr(session.id)}" data-session-result="${escapeAttr(session.id)}" title="${escapeAttr(session.title)}"><span class="hit-content"><span class="hit-title">${escapeHtml(session.title)}</span></span><span class="case-go icon icon-arrow-up-right" aria-hidden="true"></span></a>`);
    $('#sessionSearchResults').innerHTML = results.join('');
    $$('.icon', $('#sessionSearchResults')).forEach(hydrateIcon);
    $('#sessionSearchResults').hidden = matches.length === 0;
    const emptyState = $('#sessionSearchEmpty');
    emptyState.hidden = matches.length > 0;
    emptyState.textContent = matches.length ? '' : words.length ? '未找到相关对话，请尝试其他关键词' : '暂无对话';
  }
  sessionSearchButton.addEventListener('click', () => {
    closeTaskMenu(); closeAccountMenu(); saveSessions();
    sessionSearchInput.value = '';
    renderSessionSearch();
    sessionSearchButton.setAttribute('aria-expanded', 'true');
    sessionSearchDialog.showModal();
    sessionSearchInput.focus();
  });
  sessionSearchInput.addEventListener('input', renderSessionSearch);
  sessionSearchDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      sessionSearchDialog.close();
    }
  });
  sessionSearchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    $('[data-session-result]', sessionSearchDialog)?.click();
  });
  $('.ui-dialog-close', sessionSearchDialog).addEventListener('click', () => sessionSearchDialog.close());
  // Both ends of the gesture must be on the backdrop, so dragging out of
  // the input or a result never dismisses the search accidentally.
  let searchBackdropPointer = null;
  function isSearchBackdrop(event) {
    if (event.target !== sessionSearchDialog) return false;
    const bounds = sessionSearchDialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  sessionSearchDialog.addEventListener('pointerdown', (event) => {
    searchBackdropPointer = event.isPrimary && event.button === 0 && isSearchBackdrop(event) ? event.pointerId : null;
  });
  sessionSearchDialog.addEventListener('pointerup', (event) => {
    if (searchBackdropPointer === event.pointerId && isSearchBackdrop(event)) sessionSearchDialog.close();
    searchBackdropPointer = null;
  });
  sessionSearchDialog.addEventListener('pointercancel', () => { searchBackdropPointer = null; });
  sessionSearchDialog.addEventListener('click', (event) => {
    const result = event.target.closest('[data-session-result]');
    if (!result) return;
    event.preventDefault();
    sessionSearchDialog.close();
    openSession(result.dataset.sessionResult);
  });
  sessionSearchDialog.addEventListener('close', () => {
    searchBackdropPointer = null;
    sessionSearchButton.setAttribute('aria-expanded', 'false');
    sessionSearchButton.focus({ preventScroll: true });
  });
  $('.sess-list').addEventListener('scroll', closeTaskMenu, { passive: true });
  const accountButton = $('#accountBtn');
  const accountAvatar = $('#accountAvatar');
  let accountTrigger = accountButton;
  const accountMenu = $('#accountMenu');
  function closeAccountMenu(restoreFocus = false) {
    if (accountMenu.matches(':popover-open')) accountMenu.hidePopover();
    accountMenu.hidden = true;
    accountButton.setAttribute('aria-expanded', 'false');
    accountAvatar.setAttribute('aria-expanded', 'false');
    if (restoreFocus) accountTrigger.focus();
  }
  function openAccountMenu(last = false) {
    closeTaskMenu();
    accountMenu.hidden = false;
    accountTrigger.setAttribute('aria-expanded', 'true');
    window.REEDropdown.place(accountMenu, accountTrigger);
    const items = $$('[role="menuitem"]', accountMenu);
    items[last ? items.length - 1 : 0].focus();
  }
  [accountButton, accountAvatar].forEach((trigger) => {
    trigger.addEventListener('click', () => {
      accountTrigger = trigger;
      accountMenu.hidden ? openAccountMenu() : closeAccountMenu(true);
    });
    trigger.addEventListener('keydown', (event) => {
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      accountTrigger = trigger;
      openAccountMenu(event.key === 'ArrowUp');
    });
  });
  accountMenu.addEventListener('keydown', (event) => handleMenuKeys(event, accountMenu, closeAccountMenu));
  accountMenu.addEventListener('click', (event) => {
    const action = event.target.closest('[data-account-action]')?.dataset.accountAction;
    if (!action) return;
    closeAccountMenu(true);
    if (action === 'product-matrix') { window.location.assign('./landing.html'); return; }
    if (action === 'product-matrix-v2') { window.location.assign('./landing-v2.html'); return; }
    if (action === 'product-matrix-v3') { window.location.assign('./landing-v3/index.html'); return; }
    if (action === 'product-matrix-v4') { window.location.assign('./landing-v4/index.html'); return; }
    if (action === 'experiment-platform') { window.location.assign('./experiments.html#workbench'); return; }
    const messages = { settings: '演示版暂不支持修改账户设置', logout: '当前为演示账户，无需退出登录' };
    toast(messages[action]);
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#accountBtn, #accountAvatar, #accountMenu')) closeAccountMenu();
  });
  document.addEventListener('focusin', (event) => {
    if (!event.target.closest('#accountBtn, #accountAvatar, #accountMenu')) closeAccountMenu();
  });
  window.addEventListener('resize', () => closeAccountMenu());
  window.addEventListener('hashchange', () => closeAccountMenu());
  document.addEventListener('scroll', (event) => {
    if (!event.target.closest?.('.pl-menu')) { closeTaskMenu(); closeAccountMenu(); }
  }, true);
  $$('[data-view-target]').forEach((item) => item.addEventListener('click', () => showView(item.dataset.viewTarget)));
  $('#workbenchCollapse').addEventListener('click', () => setWorkbenchOpen(false));
  $('#workbenchReopen').addEventListener('click', () => setWorkbenchOpen(true));
  $('.workbench-header').addEventListener('click', (event) => {
    const close = event.target.closest('[data-workbench-close]');
    if (close) { closeWorkbenchTab(close.dataset.workbenchClose); return; }
    const tab = event.target.closest('[data-workbench-tab]');
    if (tab && !tab.hidden) {
      const changed = sessions.find((item) => item.id === selectedTask)?.tab !== tab.dataset.workbenchTab;
      setWorkbenchTab(tab.dataset.workbenchTab);
      if (changed && tab.dataset.workbenchTab === 'agents') window.PVKSubagents.reveal(event.detail > 0);
    }
  });
  function openWorkbenchNode(event) {
    if (event.target.closest('[data-open-agent]')) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    const title = event.target.closest('.pstep-title[role="button"]');
    if (!title) return;
    const node = title.closest('[data-workbench-node]');
    if (!node) return;
    if (event.type === 'keydown') event.preventDefault();
    openWorkbench(node.dataset.workbenchNode);
  }
  $('#chatStream').addEventListener('click', openWorkbenchNode);
  $('#chatStream').addEventListener('keydown', openWorkbenchNode);
  $('#chatStream').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-message-copy]');
    if (!button || button.disabled || button.closest('.message-feedback').hidden) return;
    const session = sessions.find((item) => item.id === selectedTask);
    const row = button.closest('[data-message-index]');
    const message = session?.messages[Number(row?.dataset.messageIndex)];
    if (!message || message.role !== 'assistant') return;
    button.disabled = true;
    try {
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(message.text); copied = true; }
        catch (_) { /* Local previews can use the browser's copy fallback. */ }
      }
      if (!copied) {
        const focused = document.activeElement;
        const selection = window.getSelection();
        const ranges = Array.from({ length: selection.rangeCount }, (_, index) => selection.getRangeAt(index).cloneRange());
        const buffer = document.createElement('textarea');
        buffer.className = 'ui-code-copy-buffer';
        buffer.value = message.text;
        buffer.setAttribute('readonly', '');
        document.body.append(buffer);
        try { buffer.select(); copied = document.execCommand('copy'); }
        finally {
          buffer.remove(); focused?.focus({ preventScroll: true });
          selection.removeAllRanges(); ranges.forEach(range => selection.addRange(range));
        }
      }
      toast(copied ? '已复制回复' : '复制失败，请选择回复文字后复制');
    } catch (_) { toast('复制失败，请选择回复文字后复制'); }
    finally { button.disabled = false; }
  });
  $('#chatStream').addEventListener('click', (event) => {
    const button = event.target.closest('[data-message-feedback]');
    if (!button || button.closest('.message-feedback').hidden) return;
    const session = sessions.find((item) => item.id === selectedTask);
    const row = button.closest('[data-message-index]');
    const message = session?.messages[Number(row?.dataset.messageIndex)];
    const value = button.dataset.messageFeedback;
    if (!message || message.role !== 'assistant' || !['up', 'down'].includes(value)) return;
    if (message.feedback === value) delete message.feedback;
    else message.feedback = value;
    row.querySelectorAll('[data-message-feedback]').forEach((control) => {
      const selected = control.dataset.messageFeedback === message.feedback;
      control.setAttribute('aria-pressed', String(selected));
      control.title = (selected ? '取消' : '') + control.getAttribute('aria-label');
    });
    saveSessions();
  });
  function openMessageFileCard(card) {
    const preview = card.querySelector('[data-device-report], [data-output-preview], [data-device-file], [data-kb-action="workbench-preview"]');
    if (preview) { preview.click(); return; }
    const name = card.getAttribute('aria-label');
    if (name) window.PVKResources?.openWorkbenchPreviewByName(name, selectedTask);
  }
  $('#chatStream').addEventListener('click', (event) => {
    const card = event.target.closest('.case-file[data-file-card-preview]');
    if (!card || event.target.closest('[data-device-report], [data-output-preview], [data-device-file], [data-kb-action="workbench-preview"]')) return;
    openMessageFileCard(card);
  });
  $('#chatStream').addEventListener('keydown', (event) => {
    const card = event.target.closest('.case-file[data-file-card-preview]');
    if (!card || event.target !== card || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault(); openMessageFileCard(card);
  });
  // Translate a mouse wheel only while the file strip can move; keep native
  // trackpad/touch scrolling and let the conversation scroll at either edge.
  $('#chatStream').addEventListener('wheel', (event) => {
    const files = event.target.closest('.case-files');
    if (!files || event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
    const max = files.scrollWidth - files.clientWidth;
    if (max <= 1 || (event.deltaY < 0 ? files.scrollLeft <= 0 : files.scrollLeft >= max - 1)) return;
    const unit = event.deltaMode === 1 ? parseFloat(getComputedStyle(files).lineHeight) : event.deltaMode === 2 ? files.clientWidth : 1;
    event.preventDefault();
    files.scrollLeft = Math.max(0, Math.min(max, files.scrollLeft + event.deltaY * unit));
  }, { passive: false });
  $('#chatStream').addEventListener('keydown', (event) => {
    const files = event.target.closest('.case-files');
    if (!files || event.target !== files || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const max = files.scrollWidth - files.clientWidth;
    if (max <= 1) return;
    const next = {
      ArrowLeft: files.scrollLeft - files.clientWidth / 2,
      ArrowRight: files.scrollLeft + files.clientWidth / 2,
      Home: 0,
      End: max
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    files.scrollLeft = Math.max(0, Math.min(max, next));
  });
  $('#sendBtn').addEventListener('click', submitChat);
  $('#chatInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !composing && event.keyCode !== 229) { event.preventDefault(); submitChat(); } });
  $('#chatInput').addEventListener('input', () => { saveSessions(); syncSendButtons(); });
  let attachmentTarget = 'home';
  // Apply the same toolbar to both plain-text composer instances.
  function configureComposer(inputId) {
    const editor = window.PVKComposer.get(inputId).editor;
    const box = editor.closest('.cmdbox');
    const attach = $('.attach-btn', box), send = $('.cmd-send', box);
    attach.setAttribute('aria-label', '上传文件'); attach.removeAttribute('title');
    attach.innerHTML = '<svg class="ui-icon icon-default" data-icon="paperclip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + iconPaths.paperclip + '</svg>';
    send.replaceChildren(send.querySelector('svg')); send.title = '发送';
    send.querySelector('svg').innerHTML = iconPaths['arrow-up'];
    send.querySelector('svg').dataset.icon = 'arrow-up';
    attach.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('pvk:attach-file', { detail: { inputId } }));
    });
  }
  ['homeInput', 'chatInput'].forEach(configureComposer);
  document.addEventListener('pvk:attach-file', (event) => {
    attachmentTarget = event.detail.inputId === 'homeInput' ? 'home' : 'conversation';
    $('#researchFiles').click();
  });
  $('#researchFiles').addEventListener('change', async (event) => {
    const target = attachmentTarget;
    const sessionId = selectedTask;
    const chosenFiles = Array.from(event.target.files || []);
    const inputFiles = chosenFiles.filter((file) => window.PVKFiles.allowed(file.name));
    if (inputFiles.length !== chosenFiles.length) toast('仅支持 PDF、Word、Excel 文件');
    event.target.value = '';
    const files = window.PVKResources ? await window.PVKResources.captureFiles(inputFiles) : inputFiles.map((file) => ({ name: file.name, size: file.size }));
    if (target === 'home') { homeFiles.push(...files); renderHomeFiles(); }
    else {
      const session = sessions.find((item) => item.id === sessionId);
      if (session) {
        session.files = [...new Map([...(session.files || []), ...files].map((file) => [file.name, file])).values()];
        session.pendingFiles = [...new Map([...(session.pendingFiles || []), ...files].map((file) => [file.name, file])).values()];
        if (selectedTask === sessionId) { renderChatFiles(); updateSessionContext(session); }
      }
    }
    syncSendButtons(); saveSessions();
    if (files.length) toast('已添加资料');
  });
  $('#newTaskBtn').addEventListener('click', () => { saveSessions(); $('#homeInput').value = ''; homeFiles = []; renderHomeFiles(); showView('home'); syncSendButtons(); saveSessions(); $('#homeInput').focus(); });
  $('#homeForm').addEventListener('submit', startConversation);
  $('#homeForm').addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-home-file]');
    if (!remove) return;
    const index = homeFiles.findIndex((file) => file.name === remove.dataset.removeHomeFile);
    homeFiles = homeFiles.filter((file) => file.name !== remove.dataset.removeHomeFile);
    renderHomeFiles(); syncSendButtons(); saveSessions();
    const buttons = $$('#homeFiles [data-remove-home-file]');
    (buttons[Math.min(index, buttons.length - 1)] || $('#homeInput')).focus();
  });
  $('#homeSendBtn').addEventListener('click', startConversation);
  $('#composer').addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-chat-file]');
    const session = sessions.find((item) => item.id === selectedTask);
    if (!remove || !session) return;
    const buttonsBefore = $$('#chatFiles [data-remove-chat-file]');
    const index = buttonsBefore.indexOf(remove);
    session.pendingFiles = (session.pendingFiles || []).filter((file) => file.name !== remove.dataset.removeChatFile);
    renderChatFiles(); syncSendButtons(); saveSessions();
    const buttons = $$('#chatFiles [data-remove-chat-file]');
    (buttons[Math.min(index, buttons.length - 1)] || $('#chatInput')).focus();
  });
  $('#homeInput').addEventListener('input', () => {
    syncSendButtons(); saveSessions();
  });
  $('#homeInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !composing && event.keyCode !== 229) { event.preventDefault(); startConversation(); } });
  [$('#homeInput'), $('#chatInput')].forEach((input) => { input.addEventListener('compositionstart', () => { composing = true; }); input.addEventListener('compositionend', () => { composing = false; }); });
  $$('[data-home-example]').forEach((button) => button.addEventListener('click', () => {
    const step = window.PVKDemoCases.get(button.dataset.homeExample).steps[0];
    $('#homeInput').value = step.user;
    homeFiles = [...homeFiles.filter((file) => !file.simulated), ...(step.files || []).map((name) => ({ name, simulated: true }))];
    renderHomeFiles(); syncSendButtons(); saveSessions(); $('#homeInput').focus();
  }));
  window.addEventListener('hashchange', restoreRoute);
  window.addEventListener('popstate', restoreRoute);
  window.addEventListener('pagehide', saveSessions);
  function handleAction(item) {
    const action = item.dataset.action;
    if (action === 'open-device') openDevice();
    if (action === 'open-run') openSubagents();
    if (action === 'open-data') openWorkbench('retrieval');
    if (action === 'open-source') window.PVKResearch?.openEvidence(item.dataset.evidenceId || 'paper-thermal');
    if (action === 'open-agent') openSubagents();
    if (action === 'confirm-goal') toast('需求摘要已确认，分析继续运行');
    if (action === 'stop-run') toast('已发送停止请求，当前步骤将安全结束');
    if (action === 'compare-results') { openWorkbench('composition'); window.PVKResearch?.showComparison(); }
  }
  document.addEventListener('click', (event) => {
    const item = event.target.closest('[data-action]');
    if (item) handleAction(item);
  });

  window.PVKSessionFiles = {
    list: () => JSON.parse(JSON.stringify(sessions)),
    open: (id, messageIndex) => {
      openSession(id);
      if (Number.isInteger(messageIndex)) requestAnimationFrame(() => {
        const message = $(`#chatStream [data-message-index="${messageIndex}"]`);
        if (message) { message.tabIndex = -1; message.focus({ preventScroll: true }); message.scrollIntoView({ block: 'center' }); }
      });
    }
  };
  window.PVKWorkbenchContext = {
    save: saveSessions,
    selectTab: openWorkbench,
    receiveRecipeCandidates: (payload, options = {}) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session || window.PVKConversationFlow.busy(session)) return false;
      // Validate before changing any existing conversation or research state.
      const selection = window.PVKRecipeConfirmation.create(payload, session.messages.length, { legacyPaired: options.legacyPaired === true });
      if (session.caseStudy && $('#chatInput').value === window.PVKDemoCases.forSession(session).steps[session.caseStudy.cursor]?.user) {
        $('#chatInput').value = ''; session.draft = ''; session.draftParts = [];
      }
      if (session.recipeSelection) {
        const previous = JSON.parse(JSON.stringify(session.recipeSelection));
        if (previous.status === 'pending') previous.status = 'superseded';
        (session.recipeSelectionHistory || (session.recipeSelectionHistory = [])).push(previous);
      }
      if (session.layers.length) (session.previousStructures || (session.previousStructures = [])).push(JSON.parse(JSON.stringify(session.layers)));
      session.recipeSelection = selection;
      layers = []; session.layers = []; selectedId = null; history = []; future = [];
      const message = { role: 'assistant', text: '已收到候选配方，按基底到顶电极展示。使用其中一套完整配方后，将生成对应的器件结构。' };
      session.messages.push(message);
      presentReply(session, message); updateSessionContext(session); saveSessions();
      return true;
    },
    analyzeLayerComposition: (target) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session || window.PVKRecipeConfirmation.pending(session) || window.PVKConversationFlow.busy(session) || !target?.layer?.material) return;
      const run = window.PVKLayerComposition.create(session, target);
      (session.layerCompositionRuns || (session.layerCompositionRuns = [])).push(run);
      session.messages.push({ role: 'user', text: `请对 ${target.layer.material} 层进行组分分析。`, action: 'layer-composition' }, run.message);
      session.subagentWorkbench = { ...session.subagentWorkbench, opened: [...new Set([...(session.subagentWorkbench?.opened || []), 'composition'])], active: 'composition', selectionInitialized: true };
      if (session.workbench) { session.workbench.open = true; session.workbench.autoOpenBlocked = false; }
      presentReply(session, run.message);
      updateSessionContext(session); saveSessions();
      const flow = $('#chatStream').closest('.chat-flow'); flow.scrollTop = flow.scrollHeight;
    },
    refreshWorkbench: () => syncWorkbench(sessions.find((item) => item.id === selectedTask)),
    openReportPreview: (cursor) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session?.workbench) return;
      const reports = session.workbench.previewReports || (session.workbench.previewReports = []);
      if (!reports.includes(cursor)) reports.push(cursor);
      session.tab = `report-${cursor}`;
      session.workbench.open = true; session.workbench.autoOpenBlocked = false;
      syncWorkbench(session);
      $(`#tab-report-${cursor}`)?.focus({ preventScroll: true });
      if (window.innerWidth <= 1100) $('#workbenchShell').scrollIntoView({ block: 'start', behavior: 'auto' });
    },
    openFilePreview: (fileId) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session?.workbench || !fileId) return;
      const files = session.workbench.previewFiles || (session.workbench.previewFiles = []);
      if (!files.includes(fileId)) files.push(fileId);
      const tab = `file-${encodeURIComponent(fileId)}`;
      session.tab = tab; session.workbench.open = true; session.workbench.autoOpenBlocked = false;
      syncWorkbench(session);
      document.getElementById(`tab-${tab}`)?.focus({ preventScroll: true });
      if (window.innerWidth <= 1100) $('#workbenchShell').scrollIntoView({ block: 'start', behavior: 'auto' });
    },
    refreshMessages: () => { const session = sessions.find((item) => item.id === selectedTask); if (session) renderMessages(session); },
    get: () => {
      const session = sessions.find((item) => item.id === selectedTask);
      return { id: selectedTask, demo: Boolean(session?.demo), busy: window.PVKConversationFlow.busy(session), recipeSelection: session?.recipeSelection ? JSON.parse(JSON.stringify(session.recipeSelection)) : null, layerCompositionRuns: JSON.parse(JSON.stringify(session?.layerCompositionRuns || [])), caseStudy: session?.caseStudy ? JSON.parse(JSON.stringify(session.caseStudy)) : null, layers: JSON.parse(JSON.stringify(layers)), process: JSON.parse(JSON.stringify(session?.researchProcess || {})), retrieval: session ? window.PVKConversationFlow.retrievalState(session) : {}, compositionChoices: JSON.parse(JSON.stringify(session?.compositionChoices || [])) };
    },
    setLayers: (next) => {
      if (window.PVKRecipeConfirmation.pending(sessions.find((item) => item.id === selectedTask))) return false;
      layers = next.map(PVKLayerTypes.normalize);
      selectedId = layers[0]?.id || null; history = []; future = []; renderAllStructure();
    },
    setProcess: (process) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session) return;
      session.researchProcess = JSON.parse(JSON.stringify(process)); syncWorkbench(session);
      window.PVKResearch?.setContext();
    },
    setCompositionChoices: (choices) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session) return;
      session.compositionChoices = JSON.parse(JSON.stringify(choices)); saveSessions();
    },
    composeResearchRequest: (text) => {
      const editor = $('#chatInput');
      const parts = window.PVKComposer.get('chatInput').parts();
      window.PVKComposer.get('chatInput').restore([...parts, { text: (editor.value.trim() ? '\n\n' : '') + text }]);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.focus(); saveSessions();
    },
    revealSource: (source) => {
      const session = sessions.find((item) => item.id === selectedTask);
      if (!session) return;
      let index = Number.isInteger(source.messageIndex) ? source.messageIndex : session.messages.findIndex((message) => message.step === source.step && message.role === (source.role || 'assistant'));
      // Saved older case messages did not stamp user steps. Locate their adjacent reply.
      if (index < 0 && source.role === 'user') {
        const reply = session.messages.findIndex((message) => message.step === source.step && message.role === 'assistant');
        if (reply > 0 && session.messages[reply - 1].role === 'user') index = reply - 1;
      }
      const row = $(`[data-message-index="${index}"]`);
      if (!row) { toast('当前对话中没有这条来源消息'); return; }
      $$('.research-source-highlight').forEach((item) => item.classList.remove('research-source-highlight'));
      row.classList.add('research-source-highlight'); row.tabIndex = -1;
      row.focus({ preventScroll: true }); row.scrollIntoView({ block: 'center', behavior: 'auto' });
      setTimeout(() => row.classList.remove('research-source-highlight'), 2600);
    },
    setTab: openWorkbench, toast, addMessage: addChatMessage
  };
  $('#chatStream').addEventListener('submit', (event) => {
    if (!event.target.matches('.recipe-confirmation')) return;
    event.preventDefault();
    const session = sessions.find((item) => item.id === selectedTask);
    if (!session || window.PVKConversationFlow.busy(session) || event.target.dataset.recipeSelection !== session.recipeSelection?.id) return;
    if (!event.submitter?.matches('[data-adopt-recipe]') || !window.PVKRecipeConfirmation.choose(session, event.submitter.value)) return;
    const candidate = window.PVKRecipeConfirmation.confirm(session);
    if (!candidate) return;
    layers = candidate.layers.map(PVKLayerTypes.normalize);
    session.layers = JSON.parse(JSON.stringify(layers));
    selectedId = layers.find((layer) => /吸光/.test(layer.role))?.id || layers[0]?.id;
    history = []; future = [];
    session.messages.push({ role: 'user', action: 'confirm-recipe', recipeId: candidate.id, text: `确认采用${candidate.title}，请生成器件结构。` });
    const message = { role: 'assistant', text: `已按 **${candidate.title}** 生成器件结构。\n\n层序（基底到顶电极）：\n${layers.map((layer) => layer.material).join(' → ')}\n\n可在“器件结构”中选择材料层，继续查看或分析组分。`,
      autonomous: true, workflow: [{ title: '根据已确认配方生成器件结构', workbenchTab: 'interface', chips: ['采用整套配方的材料及层序', '生成材料层的交互入口'], delegations: [] }] };
    session.messages.push(message);
    session.tab = 'interface';
    session.workbench = { ...session.workbench, open: true, autoOpenBlocked: false };
    presentReply(session, message); updateSessionContext(session); renderAllStructure();
    openWorkbench('interface');
    document.getElementById('tab-interface')?.focus({ preventScroll: true });
  });
  $('.workbench-header').addEventListener('keydown', (event) => {
    if (event.key === 'Delete' && event.target.matches('.workbench-tab') && event.target.dataset.workbenchTab !== 'agents') {
      event.preventDefault(); closeWorkbenchTab(event.target.dataset.workbenchTab); return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = $$('.workbench-tab:not([hidden])'); const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    setWorkbenchTab(tabs[next].dataset.workbenchTab); tabs[next].focus();
  });
  selectedTask = null;
  // Keep the compact navigation rail independent of the selected view/session.
  const sidebarToggle = $('#sidebarToggle');
  const sidebar = $('#sidebar');
  const sidebarStorageKey = 'pvk.sidebar.collapsed';
  function setSidebarCollapsed(collapsed) {
    const restoreToggleFocus = document.activeElement === sidebarToggle || document.activeElement?.closest('.sb-history');
    if (collapsed) {
      closeTaskMenu();
      closeAccountMenu();
    }
    $('#appShell').classList.toggle('sidebar-collapsed', collapsed);
    sidebar.hidden = false;
    $('.sb-history', sidebar).hidden = collapsed;
    sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    sidebarToggle.setAttribute('aria-label', collapsed ? '展开侧边栏' : '收起侧边栏');
    sidebarToggle.title = collapsed ? '展开侧边栏' : '收起侧边栏';
    if (restoreToggleFocus) sidebarToggle.focus({ preventScroll: true });
  }
  let sidebarCollapsed = false;
  try { sidebarCollapsed = localStorage.getItem(sidebarStorageKey) === 'true'; } catch (_) { /* Navigation works without storage. */ }
  setSidebarCollapsed(sidebarCollapsed);
  let sidebarMotion = null;
  function changeSidebar(collapsed) {
    const shell = $('#appShell');
    const main = $('#page-root');
    const controls = $('.sidebar-controls');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const content = [...main.querySelectorAll('.view.active .hero, .view.active .kb-page, .view.active .conversation-main > :is(.chat-flow, .composer) > .chat-col, .view.active .work-panel-wrap')]
      .filter(element => element.getClientRects().length)
      .map(element => ({ element, from: element.getBoundingClientRect() }));
    const fromSidebar = sidebar.getBoundingClientRect();
    const fromMain = main.getBoundingClientRect();
    const fromControls = controls.getBoundingClientRect();
    const clip = getComputedStyle(sidebar).clipPath.match(/^inset\(([^)]+)\)$/);
    const fromWidth = fromSidebar.width - (clip ? parseFloat(clip[1].split(/\s+/)[1] || clip[1]) : 0);
    if (sidebarMotion) sidebarMotion.cleanup();
    setSidebarCollapsed(collapsed);
    if (!collapsed && window.innerWidth <= 800) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!reduceMotion) {
      const toSidebar = sidebar.getBoundingClientRect();
      const toMain = main.getBoundingClientRect();
      const toControls = controls.getBoundingClientRect();
      const contentOffsets = content.map(({ element, from }) => {
        const to = element.getBoundingClientRect();
        return { element, x: from.x - to.x - (fromMain.x - toMain.x), y: from.y - to.y - (fromMain.y - toMain.y) };
      });
      const width = Math.max(fromWidth, toSidebar.width);
      const children = [...sidebar.children];
      const contentWidth = sidebar.clientWidth;
      // Reveal the sidebar with a moving clip; translate the content and header
      // control into their final layout without scaling icons or animating layout.
      children.forEach(child => { child.style.width = `${contentWidth}px`; });
      sidebar.style.width = `${width}px`;
      sidebar.classList.add('sidebar-sliding');
      shell.classList.add('sidebar-sliding');
      const timing = { duration: parseFloat(getComputedStyle(shell).getPropertyValue('--motion-dialog')), easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
      const animations = [
        sidebar.animate([
          { clipPath: `inset(0px ${width - fromWidth}px 0px 0px)`, transform: `translateY(${fromSidebar.y - toSidebar.y}px)` },
          { clipPath: `inset(0px ${width - toSidebar.width}px 0px 0px)`, transform: 'translateY(0px)' }
        ], timing),
        sidebar.animate([
          { transform: `translateX(${fromWidth - width}px)` },
          { transform: `translateX(${toSidebar.width - width}px)` }
        ], { ...timing, pseudoElement: '::after' }),
        main.animate([
          { transform: `translate(${fromMain.x - toMain.x}px, ${fromMain.y - toMain.y}px)` },
          { transform: 'translate(0px, 0px)' }
        ], timing),
        controls.animate([
          { transform: `translate(${fromControls.x - toControls.x}px, ${fromControls.y - toControls.y}px)` },
          { transform: 'translate(0px, 0px)' }
        ], timing),
        ...contentOffsets.map(({ element, x, y }) => element.animate([
          { transform: `translate(${x}px, ${y}px)` },
          { transform: 'translate(0px, 0px)' }
        ], timing))
      ];
      const motion = { cleanup() {
        animations.forEach(animation => animation.cancel());
        children.forEach(child => child.style.removeProperty('width'));
        sidebar.style.removeProperty('width');
        sidebar.classList.remove('sidebar-sliding');
        shell.classList.remove('sidebar-sliding');
        sidebarMotion = null;
      } };
      sidebarMotion = motion;
      Promise.all(animations.map(animation => animation.finished)).then(() => {
        if (sidebarMotion === motion) motion.cleanup();
      }).catch(() => { /* A reversed transition continues from its current position. */ });
    }
    try { localStorage.setItem(sidebarStorageKey, String(collapsed)); } catch (_) { /* Keep the current page usable. */ }
  }
  sidebarToggle.addEventListener('click', () => changeSidebar(!$('#appShell').classList.contains('sidebar-collapsed')));
  window.PVKSidebar = {
    compactForPanels() {
      if ($('#appShell').classList.contains('sidebar-collapsed')) return;
      sidebarMotion?.cleanup();
      setSidebarCollapsed(true);
      // Automatic space recovery does not overwrite the user's navigation preference.
    }
  };
  renderHomeFiles();
  renderAllStructure();
  restoreRoute();
  syncSendButtons();
})();
