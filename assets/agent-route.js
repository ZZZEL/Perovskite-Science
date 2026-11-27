(function () {
  'use strict';

  const statusLabel = (state) => ({ running: '执行中', done: '已完成', queued: '等待中', idle: '未调用' }[state] || '未调用');
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const primaryState = (agents) => agents.some((agent) => agent.state === 'running') ? { state: 'running', label: '协调中' }
    : agents.length && agents.every((agent) => agent.state === 'done') ? { state: 'done', label: '调用完成' }
    : agents.some((agent) => agent.state !== 'idle') ? { state: 'queued', label: '等待调度' } : { state: 'idle', label: '待命' };
  const glyph = (body) => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const primaryIcon = '<rect x="8" y="8" width="8" height="8" rx="2"/><path d="M12 3v5m0 8v5M3 12h5m8 0h5M5 5l4 4m6 6 4 4M19 5l-4 4m-6 6-4 4"/>';
  const identities = {
    central: { id: 'central', name: '中心智能体', icon: primaryIcon },
    data: { id: 'data', name: '数据智能体', icon: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>' },
    composition: { id: 'composition', name: '组分智能体', icon: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/>' },
    interface: { id: 'interface', name: '界面智能体', icon: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>' }
  };
  const statusDots = '<span class="agent-pill-status agent-route-status" aria-hidden="true"><span class="agent-route-dot"></span><span class="agent-route-dot"></span><span class="agent-route-dot"></span><svg class="agent-route-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 3 3 7-7"/></svg></span>';
  const statusSpinner = statusDots.replace('<span class="agent-route-dot"></span>'.repeat(3), '<span class="spin agent-route-spinner"></span>');
  function avatar(agent) {
    return `<span class="agent-stack-avatar" data-agent-identity="${agent.id}" title="${escape(agent.name)}">${glyph(agent.icon)}</span>`;
  }
  function pill(agent, { size = 'large', state = 'idle', name = agent.name, primary = false, showStatus = true, statusPresentation = 'dots' } = {}) {
    const small = size === 'small';
    const status = !small && showStatus;
    const label = status ? `${name}，${statusLabel(state)}` : name;
    return `<span class="agent-pill agent-pill--${small ? 'small' : 'large'}${small ? '' : ` agent-route-node agent-route-${primary ? 'primary' : 'child'}`}" data-agent-identity="${agent.id}"${small ? '' : ` data-route-agent="${agent.id}"`}${status ? ` data-state="${state}"` : ''} role="img" aria-label="${escape(label)}" title="${escape(label)}"><span class="agent-pill-symbol${small ? ' subagent-avatar' : ' agent-route-symbol'}">${glyph(agent.icon)}</span><strong class="agent-pill-name${small ? ' subagent-sender' : ''}"><span class="agent-route-name-full">${escape(name)}</span>${small ? '' : `<span class="agent-route-name-short" aria-hidden="true">${escape(name.replace('智能体', ''))}</span>`}</strong>${status ? (statusPresentation === 'spinner' ? statusSpinner : statusDots) : ''}</span>`;
  }
  function animateEntrance(primary, wires, children) {
    if (!window.gsap) return null;
    const intro = window.gsap.timeline({ defaults: { duration: 0.24, ease: 'power2.out' } });
    intro.fromTo(primary, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0 });
    if (children.length) intro
      .fromTo(wires, { opacity: 0 }, { opacity: 1, duration: 0.24, stagger: 0.04, clearProps: 'opacity' }, 0.08)
      .fromTo(children, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, stagger: 0.04 }, 0.12);
    return intro;
  }
  function animatePacket(packet, { repeat = true, index = 0, reverse = false } = {}) {
    if (!window.gsap) return null;
    const length = packet.getTotalLength();
    packet.setAttribute('stroke-dasharray', `0.1 ${length + 12}`);
    const flow = window.gsap.timeline({ repeat: repeat ? -1 : 0, repeatDelay: 0.65, delay: index * 0.12 });
    flow.set(packet, { opacity: 1, strokeDashoffset: reverse ? -length : 0 })
      .to(packet, { strokeDashoffset: reverse ? 0 : -length, duration: 1.1, ease: 'none' })
      .to(packet, { opacity: 0, duration: 0.16 });
    return flow;
  }
  // Decorate text nodes only: links, content-entry actions and source attributes stay intact.
  function labelHTML(html) {
    if (!html) return html;
    const template = document.createElement('template');
    template.innerHTML = html;
    const pattern = /\b(?:Central|Data|Composition|Interface)\s*Agent\b|(?:中心|主|数据|组分|界面)(?:智能体|\s*Agent\b)/gi;
    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement?.closest('.agent-pill, code, pre, script, style') && node.textContent.search(pattern) >= 0) nodes.push(node);
    }
    nodes.forEach((node) => {
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const match of node.textContent.matchAll(pattern)) {
        fragment.append(node.textContent.slice(offset, match.index));
        const id = /data|数据/i.test(match[0]) ? 'data' : /composition|组分/i.test(match[0]) ? 'composition' : /interface|界面/i.test(match[0]) ? 'interface' : 'central';
        const content = document.createElement('template');
        content.innerHTML = pill(identities[id], { size: 'small' });
        fragment.append(content.content);
        offset = match.index + match[0].length;
      }
      fragment.append(node.textContent.slice(offset));
      node.replaceWith(fragment);
    });
    return template.innerHTML;
  }
  function animateStatuses(scope) {
    if (!window.gsap) return [];
    return [...scope.querySelectorAll('.agent-pill[data-state="running"] .agent-pill-status')].filter((status) => status.querySelector('.agent-route-dot')).map((status) => {
      const dots = window.gsap.timeline({ repeat: -1, repeatDelay: 0.3, defaults: { duration: 0.24, ease: 'sine.inOut' } });
      const targets = status.querySelectorAll('.agent-route-dot');
      dots.to(targets, { y: -2, opacity: 1, stagger: 0.12 })
        .to(targets, { y: 0, opacity: 0.4, stagger: 0.12 }, 0.24);
      return dots;
    });
  }

  function create(host, { direction = 'vertical', statusPresentation = 'dots' } = {}) {
    const children = Object.values(identities).filter((agent) => agent.id !== 'central');
    let agents = children.map((agent) => ({ ...agent, state: 'idle' })), sessionKey;
    let reduced = true, inView = false, frame = 0;
    let animations = [], geometry = '';
    const returned = new Set();
    const gsap = window.gsap;
    host.innerHTML = `<div class="agent-route-canvas"><svg class="agent-route-wires" aria-hidden="true"></svg>${pill(identities.central, { primary: true, statusPresentation })}<div class="agent-route-branches">${agents.map((agent) => pill(agent, { statusPresentation })).join('')}</div></div>`;
    const canvas = host.querySelector('.agent-route-canvas');
    const wires = host.querySelector('.agent-route-wires');
    const primary = host.querySelector('.agent-route-primary');
    const branches = host.querySelector('.agent-route-branches');

    function stopMotion() {
      host.dataset.routeMotion = 'paused';
      animations.forEach((animation) => animation.kill());
      animations = [];
      if (gsap) {
        gsap.set(host.querySelectorAll('.agent-route-node'), { clearProps: 'transform,opacity,visibility' });
        const dots = host.querySelectorAll('.agent-route-dot');
        const checks = host.querySelectorAll('.agent-route-check path');
        if (dots.length) gsap.set(dots, { clearProps: 'transform,opacity' });
        if (checks.length) gsap.set(checks, { clearProps: 'strokeDashoffset,strokeDasharray' });
        const packets = wires.querySelectorAll('.agent-route-packet');
        const paths = wires.querySelectorAll('.agent-route-wire');
        if (packets.length) gsap.set(packets, { opacity: 0 });
        if (paths.length) gsap.set(paths, { clearProps: 'opacity' });
      }
    }

    function animate() {
      stopMotion();
      if (!gsap || reduced || !inView || document.hidden || !geometry) { returned.clear(); return; }
      host.dataset.routeMotion = 'running';
      wires.querySelectorAll('.agent-route-packet').forEach((packet, index) => {
        const agent = agents.find((entry) => entry.id === packet.dataset.routeWire);
        if (agent?.state !== 'running' && !(agent?.state === 'done' && returned.has(agent.id))) return;
        const flow = animatePacket(packet, { repeat: agent.state === 'running', index, reverse: agent.state !== 'running' });
        animations.push(flow);
      });
      animations.push(...animateStatuses(host));
      returned.forEach((id) => {
        const check = branches.querySelector(`[data-route-agent="${id}"] .agent-route-check path`);
        if (check) animations.push(gsap.fromTo(check, { strokeDasharray: 15, strokeDashoffset: 15 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out', clearProps: 'strokeDashoffset,strokeDasharray' }));
      });
      returned.clear();
    }

    function draw() {
      frame = 0;
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      // Layout offsets stay stable while GSAP transforms the node surfaces.
      const nodes = [...branches.querySelectorAll('[data-route-agent]')];
      const horizontal = direction === 'horizontal';
      const x = primary.offsetLeft + primary.offsetWidth * (horizontal ? 1 : 0.5);
      const y = primary.offsetTop + primary.offsetHeight * (horizontal ? 0.5 : 1);
      const paths = nodes.map((node) => {
        const endX = node.offsetLeft + (horizontal ? 0 : node.offsetWidth / 2);
        const endY = node.offsetTop + (horizontal ? node.offsetHeight / 2 : 0);
        const midX = (x + endX) / 2, midY = (y + endY) / 2;
        const d = horizontal ? `M ${x} ${y} C ${midX} ${y} ${midX} ${endY} ${endX} ${endY}`
          : `M ${x} ${y} C ${x} ${midY} ${endX} ${midY} ${endX} ${endY}`;
        return { id: node.dataset.routeAgent, state: node.dataset.state, d };
      });
      const signature = JSON.stringify([canvas.clientWidth, canvas.clientHeight, paths]);
      if (signature === geometry) return;
      stopMotion();
      geometry = signature;
      wires.setAttribute('width', String(canvas.clientWidth));
      wires.setAttribute('height', String(canvas.clientHeight));
      wires.innerHTML = paths.map((path) => `<path class="agent-route-wire" data-state="${path.state}" data-route-wire="${path.id}" d="${path.d}"/><path class="agent-route-packet" data-route-wire="${path.id}" d="${path.d}"/>`).join('');
      animate();
    }
    function scheduleDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function update(next) {
      // The demonstration always shows the same identities, even when a task
      // has no calls or invokes only a subset. Execution updates state only.
      const calls = next.agents || [];
      agents = children.map((identity) => ({ ...identity, state: calls.find((agent) => agent.id === identity.id)?.state || 'idle' }));
      const changedSession = sessionKey !== next.sessionKey;
      if (changedSession) { sessionKey = next.sessionKey; geometry = ''; returned.clear(); }
      let stateChanged = false;
      const coordinator = primaryState(calls);
      if (primary.dataset.state !== coordinator.state) stateChanged = true;
      primary.dataset.state = coordinator.state;
      primary.setAttribute('aria-label', `中心智能体，${coordinator.label}`);
      primary.title = `中心智能体，${coordinator.label}`;
      branches.querySelectorAll('[data-route-agent]').forEach((node) => {
        const agent = agents.find((entry) => entry.id === node.dataset.routeAgent);
        if (!changedSession && agent.state === 'done' && ['running', 'queued'].includes(node.dataset.state)) returned.add(agent.id);
        if (node.dataset.state !== agent.state) stateChanged = true;
        node.dataset.state = agent.state;
        node.setAttribute('aria-label', `${agent.name}，${statusLabel(agent.state)}`);
        node.title = `${agent.name}，${statusLabel(agent.state)}`;
      });
      if (stateChanged) geometry = '';
      scheduleDraw();
    }
    const media = gsap?.matchMedia();
    media?.add({ all: '(min-width: 0px)', reduce: '(prefers-reduced-motion: reduce)' }, (context) => {
      reduced = context.conditions.reduce;
      animate();
      return stopMotion;
    });
    const resize = new ResizeObserver(scheduleDraw);
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) scheduleDraw();
      animate();
    });
    intersection.observe(host);
    const onVisibility = () => animate();
    document.addEventListener('visibilitychange', onVisibility);
    return { update, destroy() { stopMotion(); media?.revert(); resize.disconnect(); intersection.disconnect(); cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', onVisibility); } };
  }
  window.PVKAgentRoute = { create, pill, avatar, identities, labelHTML, animateStatuses, animateEntrance, animatePacket, statusLabel, primaryState };
})();
