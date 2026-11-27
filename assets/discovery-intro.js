(function () {
  'use strict';
  const root = document.getElementById('discoveryIntro');
  const workspace = document.querySelector('#page-root > .view-container');
  if (!root || !workspace) return;
  const stage = root.querySelector('#intro-home-v2');
  const main = root.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false, frame = 0, currentPage = null;
  let scrollRestoration = history.scrollRestoration;
  let turning = false, targetPage = null, lastWheel = -Infinity, wheelDelta = 0, wheelReady = true, wheelDirection = 0;
  const pageTop = page => page === 'home' ? workspace.getBoundingClientRect().top + scrollY : 0;
  function selectPage(page) {
    if (currentPage === page) return;
    currentPage = page;
    if (page === 'v2') window.PVKHomeV2?.prepare();
    else window.PVKHomeV2?.restore();
    window.PVKHomeV2?.setVisible(page === 'v2');
    const hash = page === 'v2' ? '#home-v2' : '#home';
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash); } catch (_) { /* Scrolling still works without History API. */ }
    }
  }
  function render() {
    frame = 0;
    if (!active) return;
    if (turning) {
      if (Math.abs(scrollY - pageTop(targetPage)) > 1) return;
      turning = false;
    }
    // Keep both homepages mounted for one-gesture switching in either direction.
    selectPage(workspace.getBoundingClientRect().top <= innerHeight / 2 ? 'home' : 'v2');
    targetPage = currentPage;
    window.PVKHomeV2?.setVisible(currentPage === 'v2');
  }
  function schedule() { if (active && !frame) frame = requestAnimationFrame(render); }
  function measure() {
    if (!active) return;
    window.scrollTo({ top: pageTop(targetPage || currentPage), behavior: 'instant' });
    turning = false;
    window.PVKHomeV2?.measure();
    schedule();
  }
  function turnTo(page, { keyboard = false } = {}) {
    if (!active || page === (turning ? targetPage : currentPage)) return;
    targetPage = page;
    selectPage(page);
    turning = true;
    window.PVKHomeV2?.setVisible(false);
    window.scrollTo({ top: pageTop(page), behavior: reduced.matches || keyboard ? 'instant' : 'smooth' });
    render();
  }
  function canScrollWithin(target, delta) {
    for (let node = target instanceof Element ? target : null; node && main.contains(node); node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)
        && (delta > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 1)) return true;
    }
    return false;
  }
  function onWheel(event) {
    if (!active || !main.contains(event.target) || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (!turning && canScrollWithin(event.target, event.deltaY)) return;
    event.preventDefault();
    // The composer only scrolls its own content; it never turns the homepage.
    if (event.target.closest('#homeForm')) return;
    const now = performance.now(), direction = Math.sign(event.deltaY);
    if (now - lastWheel > 180 || direction !== wheelDirection) { wheelReady = true; wheelDelta = 0; }
    lastWheel = now;
    wheelDirection = direction;
    if (turning || !wheelReady) return;
    wheelDelta += event.deltaY * (event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(wheelDelta) < 10) return;
    wheelReady = false;
    turnTo(direction > 0 ? 'home' : 'v2');
  }
  function onKey(event) {
    if (!active || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey
      || event.target.closest('input, textarea, select, button, a, [role="tab"], [contenteditable="true"], [role="dialog"]')) return;
    const delta = ['ArrowDown', 'PageDown'].includes(event.key) || event.key === ' ' && !event.shiftKey ? 1
      : ['ArrowUp', 'PageUp'].includes(event.key) || event.key === ' ' && event.shiftKey ? -1 : 0;
    const page = event.key === 'Home' ? 'v2' : ['End', 'Escape'].includes(event.key) ? 'home' : delta ? delta > 0 ? 'home' : 'v2' : null;
    if (!page || delta && canScrollWithin(event.target, delta)) return;
    event.preventDefault();
    if (!event.repeat) turnTo(page, { keyboard: true });
  }
  const resize = new ResizeObserver(measure);
  function hide() {
    if (active) history.scrollRestoration = scrollRestoration;
    active = false;
    currentPage = targetPage = null;
    turning = false;
    window.PVKHomeV2?.setVisible(false);
    window.PVKHomeV2?.restore();
    cancelAnimationFrame(frame);
    frame = 0;
    root.hidden = true;
    document.body.classList.remove('intro-showcase');
    document.documentElement.classList.remove('home-paging');
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    window.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('keydown', onKey);
    resize.disconnect();
  }
  function show({ page = 'v2' } = {}) {
    hide();
    active = true;
    scrollRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    root.hidden = false;
    document.body.classList.add('intro-showcase');
    document.documentElement.classList.add('home-paging');
    lastWheel = -Infinity;
    wheelDelta = 0;
    wheelReady = true;
    wheelDirection = 0;
    // Keep the requested route while resize/scroll-snap layout catches up.
    // Otherwise the first render can replace #home with the previous V2 position.
    targetPage = page;
    turning = true;
    selectPage(page);
    const top = pageTop(page);
    window.scrollTo({ top, behavior: 'instant' });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKey);
    resize.observe(stage);
    render();
  }
  reduced.addEventListener('change', () => {
    if (active && turning && reduced.matches) {
      window.scrollTo({ top: pageTop(targetPage), behavior: 'instant' });
      render();
    }
  });
  document.addEventListener('visibilitychange', schedule);
  document.fonts.ready.then(measure);
  window.PVKIntro = { show, hide };
})();
