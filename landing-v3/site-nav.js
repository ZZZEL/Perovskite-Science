(() => {
  const header = document.querySelector('.masthead');
  const localLinks = [...header.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = localLinks.map(link => document.getElementById(link.hash.slice(1)));

  function update() {
    const height = header.offsetHeight;
    header.classList.toggle('is-scrolled', window.scrollY > height / 2);
    if (!localLinks.length) return;

    let active = 0;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= height + 50) active = i;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      active = sections.length - 1;
    }
    localLinks.forEach((link, i) => {
      if (active === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  update();
})();
