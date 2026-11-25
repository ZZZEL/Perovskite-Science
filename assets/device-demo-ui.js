(function () {
  'use strict';
  const demo = window.PVKDeviceDemo;
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const applies = (session) => session?.caseStudy && window.PVKDemoCases.forSession(session).id === 'stability';
  const documents = (session) => !session?.caseStudy ? [] : applies(session) ? demo.documents : window.PVKDemoCases.forSession(session).documents || [];
  const reportSizes = new Map();
  const reportSize = (version) => {
    if (!reportSizes.has(version)) {
      const bytes = window.PVKFiles.blob(`器件设计报告-v${version}.pdf`)?.size || 0;
      reportSizes.set(version, bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
    }
    return reportSizes.get(version);
  };
  const reportCard = (cursor) => {
    const report = demo.report(cursor);
    return window.PVKFiles.card(`器件设计报告-v${report.version}.pdf`, `<button type="button" class="kb-mf-open device-demo-file" data-device-report="${report.cursor}" title="预览 ${escape(report.name)}"><span class="kb-mf-name">器件设计报告-v${report.version}.pdf</span></button>`, { preview: true });
  };
  function messageOutputs(session, turn) {
    if (!session.caseStudy || applies(session) || !Number.isInteger(turn)) return [];
    const data = window.PVKDemoCases.forSession(session).workbench(turn);
    const matrices = (data.interfaces || []).flatMap((object) => object.artifacts || [])
      .filter((artifact) => artifact.kind === 'experiment-plan' && artifact.source?.step === turn)
      .map((artifact) => ({ ...artifact, filename: artifact.filename || `${artifact.title}.xlsx`, content: artifact.content ?? JSON.stringify({ columns: artifact.columns, rows: artifact.rows }, null, 2) }));
    return [...(data.deliverables || []), ...matrices].map((artifact) => ({ ...artifact, key: `output-${turn}-${artifact.id}`, turn }));
  }
  function availableOutputs(session) {
    const progress = window.PVKConversationFlow.progress(session.id);
    return Array.from({ length: session.caseStudy?.cursor || 0 }, (_, index) => index + 1)
      .filter((turn) => progress?.turn !== turn && (!session.messages || session.messages.some((message) => message.role === 'assistant' && message.step === turn)))
      .flatMap((turn) => messageOutputs(session, turn));
  }
  function outputCard(artifact) {
    return window.PVKFiles.card(artifact.filename, `<button type="button" class="kb-mf-open device-demo-file" data-output-preview="${escape(artifact.key)}" title="预览 ${escape(artifact.filename)}"><span class="kb-mf-name">${escape(artifact.filename)}</span></button>`, { preview: true });
  }
  function outputHTML(artifact) {
    const download = `<button type="button" class="text-btn" data-output-download="${escape(artifact.key)}">下载 ${escape(artifact.filename)}</button>`;
    const table = artifact.columns && artifact.rows ? `<div class="table-region" tabindex="0" role="region" aria-label="${escape(artifact.title)}"><table class="tbl tbl-compact"><thead><tr>${artifact.columns.map((column) => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead><tbody>${artifact.rows.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const text = table || String(artifact.content || '').split(/\n\n+/).map((block) => {
      const heading = block.match(/^(#{1,3}) (.+)$/);
      return heading ? `<h${heading[1].length + 1} class="type-subtitle">${escape(heading[2])}</h${heading[1].length + 1}>` : `<p class="type-body">${window.REEConversation.answer(block)}</p>`;
    }).join('');
    return `<article class="research-document ui-stack"><header class="ui-stack"><h2 class="type-title">${escape(artifact.title)}</h2>${download}</header>${text}</article>`;
  }
  function syncReportTabs(session) {
    const available = applies(session) ? demo.availableReport(session.caseStudy.cursor, window.PVKConversationFlow.progress(session.id)) : 0;
    const outputs = availableOutputs(session);
    const cursors = [...new Set(session.workbench.previewReports || [])].filter((key) =>
      typeof key === 'number' ? applies(session) && demo.reportTurns.includes(key) && key <= available : outputs.some((artifact) => artifact.key === key));
    session.workbench.previewReports = cursors;
    const ids = cursors.map((key) => `report-${key}`);
    document.querySelectorAll('[data-report-preview]').forEach((node) => {
      if (node.dataset.reportSession !== session.id || !ids.includes(node.dataset.reportPreview)) node.remove();
    });
    cursors.forEach((cursor) => {
      const id = `report-${cursor}`;
      if (document.getElementById(`tab-${id}`)) return;
      const artifact = outputs.find((entry) => entry.key === cursor);
      const report = artifact || demo.report(cursor);
      const tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'workbench-tab tab wp-tab';
      tab.id = `tab-${id}`; tab.dataset.workbenchTab = id;
      tab.dataset.reportPreview = id; tab.dataset.reportSession = session.id;
      tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `panel-${id}`);
      tab.setAttribute('aria-selected', 'false'); tab.tabIndex = -1;
      tab.textContent = artifact ? `${artifact.title} · 第${artifact.turn}轮` : `报告 v${report.version}`;
      tab.title = artifact ? artifact.filename : report.name;
      document.querySelector('.workbench-tabs .tabbar-track').insertBefore(tab, document.querySelector('.workbench-tabs .tabbar-slider'));
      const panel = document.createElement('section');
      panel.className = artifact ? 'workbench-panel research-document-panel' : 'workbench-panel device-demo-preview-panel'; panel.id = `panel-${id}`;
      panel.dataset.workbenchPanel = id; panel.dataset.reportPreview = id; panel.dataset.reportSession = session.id;
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id);
      panel.innerHTML = artifact ? outputHTML(artifact) : `<header class="report-preview-header"><span class="report-preview-name" title="${escape(report.name)}">${escape(report.name)}.pdf</span><span class="report-preview-format">PDF · ${reportSize(report.version)}</span><button type="button" class="text-btn" data-report-download="${cursor}" aria-label="下载 ${escape(report.name)}">下载</button></header><iframe class="device-demo-report-preview" title="${escape(report.name)}" sandbox></iframe>`;
      // Adapt only the embedded view; downloaded reports retain their standalone layout.
      const html = artifact ? null : window.PVKDeviceDemoReports?.[report.version];
      if (html) {
        // Sandboxed file:// frames cannot load local stylesheets; resolve shared values in the host.
        const tokens = getComputedStyle(document.documentElement);
        const inset = tokens.getPropertyValue('--workbench-inset');
        const background = tokens.getPropertyValue('--workbench-bg');
        const style = `<style>body{box-sizing:border-box;max-width:none;margin:0;padding:${inset};background:${background}}body>main>h1:first-child{margin-top:0}</style>`;
        panel.querySelector('iframe').srcdoc = html.replace('</head>', `${style}</head>`);
      }
      document.querySelector('#workbenchPane').appendChild(panel);
    });
    return ids;
  }
  function previewReport(cursor) {
    const session = window.PVKWorkbenchContext.get();
    if (!session.caseStudy) return;
    if (!applies(session) || !demo.reportTurns.includes(cursor) || demo.availableReport(session.caseStudy.cursor, window.PVKConversationFlow.progress(session.id)) < cursor) return;
    window.PVKWorkbenchContext.openReportPreview(cursor);
  }
  document.addEventListener('click', (event) => {
    const reportDownload = event.target.closest('[data-report-download]');
    if (reportDownload) {
      const session = window.PVKWorkbenchContext.get();
      const cursor = Number(reportDownload.dataset.reportDownload);
      if (!applies(session) || reportDownload.closest('[data-report-session]')?.dataset.reportSession !== session.id || !demo.reportTurns.includes(cursor) || cursor > demo.availableReport(session.caseStudy.cursor, window.PVKConversationFlow.progress(session.id))) return;
      const report = demo.report(cursor);
      window.PVKFiles.download(`器件设计报告-v${report.version}.pdf`);
      return;
    }
    const output = event.target.closest('[data-output-preview], [data-output-download]');
    if (output) {
      const session = window.PVKWorkbenchContext.get();
      const artifact = availableOutputs(session).find((entry) => entry.key === (output.dataset.outputPreview || output.dataset.outputDownload));
      if (!artifact) return;
      if (output.dataset.outputPreview) { window.PVKWorkbenchContext.openReportPreview(artifact.key); return; }
      window.PVKFiles.download(artifact.filename);
      return;
    }
    const file = event.target.closest('[data-device-file]');
    if (file) window.PVKResources.openWorkbenchPreviewByName(file.dataset.deviceFile, window.PVKWorkbenchContext.get().id);
    const report = event.target.closest('[data-device-report]');
    if (report) previewReport(Number(report.dataset.deviceReport));
  });
  window.PVKDeviceDemoUI = { syncReportTabs,
    fileNameHTML(name, message, session) {
      if (!session.caseStudy || !message.step || !message.files?.includes(name) || !documents(session).some((file) => file.name === name)) return null;
      return `<button type="button" class="kb-mf-open device-demo-file" data-device-file="${escape(name)}" title="查看 ${escape(name)}"><span class="kb-mf-name">${escape(name)}</span></button>`;
    },
    messageArtifacts(message, session) {
      const cards = applies(session) && demo.reportTurns.includes(message.step) ? reportCard(message.step) : messageOutputs(session, message.step).map(outputCard).join('');
      return cards ? `<div class="case-files" role="list" tabindex="0" aria-label="本条消息的文件，可横向滚动">${cards}</div>` : '';
    }
  };
  window.PVKWorkbenchContext.refreshMessages();
  window.PVKWorkbenchContext.refreshWorkbench();
})();
