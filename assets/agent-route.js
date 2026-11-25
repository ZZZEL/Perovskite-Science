(function () {
  'use strict';

  const statusLabel = (state) => ({ running: '执行中', done: '已完成', queued: '等待中', idle: '未调用' }[state] || '未调用');
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const primaryState = (agents) => agents.some((agent) => agent.state === 'running') ? { state: 'running', label: '协调中' }
    : agents.length && agents.every((agent) => agent.state === 'done') ? { state: 'done', label: '调用完成' }
    : agents.some((agent) => agent.state !== 'idle') ? { state: 'queued', label: '等待调度' } : { state: 'idle', label: '待命' };
  const glyph = (body) => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const primaryIcon = '<rect x="8" y="8" width="8" height="8" rx="2"/><path d="M12 3v5m0 8v5M3 12h5m8 0h5M5 5l4 4m6 6 4 4M19 5l-4 4m-6 6-4 4"/>';
  const statusDots = '<span class="agent-route-status" aria-hidden="true"><span class="agent-route-dot"></span><span class="agent-route-dot"></span><span class="agent-route-dot"></span><svg class="agent-route-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 3 3 7-7"/></svg></span>';
  const nodeName = (name) => `<strong><span class="agent-route-name-full">${escape(name)}</span><span class="agent-route-name-short" aria-hidden="true">${escape(name.replace('智能体', ''))}</span></strong>`;

  function create(host, onSelect) {
    let agents = [], selected = null, sessionKey, structure = '';
    let reduced = true, inView = false, frame = 0;
    let animations = [], geometry = '', pendingEntrance = true, selectionChanged = false;
    const returned = new Set();
    const gsap = window.gsap;
    host.innerHTML = `<div class="agent-route-canvas"><svg class="agent-route-wires" aria-hidden="true"></svg><div class="agent-route-node agent-route-primary" data-route-agent="central" role="img" title="中心智能体" aria-label="中心智能体"><span class="agent-route-node-top"><span class="agent-route-symbol">${glyph(primaryIcon)}</span>${nodeName('中心智能体')}</span></div><div class="agent-route-branches"></div></div>`;
    const canvas = host.querySelector('.agent-route-canvas');
    const wires = host.querySelector('.agent-route-wires');
    const primary = host.querySelector('.agent-route-primary');
    const branches = host.querySelector('.agent-route-branches');

    function stopMotion() {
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
      if (!gsap || reduced || !inView || document.hidden || !geometry) return;
      if (pendingEntrance) {
        const intro = gsap.timeline({ defaults: { duration: 0.32, ease: 'power2.out' } });
        intro.fromTo(primary, { autoAlpha: 0, y: -5 }, { autoAlpha: 1, y: 0 });
        if (agents.length) intro
          .fromTo(wires.querySelectorAll('.agent-route-wire'), { opacity: 0 }, { opacity: 1, duration: 0.42, stagger: 0.05, clearProps: 'opacity' }, 0.12)
          .fromTo(branches.querySelectorAll('.agent-route-node'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, stagger: 0.06 }, 0.18);
        animations.push(intro);
        pendingEntrance = false;
      }
      wires.querySelectorAll('.agent-route-packet').forEach((packet, index) => {
        const agent = agents.find((entry) => entry.id === packet.dataset.routeWire);
        if (agent?.state !== 'running' && !(agent?.state === 'done' && (returned.has(agent.id) || selectionChanged && selected === agent.id))) return;
        const running = agent.state === 'running';
        const length = packet.getTotalLength();
        packet.setAttribute('stroke-dasharray', `0.1 ${length + 12}`);
        const flow = gsap.timeline({ repeat: running ? -1 : 0, repeatDelay: 0.5, delay: index * 0.08 });
        flow.set(packet, { opacity: 1, strokeDashoffset: running ? 0 : -length })
          .to(packet, { strokeDashoffset: running ? -length : 0, duration: 1.2, ease: 'power1.inOut' })
          .to(packet, { opacity: 0, duration: 0.16 });
        animations.push(flow);
      });
      host.querySelectorAll('[data-state="running"] .agent-route-status').forEach((status) => {
        const targets = status.querySelectorAll('.agent-route-dot');
        const dots = gsap.timeline({ repeat: -1, repeatDelay: 0.3, defaults: { duration: 0.24, ease: 'sine.inOut' } });
        dots.to(targets, { y: -2, opacity: 1, stagger: 0.12 })
          .to(targets, { y: 0, opacity: 0.4, stagger: 0.12 }, 0.24);
        animations.push(dots);
      });
      returned.forEach((id) => {
        const check = branches.querySelector(`[data-route-agent="${id}"] .agent-route-check path`);
        if (check) animations.push(gsap.fromTo(check, { strokeDasharray: 15, strokeDashoffset: 15 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out', clearProps: 'strokeDashoffset,strokeDasharray' }));
      });
      if (selectionChanged) {
        const node = [...host.querySelectorAll('[data-route-agent]')].find((button) => button.dataset.routeAgent === selected);
        if (node) animations.push(gsap.fromTo(node, { scale: 0.985 }, { scale: 1, duration: 0.2, ease: 'power2.out' }));
      }
      selectionChanged = false;
      returned.clear();
    }

    function draw() {
      frame = 0;
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      // Layout offsets stay stable while GSAP transforms the node surfaces.
      const nodes = [...branches.querySelectorAll('[data-route-agent]')];
      const x = primary.offsetLeft + primary.offsetWidth / 2, y = primary.offsetTop + primary.offsetHeight;
      const paths = nodes.map((node) => {
        const endX = node.offsetLeft, endY = Math.round(node.offsetTop + node.offsetHeight / 2);
        const radius = Math.min(8, Math.max(2, endX - x));
        return { id: node.dataset.routeAgent, state: node.dataset.state, d: `M ${x} ${y} V ${endY - radius} Q ${x} ${endY} ${x + radius} ${endY} H ${endX}` };
      });
      const signature = JSON.stringify([canvas.clientWidth, canvas.clientHeight, paths]);
      if (signature === geometry) return;
      stopMotion();
      geometry = signature;
      wires.setAttribute('width', String(canvas.clientWidth));
      wires.setAttribute('height', String(canvas.clientHeight));
      wires.innerHTML = paths.map((path) => `<path class="agent-route-wire${path.id === selected ? ' is-selected' : ''}" data-state="${path.state}" data-route-wire="${path.id}" d="${path.d}"/><path class="agent-route-packet" data-route-wire="${path.id}" d="${path.d}"/>`).join('');
      animate();
    }
    function scheduleDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function update(next) {
      agents = next.agents;
      selectionChanged = selected !== next.selected;
      selected = next.selected;
      if (sessionKey !== next.sessionKey) { sessionKey = next.sessionKey; pendingEntrance = true; geometry = ''; returned.clear(); }
      const nextStructure = agents.map((agent) => agent.id).join('|');
      if (nextStructure !== structure) {
        stopMotion();
        structure = nextStructure;
        branches.innerHTML = agents.map((agent) => `<button type="button" class="agent-route-node agent-route-child" data-route-agent="${agent.id}" aria-pressed="false" aria-controls="subagent-conversation-${agent.id}" title="点击查看${escape(agent.name)}对话"><span class="agent-route-node-top"><span class="agent-route-symbol">${glyph(agent.icon)}</span>${nodeName(agent.name)}</span><span class="agent-route-node-bottom">${statusDots}</span></button>`).join('');
        pendingEntrance = true;
        geometry = '';
      }
      let stateChanged = false;
      branches.querySelectorAll('[data-route-agent]').forEach((node) => {
        const agent = agents.find((entry) => entry.id === node.dataset.routeAgent);
        if (agent.state === 'done' && ['running', 'queued'].includes(node.dataset.state)) returned.add(agent.id);
        if (node.dataset.state !== agent.state) stateChanged = true;
        node.dataset.state = agent.state;
        node.setAttribute('aria-label', `${agent.name}，${statusLabel(agent.state)}，点击查看对应对话`);
      });
      branches.querySelectorAll('[data-route-agent]').forEach((node) => node.setAttribute('aria-pressed', String(node.dataset.routeAgent === selected)));
      wires.querySelectorAll('.agent-route-wire').forEach((wire) => wire.classList.toggle('is-selected', wire.dataset.routeWire === selected));
      if (stateChanged) geometry = '';
      if (geometry && selectionChanged) animate();
      scheduleDraw();
    }

    host.addEventListener('click', (event) => {
      const node = event.target.closest('button[data-route-agent]');
      if (node) onSelect(node.dataset.routeAgent);
    });
    host.addEventListener('keydown', (event) => {
      if (!event.target.matches('button[data-route-agent]') || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      const nodes = [...branches.querySelectorAll('[data-route-agent]')];
      const index = nodes.indexOf(event.target);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? nodes.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length;
      event.preventDefault();
      nodes[next].focus({ preventScroll: true });
      const bounds = host.getBoundingClientRect(), rect = nodes[next].getBoundingClientRect();
      if (rect.top < bounds.top + 4) host.scrollTop += rect.top - bounds.top - 4;
      else if (rect.bottom > bounds.bottom - 4) host.scrollTop += rect.bottom - bounds.bottom + 4;
    });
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
  window.PVKAgentRoute = { create, statusLabel, primaryState };
})();
