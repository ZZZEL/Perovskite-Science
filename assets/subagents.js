(function () {
  'use strict';

  let center;
  let session;
  let state = { opened: [], active: null };
  let refreshSections = () => {};
  const panel = document.createElement('aside');
  panel.id = 'subagentPanel';
  panel.className = 'subagent-panel';
  panel.setAttribute('aria-labelledby', 'subagentHeading');
  panel.innerHTML = '<header class="subagent-header"><h2 id="subagentHeading">智能体交互</h2></header><div class="subagent-body"><nav class="agent-route" aria-label="主与子智能体路由"></nav><div class="subagent-detail"><div class="subagent-conversations"></div><p class="subagent-empty subagent-panel-empty">等待子智能体开始执行</p></div></div>';

  const identities = [
    { id: 'data', name: '数据智能体', icon: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>' },
    { id: 'composition', name: '组分智能体', icon: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/>' },
    { id: 'interface', name: '界面智能体', icon: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>' }
  ];
  const states = new Set(['running', 'done', 'queued', 'idle']);
  const seedCalls = [
    { id: 'data', state: 'done', messages: [
      { role: 'request', text: '载入基线器件与关联证据，整理组分、层序、效率及稳定性字段。', time: '14:29:41' },
      { role: 'assistant', text: '已载入 psc_device_records_v2.csv，字段映射完成，发现 16 个可用字段。', time: '14:30:32' }
    ] },
    { id: 'composition', state: 'running', messages: [
      { role: 'request', text: '请优先关注 100°C 下的稳定性指标，并保留效率约束。', time: '14:30:58' },
      { role: 'assistant', text: '已完成 12,480 条记录的比例归一化，开始拟合 F₄ 与组分稳定性的关系。', time: '14:31:22' }
    ] },
    { id: 'interface', state: 'queued', messages: [] }
  ];
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  let calls = [];
  let agentIds = identities.map((agent) => agent.id);
  const visibleAgents = () => identities.filter((agent) => agentIds.includes(agent.id));
  let renderedAgents = [];
  const route = window.PVKAgentRoute.create(panel.querySelector('.agent-route'), (id) => selectAgent(id));

  function mount(host) {
    center = host;
    const main = document.createElement('div');
    main.className = 'conversation-main';
    main.append(...center.childNodes);
    const toolbar = document.createElement('div');
    toolbar.className = 'conversation-toolbar';
    const columns = document.createElement('div');
    columns.className = 'conversation-columns';
    columns.append(main);
    center.append(toolbar, columns);
    const shell = document.getElementById('workbenchShell');
    const header = shell.querySelector('.workbench-header');
    const tabs = header.querySelector('.workbench-tabs');
    const navigation = document.createElement('div');
    navigation.className = 'workbench-navigation';
    header.insertBefore(navigation, tabs);
    navigation.append(tabs);
    const results = document.createElement('section');
    results.id = 'workbenchResults';
    results.className = 'workbench-results';
    results.setAttribute('aria-label', '工作台内容');
    results.append(...shell.childNodes);
    const divider = document.createElement('div');
    divider.className = 'workbench-row-split';
    divider.tabIndex = 0;
    divider.setAttribute('role', 'separator');
    divider.setAttribute('aria-label', '调整工作台上下比例');
    divider.setAttribute('aria-orientation', 'horizontal');
    divider.setAttribute('aria-controls', 'workbenchResults subagentPanel');
    divider.setAttribute('aria-valuemin', '40');
    divider.setAttribute('aria-valuemax', '60');
    divider.title = '上下拖拽调整比例（40%–60%），方向键调整，双击恢复均分';
    shell.append(results, divider, panel);
    refreshSections = mountRowResize(shell, divider);
    const observer = new ResizeObserver(() => {
      revealNavigation(tabs.querySelector('.tab.active'));
    });
    observer.observe(navigation);
  }

  function mountRowResize(shell, divider) {
    let ratio = 50;
    let drag = null;
    const apply = (value) => {
      ratio = Math.round(Math.min(60, Math.max(40, value)) * 10) / 10;
      shell.style.gridTemplateRows = shell.dataset.sections === 'split'
        ? `minmax(0, ${ratio}fr) var(--workbench-divider-width) minmax(0, ${100 - ratio}fr)` : 'minmax(0, 1fr)';
      divider.setAttribute('aria-valuenow', String(ratio));
      divider.setAttribute('aria-valuetext', `上方 ${ratio}%，下方 ${Math.round((100 - ratio) * 10) / 10}%`);
    };
    const finish = (cancel = false) => {
      if (!drag) return;
      const previous = drag;
      drag = null;
      if (cancel) apply(previous.ratio);
      divider.classList.remove('is-dragging');
      document.body.classList.remove('is-resizing-workbench-rows');
      document.removeEventListener('keydown', cancelKey);
      window.removeEventListener('blur', cancelDrag);
      if (divider.hasPointerCapture(previous.pointerId)) divider.releasePointerCapture(previous.pointerId);
    };
    const cancelDrag = () => finish(true);
    const cancelKey = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(true); }
    };
    divider.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary || drag) return;
      const height = shell.clientHeight - divider.offsetHeight;
      if (height <= 0) return;
      event.preventDefault();
      divider.focus({ preventScroll: true });
      drag = { pointerId: event.pointerId, y: event.clientY, ratio, height };
      divider.setPointerCapture(event.pointerId);
      divider.classList.add('is-dragging');
      document.body.classList.add('is-resizing-workbench-rows');
      document.addEventListener('keydown', cancelKey);
      window.addEventListener('blur', cancelDrag);
    });
    divider.addEventListener('pointermove', (event) => {
      if (event.pointerId === drag?.pointerId) apply(drag.ratio + (event.clientY - drag.y) / drag.height * 100);
    });
    divider.addEventListener('pointerup', (event) => { if (event.pointerId === drag?.pointerId) finish(); });
    divider.addEventListener('pointercancel', cancelDrag);
    divider.addEventListener('lostpointercapture', cancelDrag);
    divider.addEventListener('dblclick', () => apply(50));
    divider.addEventListener('keydown', (event) => {
      if (drag || !['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      apply(event.key === 'Home' ? 40 : event.key === 'End' ? 60 : event.key === 'Enter' ? 50
        : ratio + (event.key === 'ArrowDown' ? 5 : -5));
    });
    apply(50);
    return () => { finish(true); apply(ratio); };
  }

  function callsFor(next) {
    const script = next.caseStudy ? window.PVKDemoCases.forSession(next) : null;
    const base = script ? script.calls(next.caseStudy.cursor, window.PVKConversationFlow?.progress(next.id))
      : Array.isArray(next.subagents) ? next.subagents : next.demo ? seedCalls : [];
    return window.PVKLayerComposition?.mergeCalls(next, base) || base;
  }

  function hasActivity(next) {
    return callsFor(next).some((call) => call.state === 'running' || call.state === 'done' || call.messages?.length)
      || Boolean(next.subagentWorkbench?.opened?.length);
  }

  function setSections(upper, lower) {
    const shell = document.getElementById('workbenchShell');
    // An explicit open with no outputs still has a place for its empty state.
    const showResults = upper || !lower;
    const sections = showResults && lower ? 'split' : lower ? 'agents' : 'results';
    document.getElementById('workbenchResults').hidden = !showResults;
    panel.hidden = !lower;
    shell.querySelector('.workbench-row-split').hidden = sections !== 'split';
    const header = shell.querySelector(showResults ? '.workbench-header' : '.subagent-header');
    const collapse = document.getElementById('workbenchCollapse');
    if (collapse.parentElement !== header) header.append(collapse);
    if (shell.dataset.sections !== sections) { shell.dataset.sections = sections; refreshSections(); }
  }

  function syncView() {
    const active = state.opened.includes(state.active) ? state.active : null;
    panel.querySelector('.subagent-panel-empty').hidden = Boolean(active);
    panel.querySelector('.subagent-panel-empty').textContent = calls.some((call) => call.state === 'running' || call.messages?.length)
      ? '点击左侧子智能体查看对应会话' : '等待子智能体开始执行';
    panel.querySelector('.subagent-conversations').hidden = !active;
    panel.querySelectorAll('[data-subagent]').forEach((stream) => { stream.hidden = stream.dataset.subagent !== active; });
    route.update({ agents: renderedAgents, selected: active, sessionKey: session?.id });
    window.PVKWorkbenchShell?.paintTabs();
  }

  function revealNavigation(item) {
    const navigation = item?.closest('.workbench-navigation');
    if (!item || !navigation?.clientWidth) return;
    const bounds = navigation.getBoundingClientRect(), rect = item.getBoundingClientRect();
    // Scroll the actual navigation owner; never move the conversation or page.
    if (rect.left < bounds.left) navigation.scrollLeft += rect.left - bounds.left;
    else if (rect.right > bounds.right) navigation.scrollLeft += rect.right - bounds.right;
  }

  function selectAgent(id, focus = false) {
    if (!visibleAgents().some((agent) => agent.id === id)) return;
    state.active = id;
    state.selectionInitialized = true;
    if (!state.opened.includes(id)) state.opened.push(id);
    render();
    window.PVKWorkbenchContext?.save();
    if (focus) focusAgent(id);
  }

  function focusAgent(id) {
    const node = panel.querySelector(`button[data-route-agent="${id}"]`);
    if (!node) return;
    node.focus({ preventScroll: true });
    const rail = node.closest('.agent-route');
    const bounds = rail.getBoundingClientRect(), rect = node.getBoundingClientRect();
    if (rect.top < bounds.top + 4) rail.scrollTop += rect.top - bounds.top - 4;
    else if (rect.bottom > bounds.bottom - 4) rail.scrollTop += rect.bottom - bounds.bottom + 4;
  }

  function messageBubble(message, agent) {
    const request = message.role === 'request';
    return `<article class="subagent-message chat-msg ${request ? 'is-user is-request' : 'is-ai'}" aria-label="${request ? `主智能体发给${agent.name}的消息` : `${agent.name}的回复`}"><div class="subagent-message-bubble${request ? ' chat-bubble-user' : ''}"><p>${escape(message.text)}</p></div></article>`;
  }

  function render() {
    const agents = visibleAgents().map((identity) => {
      const call = calls.find((item) => item.id === identity.id);
      return { ...identity, state: states.has(call?.state) ? call.state : 'idle', messages: Array.isArray(call?.messages) ? call.messages : [] };
    });
    renderedAgents = agents;
    const body = agents.map((agent) => `<section class="subagent-conversation" role="region" id="subagent-conversation-${agent.id}" data-subagent="${agent.id}" aria-label="${agent.name}对话" tabindex="0">
      <div class="subagent-stream" role="log" aria-label="${agent.name}对话流">${agent.messages.map((message) => messageBubble(message, agent)).join('')}${!agent.messages.length ? '<p class="subagent-empty">暂无对话消息</p>' : ''}</div>
    </section>`).join('');
    const host = panel.querySelector('.subagent-conversations');
    if (host.dataset.snapshot !== body || host.dataset.session !== (session?.id || '')) {
      const positions = new Map(host.dataset.session === session?.id ? [...host.children].map((stream) => [stream.dataset.subagent, stream.scrollTop]) : []);
      host.innerHTML = body; host.dataset.snapshot = body;
      [...host.children].forEach((stream) => { stream.scrollTop = positions.get(stream.dataset.subagent) || 0; });
    }
    host.dataset.session = session?.id || '';
    syncView();
  }

  function open(id) {
    if (!calls.length || !center) return;
    if (!id) state.opened = visibleAgents().map((agent) => agent.id);
    const target = id || state.active || calls.find((call) => call.state === 'running' || call.messages?.length)?.id || calls[0].id;
    selectAgent(target);
    window.PVKWorkbenchContext?.setTab();
    focusAgent(target);
    if (window.innerWidth <= 1100) document.getElementById('workbenchShell').scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  function close() {
    state.active = null;
    state.selectionInitialized = true;
    syncView();
  }
  function closeAgent(id) {
    state.selectionInitialized = true;
    const index = state.opened.indexOf(id);
    state.opened = state.opened.filter((agent) => agent !== id);
    if (state.active === id) state.active = state.opened[Math.min(index, state.opened.length - 1)] || null;
    render(); window.PVKWorkbenchContext?.save();
    const next = state.active || state.opened[0];
    if (next) focusAgent(next);
    else document.querySelector('.workbench-tab.active:not([hidden]), #workbenchCollapse')?.focus({ preventScroll: true });
    if (!next) revealNavigation(document.querySelector('.workbench-tab.active'));
  }

  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.active) { event.preventDefault(); closeAgent(state.active); }
  });
  document.getElementById('chatStream')?.addEventListener('click', (event) => {
    const mention = event.target.closest('[data-open-subagent]');
    if (mention) open(mention.dataset.openSubagent);
  });
  window.PVKSubagents = {
    mount, open, close, syncView, revealNavigation, hasActivity, setSections,
    setConversation(next) {
      session = next;
      state = session.subagentWorkbench || (session.subagentWorkbench = { opened: [], active: null });
      const legacyPrimary = state.primaryConversation || state.routeOverview;
      delete state.primaryConversation;
      delete state.routeOverview;
      const script = session.caseStudy ? window.PVKDemoCases.forSession(session) : null;
      agentIds = script ? [...new Set([...script.agents, ...(session.layerCompositionRuns?.length ? ['composition'] : [])])] : identities.map((agent) => agent.id);
      calls = callsFor(session);
      state.opened = state.opened.filter((id) => agentIds.includes(id));
      if (!state.opened.includes(state.active)) state.active = null;
      if (state.active) state.selectionInitialized = true;
      // Select the first actual call once; later progress never steals a user's choice.
      if (!state.active && (!state.selectionInitialized || legacyPrimary)) {
        const first = calls.find((call) => agentIds.includes(call.id) && (call.state === 'running' || call.messages?.length));
        if (first) {
          state.active = first.id;
          if (!state.opened.includes(first.id)) state.opened.push(first.id);
          state.selectionInitialized = true;
        }
      }
      render();
    }
  };
  render();
})();
