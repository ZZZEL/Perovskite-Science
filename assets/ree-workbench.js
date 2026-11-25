(function () {
  'use strict';
  // Reused from REE-Science/assets/app.js: workbenchMetrics through
  // onSplitPointerDown, and movePageTabIndicator. Keep geometry in shared tokens.
  // Adapter differences: PVK storage key, existing shell IDs and lifecycle hooks.
  const LS = { panelW: 'pvk.workbench.width.v1' };
  const UI = { panelW: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(LS.panelW));
    if (Number.isFinite(saved) && saved >= 0) UI.panelW = saved;
  } catch (_) { /* Browser storage is optional. */ }
  const $ = (id) => document.getElementById(id);
  const closestEl = (target, selector) => target instanceof Element ? target.closest(selector) : null;
  function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* Keep the current width for this page. */ } }
  function workbenchMetrics() {
    var css = getComputedStyle(document.documentElement);
    function px(name) { return parseFloat(css.getPropertyValue('--workbench-' + name)); }
    var metrics = { preferred: px('width-default'), min: px('width-min'), flow: px('flow-min'), divider: px('divider-width'), step: px('resize-step') };
    return Object.keys(metrics).every(function (key) { return Number.isFinite(metrics[key]) && metrics[key] > 0; }) ? metrics : null;
  }
  function panelBounds(containerW, metrics) {
    return { min: metrics.min, max: Math.max(metrics.min, containerW - metrics.flow - metrics.divider) };
  }
  function applyPanelWidth(pg) {
    var page = pg || (function () { var r = $('page-root'); return r && r.querySelector('.chat-page.has-panel'); })();
    if (!page) { return; }
    if (window.innerWidth <= 1100) { page.style.removeProperty('--panel-w'); return; }
    var metrics = workbenchMetrics(); if (!metrics) { return; }
    var b = panelBounds(page.clientWidth, metrics);
    var requested = UI.panelW > 0 ? UI.panelW : metrics.preferred;
    var actual = Math.min(b.max, Math.max(b.min, Math.round(requested)));
    page.style.setProperty('--panel-w', actual + 'px');
    var handle = page.querySelector('[data-action="panel-split"]');
    if (handle) {
      handle.setAttribute('aria-valuemin', b.min); handle.setAttribute('aria-valuemax', b.max);
      handle.setAttribute('aria-valuenow', actual); handle.setAttribute('aria-valuetext', '工作台宽度 ' + actual + ' 像素');
    }
  }
  function resetPanelWidth(e) {
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle || window.innerWidth <= 1100) { return; }
    UI.panelW = 0; lsSet(LS.panelW, 0); applyPanelWidth(handle.closest('.chat-page.has-panel'));
  }
  function onSplitKeydown(e) {
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle || window.innerWidth <= 1100 || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) { return false; }
    var metrics = workbenchMetrics(); if (!metrics) { return false; }
    var page = handle.closest('.chat-page.has-panel'), bounds = panelBounds(page.clientWidth, metrics);
    var current = Number(handle.getAttribute('aria-valuenow')) || metrics.preferred;
    var requested = e.key === 'Home' ? bounds.min : e.key === 'End' ? bounds.max
      : current + (e.key === 'ArrowLeft' ? metrics.step : -metrics.step);
    e.preventDefault(); UI.panelW = Math.min(bounds.max, Math.max(bounds.min, requested));
    lsSet(LS.panelW, UI.panelW); applyPanelWidth(page); return true;
  }
  function onSplitPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) { return; }
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle) { return; }
    var first = handle.closest('.chat-page.has-panel');
    if (!first || window.innerWidth <= 1100) { return; }
    var metrics = workbenchMetrics(); if (!metrics) { return; }
    e.preventDefault();
    var rect = first.getBoundingClientRect();
    var bounds = panelBounds(rect.width, metrics), previous = UI.panelW, moved = false;
    handle.classList.add('is-dragging');
    document.body.classList.add('is-resizing-panel');
    function move(ev) {
      /* 执行流动画期间可能整页重绘，每次取当前页面节点，避免拖到已脱离 DOM 的旧节点 */
      var cur = $('page-root').querySelector('.chat-page.has-panel') || first;
      var w = rect.right - ev.clientX - metrics.divider;
      UI.panelW = Math.min(bounds.max, Math.max(bounds.min, Math.round(w)));
      moved = true;
      cur.style.setProperty('--panel-w', UI.panelW + 'px');
    }
    function up(event) {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      handle.classList.remove('is-dragging');
      document.body.classList.remove('is-resizing-panel');
      if (event.type === 'pointercancel') { UI.panelW = previous; }
      else if (moved) { lsSet(LS.panelW, UI.panelW); }
      applyPanelWidth();
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }

  function movePageTabIndicator(bar, selected, animate) {
    if (!bar) { return; }
    var track = bar.querySelector('.tabbar-track');
    if (!track) { return; }
    selected = selected || track.querySelector('.tab.active');
    var slider = track.querySelector('.tabbar-slider');
    if (!selected || !slider) { return; }
    var itemRect = selected.getBoundingClientRect(), trackRect = track.getBoundingClientRect();
    if (!(itemRect.width > 0)) { return; }
    var left = itemRect.left - trackRect.left + track.scrollLeft;
    slider.classList.toggle('is-instant', !animate);
    slider.style.transform = 'translateX(' + left + 'px) scaleX(' + itemRect.width + ')';
    track.classList.toggle('is-ready', true);
  }

  let page;
  let observer;
  let pendingFrame = 0;
  // Adapted from REE's updateFlowDockPad/setupDockPad to the central chat,
  // which can also contain a demo guide and a separate subagent conversation.
  function updateFlowDockPad() {
    const main = page?.querySelector('.conversation-main');
    const flow = main?.querySelector('.chat-flow');
    const composer = main?.querySelector('.composer');
    if (!flow || !composer) return;
    const atBottom = flow.scrollHeight - flow.scrollTop - flow.clientHeight <= 2;
    const padding = window.innerWidth <= 1100 ? 18 : composer.offsetHeight + 16;
    if (flow.style.paddingBottom === padding + 'px') return;
    flow.style.paddingBottom = padding + 'px';
    if (atBottom) flow.scrollTop = flow.scrollHeight;
  }
  function paintTabbar(bar, selected, animate = false) {
    selected = selected || bar?.querySelector('.tab.active');
    if (!selected || !bar.getBoundingClientRect().width) return;
    // Reveal the full label inside its track without scrolling the conversation.
    const track = selected.parentElement;
    const left = selected.offsetLeft;
    if (left < track.scrollLeft) track.scrollLeft = left;
    else if (left + selected.offsetWidth > track.scrollLeft + track.clientWidth) track.scrollLeft = left + selected.offsetWidth - track.clientWidth;
    movePageTabIndicator(bar, selected, animate);
  }
  function paintTabs(animate = false) {
    if (!page) return;
    const bar = page.querySelector('.workbench-tabs.wp-tabs.tabbar-continuous');
    paintTabbar(bar, null, animate);
  }
  function refresh() {
    if (!page || !page.getBoundingClientRect().width) return;
    applyPanelWidth(page);
    updateFlowDockPad();
    paintTabs();
  }
  function scheduleRefresh() {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(refresh);
  }
  function mount(host) {
    if (page) return;
    page = host;
    const handle = page.querySelector('.wp-split');
    handle.dataset.action = 'panel-split';
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-controls', 'workbenchShell');
    handle.title = '拖拽或方向键调整，双击恢复默认宽度';
    handle.addEventListener('pointerdown', onSplitPointerDown);
    handle.addEventListener('keydown', onSplitKeydown);
    handle.addEventListener('dblclick', resetPanelWidth);
    window.addEventListener('resize', scheduleRefresh);
    observer = new ResizeObserver(scheduleRefresh);
    observer.observe(page);
    observer.observe(page.querySelector('.workbench-tabs'));
    observer.observe(page.querySelector('.conversation-main'));
    observer.observe(page.querySelector('.conversation-main > .composer'));
    scheduleRefresh();
  }
  window.PVKWorkbenchShell = { mount, refresh, paintTabs, paintTabbar };
})();
