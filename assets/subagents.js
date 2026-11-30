(function () {
  'use strict';

  let center;
  let session;
  let state = { opened: [], active: null };
  let viewToggle, layout, revealMotion, overlayHost;
  let composerPanel, composerRoute, composerToggle, overlayDemo, overlayRoute;
  let transitionActive = false, restoringScroll = false, resizeFrame = 0;
  const panel = document.createElement('aside');
  panel.id = 'subagentPanel';
  panel.className = 'subagent-panel subagent-overlay';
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
  function stopReveal() {
    if (revealMotion) {
      revealMotion.animations.forEach((animation) => animation.cancel());
      revealMotion.layer.remove();
      revealMotion.target.removeAttribute('data-transfer-hidden');
    }
    revealMotion = null;
    transitionActive = false;
  }

  function transferSnapshot() {
    const card = revealMotion?.card || (isExpanded(session) ? overlayDemo : composerPanel);
    const surface = revealMotion?.surface || card;
    return {
      rect: surface.getBoundingClientRect(),
      nodes: new Map([...card.querySelectorAll('.agent-route-node')].map(node => [node.dataset.routeAgent, node.getBoundingClientRect()])),
      toggle: card.querySelector('.subagent-view-toggle').getBoundingClientRect(),
      opacity: panel.hidden ? 0 : Number(getComputedStyle(content).opacity)
    };
  }

  function transferCard(from, expanded) {
    const target = expanded ? overlayDemo : composerPanel;
    const rect = target.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'subagent-transfer';
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    Object.assign(layer.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    const surface = document.createElement('div');
    surface.className = 'subagent-panel is-overview subagent-transfer-surface';
    surface.style.background = getComputedStyle(target.querySelector('.agent-route')).background;
    const card = target.cloneNode(true);
    card.classList.add('subagent-transfer-content');
    card.hidden = false;
    card.removeAttribute('id');
    card.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    card.querySelectorAll('[style]').forEach(node => node.removeAttribute('style'));
    card.toggleAttribute('data-expanded-graph', expanded);
    card.querySelector('.agent-route').style.height = `${target.querySelector('.agent-route').getBoundingClientRect().height}px`;
    layer.append(surface, card);
    document.body.append(layer);
    const css = getComputedStyle(panel);
    const timing = { duration: parseFloat(css.getPropertyValue('--motion-dialog')), easing: css.getPropertyValue('--ease-in-out').trim(), fill: 'both' };
    const animations = [];
    const move = (element, start, end = 'translate(0px, 0px)') => {
      animations.push(element.animate([{ transform: start }, { transform: end }], timing));
    };
    // Only the surface changes size; text and capsules translate without scaling.
    move(surface, `scale(${from.rect.width / rect.width}, ${from.rect.height / rect.height})`, 'scale(1, 1)');
    const positions = new Map();
    card.querySelectorAll('.agent-route-node').forEach(node => {
      const next = node.getBoundingClientRect(), previous = from.nodes.get(node.dataset.routeAgent);
      positions.set(node.dataset.routeAgent, next);
      move(node, `translate(${previous.left - from.rect.left - (next.left - rect.left)}px, ${previous.top - from.rect.top - (next.top - rect.top)}px)`);
    });
    const button = card.querySelector('.subagent-view-toggle'), nextButton = button.getBoundingClientRect();
    move(button, `translate(${from.toggle.left - from.rect.left - (nextButton.left - rect.left)}px, ${from.toggle.top - from.rect.top - (nextButton.top - rect.top)}px)`);
    const canvas = card.querySelector('.agent-route-canvas').getBoundingClientRect();
    const root = positions.get('central'), previousRoot = from.nodes.get('central');
    // A newly revealed destination may not have completed its observer draw yet.
    // Construct this transient SVG from measured nodes rather than stale paths.
    const wires = card.querySelector('.agent-route-wires');
    wires.setAttribute('width', String(canvas.width));
    wires.setAttribute('height', String(canvas.height));
    wires.innerHTML = [...positions.keys()].filter(id => id !== 'central').map(id =>
      `<path class="agent-route-wire" data-route-wire="${id}"/>`).join('');
    card.querySelectorAll('.agent-route-wire').forEach(wire => {
      const child = positions.get(wire.dataset.routeWire), previousChild = from.nodes.get(wire.dataset.routeWire);
      const x = root.right - canvas.left, y = root.top + root.height / 2 - canvas.top;
      const endX = child.left - canvas.left, endY = child.top + child.height / 2 - canvas.top, midX = (x + endX) / 2;
      wire.setAttribute('d', `M ${x} ${y} C ${midX} ${y} ${midX} ${endY} ${endX} ${endY}`);
      const scale = (previousChild.left - previousRoot.right) / (child.left - root.right);
      const shift = previousRoot.right - from.rect.left - (canvas.left - rect.left) - scale * x;
      const shiftY = previousRoot.top + previousRoot.height / 2 - from.rect.top - (root.top + root.height / 2 - rect.top);
      const spread = endY - y;
      const previousSpread = previousChild.top + previousChild.height / 2 - previousRoot.top - previousRoot.height / 2;
      const scaleY = Math.abs(spread) > 0.1 ? previousSpread / spread : 1;
      move(wire, `matrix(${scale}, 0, 0, ${scaleY}, ${shift}, ${shiftY + (1 - scaleY) * y})`, 'matrix(1, 0, 0, 1, 0, 0)');
    });
    move(layer, `translate(${from.rect.left - rect.left}px, ${from.rect.top - rect.top}px)`);
    animations.push(content.animate([{ opacity: from.opacity }, { opacity: expanded ? 1 : 0 }], timing));
    target.setAttribute('data-transfer-hidden', '');
    revealMotion = { animations, layer, card, surface, target };
    const current = revealMotion;
    animations.at(-1).onfinish = () => {
      if (revealMotion !== current) return;
      stopReveal();
      syncToggle();
    };
  }
  new IntersectionObserver(([entry]) => {
    messagesInView = entry.isIntersecting;
    if (!messagesInView) stopMessageMotion();
  }).observe(conversation);
  reducedMotion.addEventListener('change', () => { stopMessageMotion(); stopReveal(); syncToggle(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopMessageMotion(); stopReveal(); syncToggle(); } });
  conversation.addEventListener('scroll', () => {
    if (!conversation.clientHeight || restoringScroll || !isExpanded(session)) return;
    state.scrollTop = conversation.scrollTop;
    state.followLatest = conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight <= 24;
  });
  new ResizeObserver(() => {
    if (!conversation.clientHeight) return;
    conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : state.scrollTop || 0;
  }).observe(conversation);

  function createToolbar(id) {
    const toolbar = document.createElement('div');
    toolbar.className = 'subagent-toolbar';
    toolbar.hidden = true;
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', '智能体显示控件');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = id;
    toggle.className = 'subagent-view-toggle';
    toggle.setAttribute('aria-controls', 'subagentPanel');
    toggle.innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="subagent-view-expand" d="M14 3h7v7m0-7-7 7M10 21H3v-7m0 7 7-7"/><path class="subagent-view-overview" d="M21 10h-7V3m0 7 7-7M3 14h7v7m0-7-7 7"/></svg>';
    toggle.addEventListener('click', (event) => setMode(isExpanded(session) ? 'overview' : 'expanded', { animate: event.detail > 0 }));
    toolbar.append(toggle);
    return { toolbar, toggle };
  }

  function createDemo(id, label, toggleId) {
    const card = document.createElement('aside');
    card.id = id;
    card.className = 'subagent-panel is-overview subagent-composer-panel';
    card.setAttribute('aria-label', label);
    const controls = createToolbar(toggleId);
    const graph = document.createElement('div');
    graph.className = 'agent-route';
    graph.setAttribute('role', 'group');
    graph.setAttribute('aria-label', '智能体执行状态');
    card.append(controls.toolbar, graph);
    return { card, toggle: controls.toggle,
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
    // Both presentations share the same renderer, geometry and call snapshot.
    const composerColumn = main.querySelector('.composer > .chat-col');
    ({ card: composerPanel, route: composerRoute, toggle: composerToggle } = createDemo(
      'composerAgentPanel', '智能体演示（输入框版）', 'composerAgentViewToggle'));
    composerPanel.hidden = true;
    composerColumn.insertBefore(composerPanel, composerColumn.querySelector('.cmdbox'));
    composerPanel.addEventListener('keydown', collapseOnEscape);
    ({ card: overlayDemo, route: overlayRoute, toggle: viewToggle } = createDemo(
      'overlayAgentPanel', '智能体演示（完整对话版）', 'subagentClose'));
    panel.insertBefore(overlayDemo, content);
    const shell = document.getElementById('workbenchShell');
    const header = shell.querySelector('.workbench-header');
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
    const results = document.createElement('section');
    results.id = 'workbenchResults';
    results.className = 'workbench-results';
    results.setAttribute('aria-label', '工作台内容');
    results.append(...shell.childNodes);
    shell.append(results);
    overlayHost = shell.parentElement;
    overlayHost.append(panel);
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
    const rightVisible = workbenchOpen || isExpanded(session) || transitionActive;
    layout.classList.add('has-agent-layout');
    layout.classList.remove('agents-expanded', 'agents-overview');
    // Keep the covered workbench mounted and measured during agent transfers.
    // Opening the transcript temporarily reveals this host without changing its preference.
    shell.hidden = !rightVisible;
    overlayHost.hidden = !rightVisible;
    layout.classList.toggle('workbench-collapsed', !rightVisible);
    layout.querySelector('.wp-split').hidden = !rightVisible;
    document.getElementById('workbenchCollapse').setAttribute('aria-expanded', String(workbenchOpen));
    const reopen = document.getElementById('workbenchReopen');
    reopen.hidden = !available || rightVisible;
    reopen.setAttribute('aria-expanded', String(workbenchOpen));
    const sizes = window.PVKWorkbenchShell.resolveWidths(layout, { expanded: false, rightVisible, resized });
    const gap = parseFloat(getComputedStyle(layout).getPropertyValue('--space-1'));
    shell.style.width = `${sizes.result}px`;
    layout.style.gridTemplateColumns = rightVisible ? `minmax(${sizes.flowMin}px, 1fr) ${gap}px ${sizes.result}px` : 'minmax(0, 1fr)';
    layout.style.gridTemplateRows = 'minmax(0, 1fr)';
    layout.style.gridTemplateAreas = rightVisible ? '"flow split panel"' : '"flow"';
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

  function modeFor(next) {
    const preference = next?.subagentWorkbench;
    return preference?.mode === 'expanded' || !preference?.mode && preference?.expanded === true ? 'expanded' : 'overview';
  }
  function isExpanded(next) { return modeFor(next) === 'expanded'; }

  function syncToggle() {
    if (!viewToggle) return;
    const available = Boolean(session);
    const expanded = available && isExpanded(session);
    const wasHidden = panel.hidden;
    panel.hidden = !available || (!expanded && !transitionActive);
    panel.inert = !expanded;
    panel.dataset.mode = expanded ? 'expanded' : 'overview';
    panel.classList.toggle('is-expanded', expanded);
    content.hidden = panel.hidden;
    detail.hidden = panel.hidden;
    viewToggle.parentElement.hidden = false;
    viewToggle.hidden = false;
    viewToggle.setAttribute('aria-label', '收起智能体对话');
    viewToggle.title = '收起智能体对话';
    viewToggle.setAttribute('aria-expanded', String(expanded));
    const shell = document.getElementById('workbenchShell');
    shell.inert = expanded || transitionActive;
    composerPanel.hidden = !available || expanded;
    composerPanel.dataset.mode = panel.dataset.mode;
    composerToggle.parentElement.hidden = !available;
    composerToggle.setAttribute('aria-expanded', String(expanded));
    composerToggle.setAttribute('aria-label', expanded ? '关闭智能体对话' : '展开智能体对话');
    composerToggle.title = composerToggle.getAttribute('aria-label');
    refreshLayout();
    if (wasHidden && !panel.hidden) {
      restoringScroll = true;
      conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : state.scrollTop || 0;
      requestAnimationFrame(() => { restoringScroll = false; });
    }
  }

  function setMode(mode, { animate = false } = {}) {
    if (!session || !center || !['overview', 'expanded'].includes(mode)) return;
    const expanded = mode === 'expanded';
    if (expanded === isExpanded(session)) return;
    const restoreFocus = !expanded && (panel.contains(document.activeElement) || composerPanel.contains(document.activeElement));
    const shouldAnimate = animate && !document.hidden && !reducedMotion.matches;
    const from = shouldAnimate ? transferSnapshot() : null;
    if (!expanded && conversation.clientHeight) {
      state.scrollTop = conversation.scrollTop;
      state.followLatest = conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight <= 24;
    }
    stopReveal();
    transitionActive = shouldAnimate;
    if (!expanded) stopMessageMotion();
    state.mode = mode;
    state.expanded = expanded;
    syncToggle();
    window.PVKWorkbenchContext?.save();
    if (expanded) viewToggle.focus({ preventScroll: true });
    else if (restoreFocus) composerToggle.focus({ preventScroll: true });
    if (shouldAnimate) transferCard(from, expanded);
  }

  function setSections(hasResults, hasAgents) {
    const shell = document.getElementById('workbenchShell');
    shell.dataset.sections = 'results';
    document.getElementById('workbenchResults').hidden = false;
    syncToggle();
  }

  function syncView() {
    // This is a live demonstration: execution drives emphasis, never a selection.
    const latest = mergedMessages(renderedAgents).at(-1)?.agent.id;
    const active = renderedAgents.find((agent) => agent.state === 'running')?.id || latest || null;
    state.active = active;
    const hasMessages = renderedAgents.some((agent) => agent.messages.length);
    panel.querySelector('.subagent-panel-empty').hidden = hasMessages;
    panel.querySelector('.subagent-panel-empty').textContent = calls.some((call) => call.state === 'running')
      ? '智能体正在执行，等待返回消息' : '等待子智能体开始执行';
    panel.querySelector('.subagent-conversations').hidden = !hasMessages;
    conversation.dataset.activeAgent = active || '';
    composerRoute?.update({ agents: renderedAgents, sessionKey: session?.id });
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

  function render() {
    const agents = visibleAgents().map((identity) => {
      const call = calls.find((item) => item.id === identity.id);
      return { ...identity, state: states.has(call?.state) ? call.state : 'idle', messages: Array.isArray(call?.messages) ? call.messages : [] };
    });
    renderedAgents = agents;
    const body = mergedMessages(agents).map(({ message, agent, key }) => messageBubble(message, agent, key)).join('');
    const changedSession = stream.dataset.session !== (session?.id || '');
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
    syncView();
    conversation.scrollTop = state.followLatest !== false ? conversation.scrollHeight : top;
  }

  function open(id, sequence) {
    if (!calls.length || !center) return;
    state.opened = visibleAgents().map((agent) => agent.id);
    render();
    setMode('expanded');
    if (Number.isFinite(sequence)) {
      const target = stream.querySelector(`[data-subagent="${id}"][data-sequence="${sequence}"]`);
      if (target) {
        state.followLatest = false;
        conversation.scrollTop += target.getBoundingClientRect().top - conversation.getBoundingClientRect().top
          - parseFloat(getComputedStyle(conversation).paddingTop);
        state.scrollTop = conversation.scrollTop;
      }
    }
  }

  function close() {
    setMode('overview');
  }
  window.PVKSubagents = {
    mount, open, close, syncView, revealNavigation, hasActivity, isExpanded, setSections, refreshLayout,
    setConversation(next) {
      if (session?.id !== next.id) stopReveal();
      session = next;
      state = session.subagentWorkbench || (session.subagentWorkbench = { opened: [], active: null });
      const mode = modeFor(session);
      const migrated = state.mode !== mode || state.expanded !== (mode === 'expanded');
      state.mode = mode;
      state.expanded = mode === 'expanded';
      delete state.primaryConversation;
      delete state.routeOverview;
      delete state.selectionInitialized;
      const script = session.caseStudy ? window.PVKDemoCases.forSession(session) : null;
      agentIds = script ? [...new Set([...script.agents, ...(session.layerCompositionRuns?.length ? ['composition'] : [])])] : identities.map((agent) => agent.id);
      calls = callsFor(session);
      state.opened = state.opened.filter((id) => agentIds.includes(id));
      calls.filter((call) => agentIds.includes(call.id) && (call.state === 'running' || call.messages?.length))
        .forEach((call) => { if (!state.opened.includes(call.id)) state.opened.push(call.id); });
      render();
      if (migrated) window.PVKWorkbenchContext?.save();
    }
  };
  render();
})();
