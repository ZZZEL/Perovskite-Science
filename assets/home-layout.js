(function () {
  'use strict';
  const hero = document.querySelector('.view-home .hero');
  const brand = hero.querySelector('.hero-brand');
  const partners = brand.querySelector('.hero-partners');
  const logos = [...partners.querySelectorAll('img')];
  let frame = 0;
  function measure() {
    frame = 0;
    if (!hero.getClientRects().length) return;
    if (logos.every(logo => logo.naturalWidth && logo.naturalHeight)) {
      // Fit the visible artwork, excluding transparent padding in the source PNG.
      const bounds = logos.map(logo => logo.dataset.visibleBounds
        ? logo.dataset.visibleBounds.split(' ').map(Number)
        : [0, 0, logo.naturalWidth, logo.naturalHeight]);
      const ratios = bounds.map(([, , width, height]) => width / height);
      const divider = partners.querySelector('.hero-partner-divider').getBoundingClientRect().width;
      const styleGap = getComputedStyle(partners).columnGap;
      const gap = styleGap.endsWith('%') ? partners.clientWidth * parseFloat(styleGap) / 100 : parseFloat(styleGap);
      const height = Math.min(80, (partners.clientWidth - divider - gap * 2) / ratios.reduce((sum, ratio) => sum + ratio, 0));
      logos.forEach((logo, index) => {
        const [left, top, visibleWidth, visibleHeight] = bounds[index];
        const scale = height / visibleHeight;
        const frame = logo.parentElement;
        frame.style.width = `${visibleWidth * scale}px`;
        frame.style.height = `${height}px`;
        logo.style.width = `${logo.naturalWidth * scale}px`;
        logo.style.height = `${logo.naturalHeight * scale}px`;
        logo.style.transform = `translate(${-left * scale}px, ${-top * scale}px)`;
      });
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(measure); }
  const resize = new ResizeObserver(schedule);
  [hero, partners].forEach(node => resize.observe(node));
  logos.forEach(logo => logo.addEventListener('load', schedule));
  window.addEventListener('resize', schedule, { passive: true });
  document.fonts.ready.then(schedule);
  measure();
})();
