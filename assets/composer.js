/* Product composer: plain text and direct file upload, using REE surface classes. */
(function () {
  'use strict';
  const controllers = new Map();
  function mount(host, options) {
    host.innerHTML = `<div class="composer ${options.mode}"><div class="chat-col"><div class="cmdbox">
      <div class="cmd-input" data-action="task-input" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true"></div>
      <div class="cmd-tools"><div class="attach-wrap"><button type="button" class="attach-btn" aria-label="上传文件"></button></div>
      <span class="cmd-spacer"></span><button type="button" class="btn cmd-send"><svg class="ui-icon icon-default" data-icon="arrow-up" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"></svg></button></div>
      </div></div></div>`;
    const box = host.querySelector('.cmdbox');
    if (options.boxId) box.id = options.boxId;
    const editor = box.querySelector('.cmd-input');
    editor.id = options.inputId;
    box.querySelector('.attach-btn').id = options.attachId;
    const send = box.querySelector('.cmd-send');
    send.id = options.sendId;
    send.setAttribute('aria-label', options.mode === 'is-hero' ? '发送并开始新对话' : '发送');
    send.disabled = true;
    editor.setAttribute('aria-label', options.label);
    editor.setAttribute('data-ph', '描述研究目标、器件设计问题，或输入需要检索的材料知识');
    Object.defineProperty(editor, 'value', {
      get() { return String(editor.innerText || '').replace(/\u00a0/g, ' '); },
      set(value) { editor.textContent = String(value || ''); }
    });
    const parts = () => editor.value ? [{ text: editor.value }] : [];
    function restore(saved) {
      if (Array.isArray(saved)) editor.value = saved.filter(part => part && typeof part.text === 'string' && part.cat !== 'file').map(part => part.text).join('');
    }
    editor.addEventListener('input', () => { if (!editor.value.trim()) editor.replaceChildren(); });
    editor.addEventListener('paste', event => {
      event.preventDefault();
      const text = event.clipboardData?.getData('text/plain');
      if (text) document.execCommand('insertText', false, text);
    });
    controllers.set(editor.id, { editor, parts, restore });
  }
  window.PVKComposer = { get: id => controllers.get(id) };
  mount(document.getElementById('homeForm'), { mode: 'is-hero', inputId: 'homeInput', attachId: 'homeAttachBtn', sendId: 'homeSendBtn', label: '描述你的研究需求' });
  mount(document.querySelector('.composer-wrap'), { mode: 'is-dock', boxId: 'composer', inputId: 'chatInput', attachId: 'attachBtn', sendId: 'sendBtn', label: '主对话输入框' });
})();
