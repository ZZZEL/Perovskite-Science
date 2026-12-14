(() => {
  const toggle = document.querySelector('.language-switch');
  if (!toggle) return;

  // Credits are bilingual. Change the navigation in place so the roll stays put.
  if (toggle.hasAttribute('data-nav-only')) {
    const header = toggle.closest('.masthead');
    const nav = header.querySelector('.main-nav');
    const brand = header.querySelector('.wordmark');
    const skip = document.querySelector('.skip');
    const label = toggle.querySelector('span');
    const links = [...nav.querySelectorAll('a')].map(link => ({
      link, zh: link.textContent, hash: link.hash
    }));
    const zhHome = brand.getAttribute('aria-label');
    const zhSkip = skip.textContent;

    function renderNavigation(url) {
      const english = url.searchParams.get('lang') === 'en';
      const home = english ? '../en/index.html' : '../index.html';
      header.lang = skip.lang = english ? 'en' : 'zh-CN';
      skip.textContent = english ? 'Skip to main content' : zhSkip;
      brand.href = home;
      brand.setAttribute('aria-label', english ? 'Intern HelioFoundry home' : zhHome);
      nav.setAttribute('aria-label', english ? 'Main navigation' : '主导航');
      for (const { link, zh, hash } of links) {
        link.textContent = english ? link.dataset.en : zh;
        link.href = link.hasAttribute('aria-current') ? (english ? 'index.html?lang=en' : 'index.html') : home + hash;
      }
      const alternate = new URL(url);
      if (english) alternate.searchParams.delete('lang');
      else alternate.searchParams.set('lang', 'en');
      toggle.href = alternate.href;
      toggle.hreflang = label.lang = english ? 'zh-CN' : 'en';
      label.textContent = english ? '中文' : 'EN';
      toggle.title = english ? 'Switch navigation to Chinese' : '切换为英文导航';
      toggle.setAttribute('aria-label', toggle.title);
    }

    toggle.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const next = new URL(toggle.href);
      next.hash = location.hash;
      renderNavigation(next);
      // Some browsers restrict history changes for local files.
      try { history.replaceState(history.state, '', next.href); }
      catch (error) { if (error.name !== 'SecurityError') throw error; }
    });
    renderNavigation(new URL(location.href));
    return;
  }

  // Use the same section as the active navigation item, even after manual scrolling.
  const nav = document.querySelector('.main-nav');
  const home = nav.querySelector('a[href^="#"]');
  function syncSection() {
    const current = home && nav.querySelector('[aria-current]');
    const hash = current ? (current === home ? '' : current.hash) : location.hash;
    toggle.hash = hash && document.getElementById(hash.slice(1)) ? hash : '';
  }
  if (home) {
    const observer = new MutationObserver(syncSection);
    observer.observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
  }
  window.addEventListener('pageshow', syncSection);
  window.addEventListener('hashchange', syncSection);
  syncSection();
})();
