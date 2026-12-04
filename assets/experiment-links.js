(function () {
  'use strict';
  // Historical research messages keep a link; execution belongs to the standalone app.
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.PVKExperimentLinks = {
    card(id) { return `<p><a class="btn btn-ghost btn-sm" href="./experiments.html#experiments/${escape(encodeURIComponent(id))}/config">在实验平台查看任务</a></p>`; }
  };
})();
