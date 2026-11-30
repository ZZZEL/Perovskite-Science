(function () {
  'use strict';
  const page = document.getElementById('intro-home-v2');
  if (!page) return;
  const form = document.getElementById('homeForm');
  const originalPosition = document.createComment('Original homepage composer');
  form.before(originalPosition);
  const formPlaceholder = document.createElement('div');
  formPlaceholder.hidden = true;
  formPlaceholder.setAttribute('aria-hidden', 'true');
  originalPosition.after(formPlaceholder);
  const dock = page.querySelector('.home-v2-composer');
  const cases = document.querySelector('.view-home .case-grid');
  const casesPosition = document.createComment('Original homepage cases');
  cases.before(casesPosition);
  const casesPlaceholder = document.createElement('div');
  casesPlaceholder.hidden = true;
  casesPlaceholder.setAttribute('aria-hidden', 'true');
  casesPosition.after(casesPlaceholder);
  const casesDock = page.querySelector('.home-v2-cases');
  const team = page.querySelector('.intro-agent-team');
  const agents = [...team.querySelectorAll('.intro-agent')];
  const paths = team.querySelector('.intro-team-connections');
  paths.setAttribute('class', 'agent-route-wires');
  const route = window.PVKAgentRoute;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [...page.querySelectorAll('[data-intro-layer]')];
  const labels = [...page.querySelectorAll('[data-intro-topic]')];
  const agentText = ['规划目标与研究任务。', '整理文献与实验数据。', '探索组分与性能关系。', '筛选材料与优化界面。'];
  agents.forEach((agent, index) => {
    agent.innerHTML = route.pill(route.identities[agent.dataset.agentIdentity], { primary: index === 0, showStatus: false });
    const description = document.createElement('p');
    description.className = 'home-v2-agent-description';
    description.textContent = agentText[index];
    agent.append(description);
  });
  const pills = agents.map(agent => agent.querySelector('.agent-pill'));
  // Keep the five slabs close together; the leader identifies the active layer.
  const device = page.querySelector('.intro-device-body');
  const drawing = page.querySelector('.intro-device-drawing');
  const svgNS = 'http://www.w3.org/2000/svg';
  const deviceLink = document.createElementNS(svgNS, 'svg');
  deviceLink.setAttribute('class', 'intro-device-link');
  deviceLink.setAttribute('aria-hidden', 'true');
  const leader = document.createElementNS(svgNS, 'path');
  deviceLink.append(leader);
  device.prepend(deviceLink);
  drawing.setAttribute('viewBox', '0 0 180 320');
  ['metal', 'electron', 'perovskite', 'hole', 'transparent'].forEach((key, index) => {
    const top = [111, 157, 204, 252, 296][index] - 105;
    const layer = page.querySelector(`[data-intro-layer="${key}"]`);
    const placement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    placement.setAttribute('transform', `translate(-31.8 ${50 + index * 44 - top * .22}) scale(.38 .22)`);
    layer.before(placement);
    placement.append(layer);
  });
  const points = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const x = 134 + col * 30 + row * 34;
      const y = 202 - col * 16.5 + row * 15;
      if (col < 6) points.push(`<path d="M${x} ${y}l30-16.5"/>`);
      if (row < 4) points.push(`<path d="M${x} ${y}l34 15"/>`);
      points.push(`<circle cx="${x}" cy="${y}" r="${(row + col) % 2 ? 2 : 3}"/>`);
    }
  }
  page.querySelector('.intro-lattice').innerHTML = points.join('');
  let visible = false, timer = 0, step = 0, entrance = null, flows = [], geometry = '';
  function stopMotion() {
    entrance?.kill(); entrance = null;
    flows.forEach(animation => animation.kill()); flows = [];
    window.gsap?.set(pills, { clearProps: 'transform,opacity,visibility' });
    const wires = paths.querySelectorAll('.agent-route-wire');
    const packets = paths.querySelectorAll('.agent-route-packet');
    if (wires.length) window.gsap?.set(wires, { clearProps: 'opacity' });
    if (packets.length) window.gsap?.set(packets, { clearProps: 'opacity,strokeDashoffset' });
  }
  function playMotion(enter = false) {
    stopMotion();
    if (!visible || document.hidden || reduced.matches || !window.gsap) return;
    if (enter) entrance = route.animateEntrance(pills[0], paths.querySelectorAll('.agent-route-wire'), pills.slice(1));
    const identity = agents[step % agents.length].dataset.agentIdentity;
    paths.querySelectorAll('.agent-route-packet').forEach((packet, index) => {
      if (identity === 'central' || packet.dataset.routeWire === identity) flows.push(route.animatePacket(packet, { index }));
    });
  }
  function paint() {
    const index = step % agents.length;
    const identity = agents[index].dataset.agentIdentity;
    agents.forEach((agent, i) => agent.classList.toggle('is-active', i === index));
    pills.forEach((pill, i) => pill.classList.toggle('is-emphasized', i === index));
    const key = labels[step % labels.length].dataset.introTopic;
    labels.forEach(label => label.classList.toggle('is-active', label.dataset.introTopic === key));
    layers.forEach(layer => {
      const selected = layer.dataset.introLayer === key;
      layer.classList.toggle('is-selected', selected);
      layer.style.opacity = selected ? '1' : '.75';
    });
    measureDevice();
  }
  function measureDevice() {
    const bounds = device.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const layer = layers.find(node => node.classList.contains('is-selected'));
    const label = labels.find(node => node.classList.contains('is-active'));
    if (!layer || !label) return;
    const face = layer.querySelector('.intro-layer-face');
    const box = face.getBBox();
    const matrix = face.getScreenCTM();
    if (!matrix) return;
    const tip = new DOMPoint(box.x + box.width, box.y + box.height / 2).matrixTransform(matrix);
    const text = label.querySelector('span').getBoundingClientRect();
    const x = tip.x - bounds.left, y = tip.y - bounds.top;
    const endX = text.left - bounds.left - 6, endY = text.top + text.height / 2 - bounds.top;
    const mid = (x + endX) / 2;
    deviceLink.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    deviceLink.dataset.layer = layer.dataset.introLayer;
    leader.setAttribute('d', `M ${x} ${y} C ${mid} ${y}, ${mid} ${endY}, ${endX} ${endY}`);
  }
  function measure() {
    if (form.parentElement !== dock) return;
    measureDevice();
    const box = team.getBoundingClientRect();
    if (!box.width) return;
    // Offsets stay stable while the capsule entrance animates its transform.
    const x = agents[0].offsetLeft + pills[0].offsetLeft + pills[0].offsetWidth;
    const y = agents[0].offsetTop + pills[0].offsetTop + pills[0].offsetHeight / 2;
    const branches = agents.slice(1).map((agent, index) => {
      const pill = pills[index + 1];
      const endX = agent.offsetLeft + pill.offsetLeft;
      const endY = agent.offsetTop + pill.offsetTop + pill.offsetHeight / 2;
      const mid = (x + endX) / 2;
      const d = `M ${x} ${y} C ${mid} ${y}, ${mid} ${endY}, ${endX} ${endY}`;
      return { id: agent.dataset.agentIdentity, d };
    });
    const signature = JSON.stringify([box.width, box.height, branches]);
    if (signature === geometry) return;
    geometry = signature;
    stopMotion();
    paths.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    paths.innerHTML = branches.map(({ id, d }) => `<path class="agent-route-wire" data-route-wire="${id}" d="${d}"/><path class="agent-route-packet" data-route-wire="${id}" d="${d}"/>`).join('');
    paint();
    playMotion();
  }
  function sync() {
    clearTimeout(timer);
    timer = 0;
    if (!visible || document.hidden || reduced.matches) { stopMotion(); return; }
    timer = setTimeout(() => { step++; paint(); playMotion(); sync(); }, 5000);
  }
  function setVisible(value, { animate = true } = {}) {
    if (visible === value) return;
    visible = value;
    sync();
    playMotion(visible && animate);
  }
  function restore() {
    if (form.parentElement !== dock) return;
    // Preserve the outgoing page's geometry during the slide to another page.
    dock.style.minHeight = form.getBoundingClientRect().height + 'px';
    casesDock.style.minHeight = cases.getBoundingClientRect().height + 'px';
    formPlaceholder.hidden = true;
    casesPlaceholder.hidden = true;
    originalPosition.after(form);
    casesPosition.after(cases);
  }
  function prepare() {
    if (form.parentElement !== dock) {
      for (const [element, placeholder] of [[form, formPlaceholder], [cases, casesPlaceholder]]) {
        placeholder.style.height = element.getBoundingClientRect().height + 'px';
        placeholder.style.marginTop = getComputedStyle(element).marginTop;
        placeholder.hidden = false;
      }
      dock.append(form);
      casesDock.append(cases);
    }
    dock.style.minHeight = '';
    casesDock.style.minHeight = '';
    step = 0;
    paint();
    measure();
  }
  const resize = new ResizeObserver(measure);
  resize.observe(team);
  resize.observe(device);
  document.addEventListener('visibilitychange', () => { sync(); playMotion(); });
  reduced.addEventListener('change', () => { sync(); playMotion(); });
  document.fonts.ready.then(measure);
  // Editing and scrolling a draft should never turn the presentation page.
  dock.addEventListener('wheel', event => event.stopPropagation());
  dock.addEventListener('touchstart', event => event.stopPropagation(), { passive: true });
  paint();
  window.PVKHomeV2 = { setVisible, prepare, restore, measure };
})();
