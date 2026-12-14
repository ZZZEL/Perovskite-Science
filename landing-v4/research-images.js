(() => {
  const viewer = document.createElement('dialog');
  if (typeof viewer.showModal !== 'function') return;

  const english = document.documentElement.lang === 'en';
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-label', english ? 'Enlarged image' : '图片大图');
  viewer.innerHTML = `
    <header>
      <button type="button" autofocus>${english ? 'Close' : '关闭'}</button>
    </header>
    <figure>
      <a class="image-original print-mat" target="_blank" rel="noopener noreferrer" aria-label="${english ? 'Open full-size image in a new tab' : '在新标签页查看原尺寸图片'}"><img alt=""></a>
      <figcaption></figcaption>
    </figure>`;
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  const original = viewer.querySelector('a');

  document.addEventListener('click', event => {
    const link = event.target.closest('a.figure-link');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!viewer.isConnected) document.body.append(viewer);
    image.src = original.href = link.href;
    image.alt = link.querySelector('img').alt;
    caption.textContent = link.closest('figure').querySelector('figcaption')?.textContent.trim() || '';
    caption.hidden = !caption.textContent;
    viewer.showModal();
  });

  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
})();
