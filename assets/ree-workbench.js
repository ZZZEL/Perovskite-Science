(function () {
  'use strict';
  // Reused from REE-Science/assets/app.js: workbenchMetrics through
  // onSplitPointerDown, and movePageTabIndicator. Keep geometry in shared tokens.
  // Adapter differences: PVK storage key, existing shell IDs and lifecycle hooks.
  const LS = { panelW: 'pvk.workbench.width.v1' };
  const UI = { panelW: 0, heldW: 0 };
  let columns;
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
    var metrics = { preferred: px('width-default'), min: px('width-min'), agentMin: parseFloat(css.getPropertyValue('--pvk-agent-width-min')), flow: px('flow-min'), divider: px('divider-width'), step: px('resize-step') };
    return Object.keys(metrics).every(function (key) { return Number.isFinite(metrics[key]) && metrics[key] > 0; }) ? metrics : null;
  }
  const clamp = (value, bounds) => Math.min(bounds.max, Math.max(bounds.min, value));
  function rightBounds(width, dividers) {
    const usable = Math.max(0, width - dividers);
    return { min: usable / 5, max: usable * 4 / 5 };
  }
  function boundsBeside(other, total, minimum) {
    // Each right-hand pane occupies 3/8–5/8 of their combined width.
    return { min: Math.max(minimum, other * 3 / 5, total.min - other), max: Math.min(other * 5 / 3, total.max - other) };
  }
  function resultResizeBounds(result, agent, total, metrics) {
    const independent = boundsBeside(agent, total, metrics.min);
    const shared = { min: Math.max(metrics.min, total.max * 3 / 8), max: Math.min(total.max - metrics.agentMin, total.max * 5 / 8) };
    if (result + agent >= total.max - 0.001) return shared;
    // A continuous drag can reach the outer limit, then redistribute inside it.
    return { min: independent.min, max: total.max - agent <= independent.max + 0.001 ? shared.max : independent.max };
  }
  function requestedPanelWidth(metrics) {
    return UI.heldW || (UI.panelW > 0 ? UI.panelW : metrics.preferred);
  }
  function resolveWidths(host, { expanded = false, rightVisible = true, agentPreferred = 320, minimumWidth = 0, resized = null } = {}) {
    const metrics = workbenchMetrics();
    const resultPreferred = requestedPanelWidth(metrics);
    const dividers = metrics.divider * (Number(expanded) + Number(rightVisible));
    // Absolute content floors take precedence over old saved pixel preferences.
    // Reserve a scrollable canvas only when the proportional limits cannot fit.
    const rightMinimum = (rightVisible ? metrics.min : 0) + (expanded ? metrics.agentMin : 0);
    const canvasMinimum = Math.max(minimumWidth, rightMinimum / 0.8 + dividers);
    const canvasWidth = expanded || rightVisible ? Math.max(host.clientWidth, canvasMinimum) : host.clientWidth;
    const total = rightBounds(canvasWidth, dividers);
    if (!expanded && rightVisible) total.min = Math.max(total.min, metrics.min);
    if (expanded && !rightVisible) total.min = Math.max(total.min, metrics.agentMin);
    const key = [canvasWidth, expanded, rightVisible, metrics.min].join(':');
    let result, agent;
    if (columns?.key === key) {
      ({ result, agent } = columns);
      // Preserve the other pane, except for an internal resize at the outer
      // maximum: transfer width between right panes with their left edge fixed.
      if (expanded && (resized === 'agent' || agentPreferred !== columns.agentPreferred)) {
        agent = clamp(agentPreferred, rightVisible ? boundsBeside(result, total, metrics.agentMin) : total);
      } else if (rightVisible && (resized === 'result' || resultPreferred !== columns.resultPreferred)) {
        const independent = expanded ? boundsBeside(agent, total, metrics.min) : total;
        const atMaximum = result + agent >= total.max - 0.001;
        const reachesMaximum = resultPreferred >= total.max - agent && total.max - agent <= independent.max + 0.001;
        if (expanded && resized === 'result' && (atMaximum || reachesMaximum)) {
          result = clamp(resultPreferred, { min: Math.max(metrics.min, total.max * 3 / 8), max: Math.min(total.max - metrics.agentMin, total.max * 5 / 8) });
          agent = total.max - result;
        } else result = clamp(resultPreferred, independent);
      }
    } else if (expanded && rightVisible) {
      // Viewport/visibility changes may constrain both widths. Keep preferences
      // intact so a wider viewport restores the user's requested sizes.
      result = clamp(resultPreferred, { min: Math.max(metrics.min, total.min * 3 / 8), max: Math.min(total.max - metrics.agentMin, total.max * 5 / 8) });
      agent = clamp(agentPreferred, boundsBeside(result, total, metrics.agentMin));
    } else {
      result = rightVisible ? clamp(resultPreferred, total) : 0;
      agent = expanded ? clamp(agentPreferred, total) : 0;
    }
    const resultBounds = expanded && rightVisible ? resultResizeBounds(result, agent, total, metrics) : total;
    const agentBounds = expanded && rightVisible ? boundsBeside(result, total, metrics.agentMin) : total;
    columns = { key, result, agent, flowMin: expanded || rightVisible ? Math.max(0, canvasMinimum - dividers - result - agent) : 0, resultBounds, agentBounds, resultPreferred, agentPreferred };
    if (rightVisible) host.style.setProperty('--panel-w', result + 'px');
    const handle = host.querySelector('[data-action="panel-split"]');
    if (handle) {
      handle.setAttribute('aria-valuemin', resultBounds.min);
      handle.setAttribute('aria-valuemax', resultBounds.max);
      handle.setAttribute('aria-valuenow', result);
      handle.setAttribute('aria-valuetext', '工作台宽度 ' + Math.round(result) + ' 像素');
    }
    return columns;
  }
  function panelBounds(page) {
    applyPanelWidth(page);
    const handle = page.querySelector('[data-action="panel-split"]');
    return { min: Number(handle.getAttribute('aria-valuemin')), max: Number(handle.getAttribute('aria-valuemax')) };
  }
  function applyPanelWidth(pg, resized = null) {
    var page = pg || (function () { var r = $('page-root'); return r && r.querySelector('.chat-page.has-panel'); })();
    if (!page) { return; }
    if (window.innerWidth <= 1100 && !page.classList.contains('has-agent-layout')) { page.style.removeProperty('--panel-w'); return; }
    if (page.classList.contains('has-agent-layout')) window.PVKSubagents.refreshLayout({ resized });
    else resolveWidths(page, { resized });
  }
  function savePanelResize(previousAgent) {
    if (columns && Math.abs(columns.agent - previousAgent) > 0.001) {
      window.PVKSubagents.setWidthPreference(columns.agent);
      columns.agentPreferred = columns.agent;
    }
    if (columns && UI.panelW > 0) {
      UI.panelW = columns.result;
      columns.resultPreferred = UI.panelW;
    }
    lsSet(LS.panelW, UI.panelW);
  }
  function resetPanelWidth(e) {
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle || window.innerWidth <= 1100 && !handle.closest('.has-agent-layout')) { return; }
    const page = handle.closest('.chat-page.has-panel');
    panelBounds(page);
    const previousAgent = columns?.agent;
    UI.heldW = 0; UI.panelW = 0; applyPanelWidth(page, 'result'); savePanelResize(previousAgent);
  }
  function onSplitKeydown(e) {
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle || window.innerWidth <= 1100 && !handle.closest('.has-agent-layout') || ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'].indexOf(e.key) < 0) { return false; }
    if (e.key === 'Enter') { e.preventDefault(); resetPanelWidth(e); return true; }
    var metrics = workbenchMetrics(); if (!metrics) { return false; }
    var page = handle.closest('.chat-page.has-panel'), bounds = panelBounds(page);
    const previousAgent = columns?.agent;
    var current = Number(handle.getAttribute('aria-valuenow')) || metrics.preferred;
    var requested = e.key === 'Home' ? bounds.min : e.key === 'End' ? bounds.max
      : current + (e.key === 'ArrowLeft' ? metrics.step : -metrics.step);
    e.preventDefault(); UI.heldW = 0; UI.panelW = Math.min(bounds.max, Math.max(bounds.min, requested));
    applyPanelWidth(page, 'result'); savePanelResize(previousAgent); return true;
  }
  function onSplitPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) { return; }
    var handle = closestEl(e.target, '[data-action="panel-split"]');
    if (!handle) { return; }
    var first = handle.closest('.chat-page.has-panel');
    if (!first || window.innerWidth <= 1100 && !first.classList.contains('has-agent-layout')) { return; }
    var metrics = workbenchMetrics(); if (!metrics) { return; }
    e.preventDefault();
    var bounds = panelBounds(first), previous = UI.panelW, previousHeld = UI.heldW, previousColumns = columns, moved = false;
    var startX = e.clientX, startWidth = Number(handle.getAttribute('aria-valuenow'));
    handle.classList.add('is-dragging');
    document.body.classList.add('is-resizing-panel');
    function move(ev) {
      /* 执行流动画期间可能整页重绘，每次取当前页面节点，避免拖到已脱离 DOM 的旧节点 */
      var cur = $('page-root').querySelector('.chat-page.has-panel') || first;
      var w = startWidth + startX - ev.clientX;
      UI.panelW = Math.min(bounds.max, Math.max(bounds.min, Math.round(w)));
      UI.heldW = 0;
      moved = true;
      applyPanelWidth(cur, 'result');
    }
    function up(event) {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', cancel, true);
      handle.classList.remove('is-dragging');
      document.body.classList.remove('is-resizing-panel');
      if (event.type === 'pointercancel' || event.key === 'Escape') { UI.panelW = previous; UI.heldW = previousHeld; columns = previousColumns; }
      else if (moved) { savePanelResize(previousColumns?.agent); }
      applyPanelWidth();
    }
    function cancel(event) { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); up(event); } }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    document.addEventListener('keydown', cancel, true);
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
  const tabPositions = new WeakMap();
  // Adapted from REE's updateFlowDockPad/setupDockPad to the central chat,
  // which can also contain a demo guide and a separate subagent conversation.
  function updateFlowDockPad() {
    const main = page?.querySelector('.conversation-main');
    const flow = main?.querySelector('.chat-flow');
    const composer = main?.querySelector('.composer');
    if (!flow || !composer) return;
    const atBottom = flow.scrollHeight - flow.scrollTop - flow.clientHeight <= 2;
    const padding = window.innerWidth <= 1100 && !page.classList.contains('has-agent-layout') ? 18 : composer.offsetHeight + 16;
    if (flow.style.paddingBottom === padding + 'px') return;
    flow.style.paddingBottom = padding + 'px';
    if (atBottom) flow.scrollTop = flow.scrollHeight;
  }
  function paintTabbar(bar, selected, animate = false) {
    selected = selected || bar?.querySelector('.tab.active');
    if (!bar || !selected || !bar.getBoundingClientRect().width) return;
    // Reveal the full label inside its track without scrolling the conversation.
    const track = selected.closest('.workbench-navigation') || selected.closest('.tabbar-track');
    const item = selected.closest('.workbench-tab-item') || selected;
    if (!track) return;
    const bounds = track.getBoundingClientRect(), rect = item.getBoundingClientRect();
    const left = Math.round(rect.left - bounds.left + track.scrollLeft);
    const previous = tabPositions.get(bar);
    // Routine progress refreshes must not undo a user's manual scroll. Reveal
    // again only for a selection or geometry change (including a closed tab).
    if (animate || !previous || previous.selected !== selected || previous.left !== left || previous.width !== track.clientWidth || previous.itemWidth !== item.offsetWidth) {
      if (rect.left < bounds.left) track.scrollLeft += rect.left - bounds.left;
      else if (rect.right > bounds.left + track.clientWidth) track.scrollLeft += rect.right - bounds.left - track.clientWidth;
      tabPositions.set(bar, { selected, left, width: track.clientWidth, itemWidth: item.offsetWidth });
    }
    movePageTabIndicator(bar, selected, animate);
  }
  function paintTabs(animate = false) {
    if (!page) return;
    const bar = page.querySelector('.workbench-tabs.wp-tabs.tabbar-continuous');
    paintTabbar(bar, null, animate);
  }
  function syncPreviewHeader() {
    const pane = page?.querySelector('#workbenchPane');
    if (!pane) return;
    const panel = pane.querySelector(':scope > [data-workbench-panel].active');
    // Keep the original controls with their panel, but mount the selected
    // toolbar as a sibling of the padded, independently scrolling content.
    const header = panel && (panel.previewHeader ||= panel.querySelector(':scope > .report-preview-header'));
    const previous = pane.parentElement.querySelector(':scope > .report-preview-header');
    if (previous && previous !== header) previous.remove();
    if (!header) return;
    if (panel.dataset.reportSession) header.dataset.reportSession = panel.dataset.reportSession;
    if (header.nextElementSibling !== pane) pane.before(header);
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
    window.addEventListener('resize', () => { UI.heldW = 0; scheduleRefresh(); });
    observer = new ResizeObserver(scheduleRefresh);
    observer.observe(page);
    observer.observe(page.querySelector('.workbench-tabs'));
    observer.observe(page.querySelector('.conversation-main'));
    observer.observe(page.querySelector('.conversation-main > .composer'));
    scheduleRefresh();
  }
  function preserveWidth() {
    const shell = $('workbenchShell');
    if (shell?.getBoundingClientRect().width && !shell.closest('[hidden]')) {
      UI.heldW = shell.getBoundingClientRect().width;
      if (columns) columns.resultPreferred = UI.heldW;
    }
  }
  function captureWidths() {
    const snapshot = columns;
    return () => { columns = snapshot; };
  }
  window.PVKWorkbenchShell = { mount, refresh, paintTabs, paintTabbar, syncPreviewHeader, preserveWidth, resolveWidths, captureWidths };
})();
