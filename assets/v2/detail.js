(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const stars = [[5,15,.9,.35],[12,44,1,.28],[19,9,.7,.3],[23,73,.9,.24],[31,21,1.1,.34],[36,88,.7,.25],[42,7,.8,.3],[48,62,.7,.23],[53,19,.9,.3],[58,82,.8,.2],[63,42,1,.3],[69,13,.7,.27],[74,73,1,.25],[80,48,.7,.28],[87,85,.8,.27],[92,37,1,.35],[96,64,.7,.3],[7,91,.7,.25]];
  for (const [x,y,size,opacity] of stars) {
    const star = document.createElement('span');
    star.className = 'distant-star';
    star.style.cssText = `left:${x}%;top:${y}%;width:${size}px;height:${size}px;opacity:${opacity}`;
    $('.distant-stars').append(star);
  }
  const links = [...document.querySelectorAll('.matrix-nav a')];
  const sections = links.map(link => $(link.hash));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0, target = null;
  function update() {
    pending = 0;
    const marker = $('.matrix-header').getBoundingClientRect().bottom + 40;
    let id = sections[0].id;
    for (const section of sections) if (section.getBoundingClientRect().top <= marker) id = section.id;
    if (scrollY >= document.documentElement.scrollHeight - innerHeight - 2) id = sections.at(-1).id;
    if (target) id = $("#"+target)?.closest('main > section')?.id || target;
    for (const link of links) {
      const current = link.hash === '#'+id;
      link.classList.toggle('is-current',current);
      if (current) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
    }

  }
  function schedule() { if (!pending) pending = requestAnimationFrame(update); }
  function release() { target = null; schedule(); }
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click',event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = $(link.hash);
    if (!section) return;
    event.preventDefault();
    target = section.id;
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    section.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    schedule();
  }));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',release);
  window.addEventListener('wheel',release,{passive:true});
  window.addEventListener('touchstart',release,{passive:true});
  window.addEventListener('pointerdown',release,{passive:true});
  window.addEventListener('keydown',event => { if (['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)) release(); });
  window.addEventListener('hashchange',release);
  const observer = new ResizeObserver(schedule);
  sections.forEach(section => observer.observe(section));
  schedule();
})();
