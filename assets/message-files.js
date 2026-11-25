(function () {
  'use strict';
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const allowed = (name) => /\.(pdf|docx?|xlsx?)$/i.test(name || '');
  const format = (name) => String(name).split('.').pop().toUpperCase();
  const get = (name) => window.PVKDemoFiles?.[name];
  const blobs = new Map();
  const icon = (name) => window.REEVisuals.fileTypeIcon(format(name), './assets/');
  function card(name, nameHTML, options = {}) {
    if (!allowed(name)) return '';
    const remove = ['home', 'chat'].includes(options.remove)
      ? `<button type="button" class="icon-btn small file-card-remove" data-remove-${options.remove}-file="${escape(name)}" aria-label="移除 ${escape(name)}" title="移除附件">${window.REEVisuals.icon('close')}</button>` : '';
    const preview = options.preview ? ' data-file-card-preview tabindex="0"' : '';
    return `<section class="kb-mf case-file" role="listitem" aria-label="${escape(name)}"${preview}><span class="kb-mf-fmt" aria-hidden="true">${icon(name)}</span>${nameHTML}<span class="kb-mf-size">${escape(format(name))}</span>${remove}</section>`;
  }
  function blob(name) {
    if (blobs.has(name)) return blobs.get(name);
    const file = get(name);
    if (!file) return null;
    const content = new Blob([Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0))], { type: file.mime });
    blobs.set(name, content);
    return content;
  }
  function download(name) {
    const content = blob(name);
    if (!content) return false;
    const url = URL.createObjectURL(content), anchor = document.createElement('a');
    anchor.href = url; anchor.download = name; document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  window.PVKFiles = { allowed, format, get, icon, card, blob, download };
})();
