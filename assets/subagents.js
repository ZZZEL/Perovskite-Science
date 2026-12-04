(function () {
  'use strict';

  let center;
  let session;
  let state = { opened: [], active: null };
  let layout, revealMotion, overlayHost, workbenchAgentToggle;
  let overlayDemo, overlayRoute;
  let restoringScroll = false, resizeFrame = 0, avatarsInView = false;
  const panel = document.createElement('aside');
  panel.id = 'subagentPanel';
  panel.className = 'subagent-panel subagent-workbench workbench-panel';
  panel.dataset.workbenchPanel = 'agents';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'workbenchAgentToggle');
  panel.hidden = true;
  panel.inert = true;
  panel.setAttribute('aria-label', '智能体对话');
  panel.innerHTML = '<div class="subagent-body" id="subagentContent" hidden><div class="subagent-detail"><div class="subagent-conversations"><section class="subagent-conversation" id="subagent-conversation-all" aria-label="全部智能体消息" tabindex="0"><div class="subagent-stream" role="log" aria-label="智能体交互消息流" aria-live="polite" aria-relevant="additions text"></div></section></div><p class="subagent-empty subagent-panel-empty">等待子智能体开始执行</p></div></div>';
  const content = panel.querySelector('.subagent-body');
  const detail = panel.querySelector('.subagent-detail');
  detail.id = 'subagentDetail';
  const conversation = panel.querySelector('.subagent-conversation');
  const stream = panel.querySelector('.subagent-stream');
  const central = window.PVKAgentRoute.identities.central;
  const identities = Object.values(window.PVKAgentRoute.identities).filter((agent) => agent.id !== 'central');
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
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const messageAnimations = new Set();
  const messageMarkup = new WeakMap();
  let messagesInView = false;
  function stopMessageMotion() {
    messageAnimations.forEach((animation) => animation.kill());
    messageAnimations.clear();
    const messages = stream.querySelectorAll('.subagent-message');
    if (messages.length) window.gsap?.set(messages, { clearProps: 'transform,opacity' });
  }
  function syncAvatarMotion() {
    if (!workbenchAgentToggle) return;
    const shell = document.getElementById('workbenchShell');
    workbenchAgentToggle.dataset.avatarMotion = avatarsInView && !document.hidden
      && !reducedMotion.matches && !shell.hidden && !shell.inert ? 'running' : 'paused';
  }

  function syncWorkbenchAvatars() {
    if (!workbenchAgentToggle) return;
    const running = [];
    const executing = new Set(window.PVKConversationFlow.executingAgents(session));
    workbenchAgentToggle.querySelectorAll('.agent-stack-avatar').forEach((avatar) => {
      const id = avatar.dataset.agentIdentity;
      const agent = identities.find((item) => item.id === id);
      const status = executing.has(id) ? 'running' : calls.find((call) => call.id === id)?.state || 'idle';
      avatar.dataset.state = states.has(status) ? status : 'idle';
      avatar.title = `${agent.name}，${window.PVKAgentRoute.statusLabel(avatar.dataset.state)}`;
      if (avatar.dataset.state === 'running') running.push(agent.name);
    });
    workbenchAgentToggle.setAttribute('aria-label', `智能体${running.length ? `，${running.join('、')}正在运行` : ''}`);
    syncAvatarMotion();
  }

  function stopReveal() {
    revealMotion?.animations.forEach((animation) => animation.cancel());
    panel.removeAttribute('data-disclosure-transition');
    revealMotion = null;
  }

  function reveal(animate = false) {
    stopReveal();
    if (!animate || document.hidden || reducedMotion.matches || panel.hidden) return;
    const css = getComputedStyle(panel);
    panel.setAttribute('data-disclosure-transition', '');
    const animation = panel.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: parseFloat(css.getPropertyValue('--motion-state')),
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)'
    });
    const current = revealMotion = { animations: [animation] };
    animation.onfinish = () => { if (revealMotion === current) stopReveal(); };
  }
  new IntersectionObserver(([entry]) => {
    messagesInView = entry.isIntersecting;
    if (!messagesInView) stopMessageMotion();
  }).observe(conversation);
  reducedMotion.addEventListener('change', () => { stopMessageMotion(); stopReveal(); syncToggle(); syncAvatarMotion(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopMessageMotion(); stopReveal(); syncToggle(); } syncAvatarMotion(); });
  conversation.addEventListener('scroll', () => {
    if (!conversation.clientHeight || restoringScroll || !isExpanded(session)) return;
    state.scrollTop = conversation.scrollTop;
    state.followLatest = conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight <= 24;
  });
  new ResizeObserver(() => {
    if (!conversation.clientHeight) return;
    conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : state.scrollTop || 0;
  }).observe(conversation);

  function createDemo(id, label) {
    const card = document.createElement('aside');
    card.id = id;
    card.className = 'subagent-panel is-overview subagent-composer-panel';
    card.setAttribute('aria-label', label);
    const graph = document.createElement('div');
    graph.className = 'agent-route';
    graph.setAttribute('role', 'group');
    graph.setAttribute('aria-label', '智能体执行状态');
    card.append(graph);
    return { card,
      route: window.PVKAgentRoute.create(graph, { direction: 'horizontal', statusPresentation: 'spinner' }) };
  }

  function mount(host) {
    center = host;
    layout = center.closest('.conversation-layout');
    const main = document.createElement('div');
    main.className = 'conversation-main';
    main.append(...center.childNodes);
    const columns = document.createElement('div');
    columns.className = 'conversation-columns';
    columns.append(main);
    center.append(columns);
    const collapseOnEscape = (event) => {
      if (event.key === 'Escape' && isExpanded(session)) { event.preventDefault(); setMode('overview'); }
    };
    panel.addEventListener('keydown', collapseOnEscape);
    // The workbench owns the only execution diagram; the composer stays compact.
    ({ card: overlayDemo, route: overlayRoute } = createDemo(
      'overlayAgentPanel', '智能体演示（完整对话版）'));
    panel.insertBefore(overlayDemo, content);
    const shell = document.getElementById('workbenchShell');
    const header = shell.querySelector('.workbench-header');
    header.setAttribute('role', 'tablist');
    header.setAttribute('aria-label', '任务工作台');
    header.addEventListener('keydown', collapseOnEscape);
    const makeWorkbenchControl = (id, label, arrow) => {
      const button = document.createElement('button');
      button.id = id;
      button.type = 'button';
      button.className = 'icon-btn small workbench-disclosure';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-controls', 'workbenchShell');
      button.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/><path d="${arrow}"/></svg>`;
      return button;
    };
    header.append(makeWorkbenchControl('workbenchCollapse', '收起工作台', 'm8 9 3 3-3 3'));
    const reopen = makeWorkbenchControl('workbenchReopen', '展开工作台', 'm11 9-3 3 3 3');
    reopen.hidden = true;
    center.append(reopen);
    const tabs = header.querySelector('.workbench-tabs');
    tabs.setAttribute('role', 'presentation');
    tabs.removeAttribute('aria-label');
    const navigation = document.createElement('div');
    navigation.className = 'workbench-navigation';
    navigation.addEventListener('wheel', (event) => {
      if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY || navigation.scrollWidth <= navigation.clientWidth) return;
      const unit = event.deltaMode === 1 ? tabs.offsetHeight : event.deltaMode === 2 ? navigation.clientWidth : 1;
      const next = Math.max(0, Math.min(navigation.scrollWidth - navigation.clientWidth, navigation.scrollLeft + event.deltaY * unit));
      if (next === navigation.scrollLeft) return;
      event.preventDefault();
      navigation.scrollLeft = next;
    }, { passive: false });
    header.insertBefore(navigation, tabs);
    navigation.append(tabs);
    const agentEntry = document.createElement('div');
    agentEntry.className = 'workbench-agent-entry';
    workbenchAgentToggle = document.createElement('button');
    workbenchAgentToggle.id = 'workbenchAgentToggle';
    workbenchAgentToggle.type = 'button';
    workbenchAgentToggle.className = 'workbench-agent-button workbench-tab tab wp-tab';
    workbenchAgentToggle.dataset.workbenchTab = 'agents';
    workbenchAgentToggle.setAttribute('role', 'tab');
    workbenchAgentToggle.setAttribute('aria-controls', 'subagentPanel');
    workbenchAgentToggle.setAttribute('aria-label', '智能体');
    workbenchAgentToggle.title = '智能体';
    workbenchAgentToggle.innerHTML = `<span>智能体</span><span class="workbench-agent-avatars" aria-hidden="true">${identities.map(window.PVKAgentRoute.avatar).join('')}</span>`;
    agentEntry.append(workbenchAgentToggle);
    new IntersectionObserver(([entry]) => {
      avatarsInView = entry.isIntersecting;
      syncAvatarMotion();
    }).observe(workbenchAgentToggle);
    const divider = document.createElement('span');
    divider.className = 'workbench-agent-divider';
    divider.setAttribute('aria-hidden', 'true');
    header.insertBefore(agentEntry, navigation);
    header.insertBefore(divider, navigation);
    const results = document.createElement('section');
    results.id = 'workbenchResults';
    results.className = 'workbench-results';
    results.setAttribute('aria-label', '工作台内容');
    results.append(...shell.childNodes);
    shell.append(results);
    overlayHost = shell.parentElement;
    document.getElementById('workbenchPane').append(panel);
    const observer = new ResizeObserver(() => {
      revealNavigation(tabs.querySelector('.tab.active'));
    });
    observer.observe(navigation);
    new ResizeObserver(refreshLayout).observe(layout);
    new ResizeObserver(refreshLayout).observe(center);
    window.addEventListener('resize', () => {
      stopReveal();
      syncToggle();
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(refreshLayout);
    });
  }

  function refreshLayout({ resized = null } = {}) {
    if (!layout || !session || !layout.getBoundingClientRect().width) return;
    const shell = document.getElementById('workbenchShell');
    const available = Boolean(session);
    const workbenchOpen = available && session.workbench?.open !== false;
    const rightVisible = workbenchOpen;
    layout.classList.add('has-agent-layout');
    layout.classList.remove('agents-expanded', 'agents-overview');
    // All workbench tabs share the same independently sized host.
    shell.hidden = !rightVisible;
    overlayHost.hidden = !rightVisible;
    layout.classList.toggle('workbench-collapsed', !rightVisible);
    layout.querySelector('.wp-split').hidden = !rightVisible;
    document.getElementById('workbenchCollapse').setAttribute('aria-expanded', String(workbenchOpen));
    const reopen = document.getElementById('workbenchReopen');
    reopen.hidden = !available || rightVisible;
    reopen.setAttribute('aria-expanded', String(workbenchOpen));
    const sizes = window.PVKWorkbenchShell.resolveWidths(layout, { expanded: false, rightVisible, resized });
    const gap = parseFloat(getComputedStyle(layout).getPropertyValue('--workbench-divider-width'));
    shell.style.width = `${sizes.result}px`;
    layout.style.gridTemplateColumns = rightVisible ? `minmax(${sizes.flowMin}px, 1fr) ${gap}px ${sizes.result}px` : 'minmax(0, 1fr)';
    layout.style.gridTemplateRows = 'minmax(0, 1fr)';
    layout.style.gridTemplateAreas = rightVisible ? '"flow split panel"' : '"flow"';
  }

  function callsFor(next) {
    const script = next.caseStudy ? window.PVKDemoCases.forSession(next) : null;
    const base = script ? script.calls(next.caseStudy.cursor, window.PVKConversationFlow?.progress(next.id))
      : Array.isArray(next.subagents) ? next.subagents : next.demo ? seedCalls : [];
    const merged = window.PVKLayerComposition?.mergeCalls(next, base) || base;
    return merged.filter(call => call.id !== 'experiment');
  }

  function hasActivity(next) {
    return callsFor(next).some((call) => call.state === 'running' || call.state === 'done' || call.messages?.length)
      || Boolean(next.subagentWorkbench?.opened?.length);
  }

  function modeFor(next) {
    return next?.tab === 'agents' && next.workbench?.open !== false ? 'expanded' : 'overview';
  }
  function isExpanded(next) { return modeFor(next) === 'expanded'; }

  function syncToggle() {
    if (!workbenchAgentToggle) return;
    const available = Boolean(session);
    const selected = available && session.tab === 'agents';
    const expanded = available && isExpanded(session);
    const wasHidden = panel.hidden;
    if (!expanded) { stopReveal(); stopMessageMotion(); }
    panel.hidden = !expanded;
    panel.inert = !expanded;
    panel.dataset.mode = expanded ? 'expanded' : 'overview';
    content.hidden = !expanded;
    detail.hidden = !expanded;
    state.mode = panel.dataset.mode;
    state.expanded = expanded;
    document.getElementById('workbenchShell').inert = false;
    workbenchAgentToggle?.removeAttribute('aria-expanded');
    workbenchAgentToggle?.setAttribute('aria-selected', String(selected));
    refreshLayout();
    syncAvatarMotion();
    if (wasHidden && expanded) {
      restoringScroll = true;
      conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : state.scrollTop || 0;
      requestAnimationFrame(() => { restoringScroll = false; });
    }
  }

  function setMode(mode, { animate = false } = {}) {
    if (!session || !center || !['overview', 'expanded'].includes(mode)) return;
    if (mode === 'expanded') {
      window.PVKWorkbenchContext?.selectTab('agents', { animate });
      workbenchAgentToggle.focus({ preventScroll: true });
    } else {
      const previous = session.workbench?.agentReturnTab;
      window.PVKWorkbenchContext?.selectTab(previous || 'interface');
      (document.querySelector('.workbench-tab.active') || workbenchAgentToggle).focus({ preventScroll: true });
    }
  }

  function setSections(hasResults, hasAgents) {
    const shell = document.getElementById('workbenchShell');
    shell.dataset.sections = 'results';
    document.getElementById('workbenchResults').hidden = false;
    syncToggle();
  }

  function syncView() {
    syncWorkbenchAvatars();
    // The transcript is scoped; the demonstration still reflects live execution.
    const latest = mergedMessages(renderedAgents).at(-1)?.agent.id;
    const active = renderedAgents.find((agent) => agent.state === 'running')?.id || latest || null;
    state.active = active;
    const hasMessages = renderedAgents.some((agent) => agent.messages.length);
    panel.querySelector('.subagent-panel-empty').hidden = hasMessages;
    panel.querySelector('.subagent-panel-empty').textContent = calls.some((call) => call.state === 'running')
      ? '本轮智能体正在执行，等待返回消息' : '本轮暂无对应智能体消息';
    panel.querySelector('.subagent-conversations').hidden = !hasMessages;
    conversation.dataset.activeAgent = active || '';
    conversation.setAttribute('aria-label', '本轮全部智能体对话');
    overlayRoute?.update({ agents: renderedAgents, sessionKey: session?.id });
    syncToggle();
    window.PVKWorkbenchShell?.paintTabs();
  }

  function revealNavigation(item) {
    window.PVKWorkbenchShell?.paintTabbar(item?.closest('.workbench-tabs'), item);
  }

  function messageBubble(message, agent, key) {
    const request = message.role === 'request';
    const sender = request ? central : agent;
    const name = sender.name;
    const identity = window.PVKAgentRoute.pill(sender, { size: 'small', name });
    const content = window.PVKConversationFlow?.answerHTML(message.text) || '<p>' + escape(message.text) + '</p>';
    return `<article class="subagent-message chat-msg ${request ? 'is-user is-request' : 'is-ai'}" data-message-key="${key}" data-sequence="${Number.isFinite(message.sequence) ? message.sequence : ''}" data-subagent="${agent.id}" aria-label="${escape(name)}"><header class="subagent-message-meta" data-sender="${sender.id}">${identity}</header><div class="subagent-message-bubble${request ? ' chat-bubble-user' : ''}"><div class="conversation-prose">${content}</div></div></article>`;
  }

  function mergedMessages(agents) {
    const entries = agents.flatMap((agent) => agent.messages.map((message, index) => ({ agent, message, key: `${agent.id}:${index}` })));
    // Preserve arrival order for callers without sequencing metadata, including across reloads.
    const order = state.messageOrder || (state.messageOrder = []);
    const positions = new Map(order.map((key, index) => [key, index]));
    entries.forEach(({ key }) => { if (!positions.has(key)) { positions.set(key, order.length); order.push(key); } });
    const timestamp = (message) => {
      const value = message.timestamp ?? message.time;
      if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
      if (typeof value !== 'string' || !value.trim()) return NaN;
      return /^\d{2}:\d{2}:\d{2}$/.test(value) ? Date.parse(`1970-01-01T${value}Z`) : Date.parse(value);
    };
    const sequenced = entries.every(({ message }) => Number.isFinite(message.sequence));
    const timed = entries.every(({ message }) => Number.isFinite(timestamp(message)));
    return entries.sort((a, b) => (sequenced ? a.message.sequence - b.message.sequence
      : timed ? timestamp(a.message) - timestamp(b.message) : 0) || positions.get(a.key) - positions.get(b.key));
  }

  function exchangesFor(message, id) {
    const seen = new Set();
    return (window.PVKConversationFlow?.agentExchanges(message, id) || []).filter((entry) => {
      const key = Number.isFinite(entry.sequence) ? `sequence:${entry.sequence}` : `request:${entry.request}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  function latestScope() {
    for (let index = (session?.messages.length || 0) - 1; index >= 0; index--) {
      const message = session.messages[index];
      if (message.role === 'assistant' && identities.some((agent) => exchangesFor(message, agent.id).length))
        return { messageIndex: index };
    }
    return null;
  }
  function scopedMessages(call) {
    const scope = state.scope;
    const message = session?.messages[scope?.messageIndex];
    if (!message) return [];
    const sources = exchangesFor(message, call.id);
    const sequences = new Set(sources.filter((entry) => Number.isFinite(entry.sequence)).map((entry) => entry.sequence));
    const texts = sources.filter((entry) => !Number.isFinite(entry.sequence)).map((entry) => entry.request);
    const prior = session.messages.slice(0, scope.messageIndex).flatMap((entry) => exchangesFor(entry, call.id))
      .filter((entry) => !Number.isFinite(entry.sequence)).map((entry) => entry.request);
    const occurrences = new Map();
    let include = false;
    return (call.messages || []).filter((entry) => {
      if (entry.role === 'request') {
        const occurrence = occurrences.get(entry.text) || 0;
        occurrences.set(entry.text, occurrence + 1);
        const skipped = prior.filter((text) => text === entry.text).length;
        include = sequences.has(entry.sequence) || texts.includes(entry.text)
          && occurrence >= skipped && occurrence < skipped + texts.filter((text) => text === entry.text).length;
      }
      return include;
    });
  }
  function render() {
    const agents = visibleAgents().map((identity) => {
      const call = calls.find((item) => item.id === identity.id);
      return { ...identity, state: states.has(call?.state) ? call.state : 'idle', messages: call ? scopedMessages(call) : [] };
    });
    renderedAgents = agents;
    const body = mergedMessages(agents).map(({ message, agent, key }) => messageBubble(message, agent, key)).join('');
    const scopeKey = state.scope ? String(state.scope.messageIndex) : '';
    const changedSession = stream.dataset.session !== (session?.id || '') || stream.dataset.scope !== scopeKey;
    const top = changedSession ? state.scrollTop || 0 : conversation.scrollTop;
    if (stream.dataset.snapshot !== body || changedSession) {
      if (changedSession) stopMessageMotion();
      const existing = new Map(changedSession ? [] : [...stream.children].map((node) => [node.dataset.messageKey, node]));
      const template = document.createElement('template');
      template.innerHTML = body;
      const arrivals = [];
      const next = [...template.content.children].map((node) => {
        const previous = existing.get(node.dataset.messageKey);
        if (previous && messageMarkup.get(previous) === node.outerHTML) return previous;
        messageMarkup.set(node, node.outerHTML);
        if (!previous) arrivals.push(node);
        return node;
      });
      next.forEach((node, index) => {
        if (stream.children[index] !== node) stream.insertBefore(node, stream.children[index] || null);
      });
      const retained = new Set(next);
      [...stream.children].forEach((node) => { if (!retained.has(node)) node.remove(); });
      stream.dataset.snapshot = body;
      // Animate only newly arrived messages; reading history stays still.
      if (!changedSession && arrivals.length && state.followLatest !== false && messagesInView && !document.hidden && !reducedMotion.matches && window.gsap) {
        const animation = window.gsap.fromTo(arrivals, { opacity: 0, y: 5 }, {
          opacity: 1, y: 0, duration: 0.22, stagger: 0.035, ease: 'power2.out', clearProps: 'opacity,transform',
          onComplete: () => messageAnimations.delete(animation)
        });
        messageAnimations.add(animation);
      }
    }
    stream.dataset.session = session?.id || '';
    stream.dataset.scope = scopeKey;
    syncView();
    conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : top;
  }

  function open(id, sequence, messageIndex) {
    if (!session || !center) return;
    const scope = Number.isInteger(messageIndex) && session.messages[messageIndex]?.role === 'assistant'
      ? { messageIndex } : latestScope();
    if (!scope) return;
    const changed = JSON.stringify(state.scope) !== JSON.stringify(scope);
    state.scope = scope;
    state.opened = visibleAgents().map((agent) => agent.id);
    if (changed) { stopMessageMotion(); state.scrollTop = 0; state.followLatest = false; }
    render();
    setMode('expanded');
    conversation.focus({ preventScroll: true });
    if (changed) conversation.scrollTop = 0;
    window.PVKWorkbenchContext?.save();
  }

  function close() {
    setMode('overview');
  }
  window.PVKSubagents = {
    mount, open, close, reveal, syncView, revealNavigation, hasActivity, isExpanded, setSections, refreshLayout,
    setConversation(next) {
      if (session?.id !== next.id) stopReveal();
      session = next;
      state = session.subagentWorkbench || (session.subagentWorkbench = { opened: [], active: null });
      if (!state.integratedTab) {
        if (state.mode === 'expanded' || state.expanded === true) {
          session.tab = 'agents';
          session.workbench = { ...session.workbench, open: true };
        }
        state.integratedTab = true;
      }
      const mode = modeFor(session);
      const migrated = state.mode !== mode || state.expanded !== (mode === 'expanded');
      state.mode = mode;
      state.expanded = mode === 'expanded';
      delete state.primaryConversation;
      delete state.routeOverview;
      delete state.selectionInitialized;
      const script = session.caseStudy ? window.PVKDemoCases.forSession(session) : null;
      agentIds = script ? [...new Set([...script.agents, ...(session.layerCompositionRuns?.length ? ['composition'] : [])])].filter(id => id !== 'experiment') : identities.map((agent) => agent.id);
      calls = callsFor(session);
      if (session.messages[state.scope?.messageIndex]?.role !== 'assistant') state.scope = latestScope();
      if (state.scope) delete state.scope.agentId;
      state.opened = state.opened.filter((id) => agentIds.includes(id));
      calls.filter((call) => agentIds.includes(call.id) && (call.state === 'running' || call.messages?.length))
        .forEach((call) => { if (!state.opened.includes(call.id)) state.opened.push(call.id); });
      render();
      if (migrated) window.PVKWorkbenchContext?.save();
    }
  };
  render();
})();
