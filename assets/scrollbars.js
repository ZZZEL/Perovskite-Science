(function () {
  'use strict';
  // Capture also covers non-bubbling scroll events on dynamically created
  // previews, file strips and dialogs; no per-component listeners are needed.
  const timers = new WeakMap();
  document.addEventListener('scroll', (event) => {
    const scroller = event.target === document ? document.scrollingElement : event.target;
    if (!(scroller instanceof Element)) return;
    scroller.classList.add('is-scrolling');
    clearTimeout(timers.get(scroller));
    timers.set(scroller, setTimeout(() => {
      scroller.classList.remove('is-scrolling');
      timers.delete(scroller);
    }, 700));
  }, { capture: true, passive: true });
})();
