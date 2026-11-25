(function () {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const context = window.PVKWorkbenchContext;
  const list = (value) => Array.isArray(value) ? value.filter((entry) => entry && typeof entry === 'object') : [];
  // Keep older snapshots intact; prose from removed tabs is never reclassified as a research object.
  const normalize = (value) => ({ ...value, composition: list(value?.composition), interfaces: list(value?.interfaces), evidence: list(value?.evidence), outputs: list(value?.outputs) });
  const button = (action, label, attrs = '', cls = 'outline-btn') => `<button type="button" class="${cls}" data-research-action="${action}" ${attrs}>${escape(label)}</button>`;
  const empty = (text) => `<p class="workbench-empty type-body muted">${escape(text)}</p>`;
  const section = (title, body) => `<section class="research-object-section"><h3 class="type-subtitle">${escape(title)}</h3>${body}</section>`;
  const table = (columns, rows, label, wide = false) => `<div class="table-region" tabindex="0" role="region" aria-label="${escape(label)}"><table class="tbl tbl-compact research-object-table${wide ? ' research-candidate-table' : ''}"><caption class="sr-only">${escape(label)}</caption><thead><tr>${columns.map((column) => `<th scope="col">${escape(column)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const tag = (value) => `<span class="status-pill status-neutral">${escape(value || '未记录')}</span>`;
  function sourceHTML(source) {
    if (!source) return '<span class="type-caption muted">来源未记录</span>';
    const label = `${source.step ? `第 ${source.step} 步 · ` : ''}${source.label || '来源消息'}`;
    if (source.step || Number.isInteger(source.messageIndex)) return button('locate-source', label, `data-source="${escape(JSON.stringify(source))}"`, 'text-btn research-source-link');
    return `<span class="type-caption muted">${escape(label)}</span>`;
  }
  function processData() {
    const input = context.get();
    if (!input.id) return normalize({});
    const data = input.caseStudy ? window.PVKDemoCases.forSession(input).workbench(input.caseStudy.cursor, input.caseStudy.schemeId, window.PVKConversationFlow.progress(input.id)) : input.process;
    return normalize(window.PVKLayerComposition.mergeProcess(data || {}, input));
  }
  function setContext() {
    renderDomain('composition'); renderDomain('interface'); renderRetrieval();
  }
  function rowSource(source, object) {
    if (!source || (source.step === object.source?.step && source.role === object.source?.role && source.messageIndex === object.source?.messageIndex)) return '';
    return `<span class="cell-note">${sourceHTML(source)}</span>`;
  }
  function fieldsHTML(object) {
    const rows = list(object.fields);
    if (!rows.length) return '';
    return section('研究范围与参数', table(['项目', '内容', '状态'], rows.map((entry) => `<tr><th scope="row">${escape(entry.name)}${rowSource(entry.source, object)}</th><td>${escape(entry.value ?? '未提供')}</td><td>${tag(entry.status)}</td></tr>`), `${object.title}研究范围与参数`));
  }
  function candidatesHTML(object, domain) {
    const rows = list(object.candidates);
    if (!rows.length) return '';
    return section(domain === 'composition' ? '候选配比' : '候选材料', table(['候选', '研究选择', '验证状态'], rows.map((entry) => `<tr data-research-candidate="${escape(entry.id)}"><th scope="row"><span class="research-candidate-name">${escape(entry.name)}</span>${entry.formula ? `<span class="cell-note">${escape(entry.formula)}</span>` : ''}${entry.purpose ? `<span class="cell-note">${escape(entry.purpose)}</span>` : ''}<span class="cell-note">${sourceHTML(entry.source || object.source)}</span>${list(entry.history).length > 1 ? `<details class="research-history"><summary>变更记录</summary><ol>${entry.history.map((source) => `<li>${sourceHTML(source)}</li>`).join('')}</ol></details>` : ''}</th><td>${tag(entry.decision)}</td><td>${escape(entry.verification || '未记录验证信息')}</td></tr>`), `${object.title}候选与确认状态`, true));
  }
  function observationsHTML(object) {
    const rows = list(object.observations);
    if (!rows.length) return '';
    return section('收到的数据与反馈', table(['对象 / 指标', '内容', '数据状态'], rows.map((entry) => `<tr><th scope="row">${escape(entry.object)}<span class="cell-note">${escape(entry.metric)}</span><span class="cell-note">${sourceHTML(entry.source || object.source)}</span></th><td>${escape(entry.value ?? '未提供')}</td><td>${escape(entry.verification || '未记录')}</td></tr>`), `${object.title}数据与反馈`));
  }
  function chartHTML(artifact) {
    const chart = artifact.chart;
    const points = list(chart?.points).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length < 2) return '';
    const xMin = Math.min(...points.map((point) => point.x)), xMax = Math.max(...points.map((point) => point.x));
    const yMin = Math.min(...points.map((point) => point.y)), yMax = Math.max(...points.map((point) => point.y));
    const x = (point) => 50 + (point.x - xMin) / (xMax - xMin || 1) * 540;
    const y = (point) => 166 - (point.y - yMin) / (yMax - yMin || 1) * 140;
    const kind = chart.type === 'scatter' ? '散点' : '曲线';
    return `<figure class="research-result-chart ui-text-stack"><figcaption class="type-caption muted">${escape(chart.yLabel || '数值')} / ${escape(chart.xLabel || '变量')}</figcaption><svg viewBox="0 0 640 200" role="img" aria-label="${escape(artifact.title)}${kind}图"><path d="M50 20v146h540" class="research-chart-axis"/>${chart.type === 'scatter' ? '' : `<polyline points="${points.map((point) => `${x(point)},${y(point)}`).join(' ')}" class="research-chart-line"/>`}${points.map((point) => `<circle cx="${x(point)}" cy="${y(point)}" r="3"><title>${escape(chart.xLabel || 'x')}: ${point.x}；${escape(chart.yLabel || 'y')}: ${point.y}</title></circle>`).join('')}<text x="50" y="188">${xMin}</text><text x="590" y="188" text-anchor="end">${xMax}</text><text x="42" y="30" text-anchor="end">${yMax}</text><text x="42" y="166" text-anchor="end">${yMin}</text></svg><details><summary class="type-caption">查看${kind}数据</summary>${table([chart.xLabel || '变量', chart.yLabel || '数值'], points.map((point) => `<tr><td class="num">${point.x}</td><td class="num">${point.y}</td></tr>`), `${artifact.title}图表数据`)}</details></figure>`;
  }
  function artifactHTML(artifact, object, domain) {
    const rows = Array.isArray(artifact.rows) ? artifact.rows : [];
    const columns = Array.isArray(artifact.columns) ? artifact.columns : [];
    const dataTable = rows.length && columns.length ? table(columns, rows.filter(Array.isArray).map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`), artifact.title) : '';
    const chart = chartHTML(artifact);
    const downloadable = artifact.content != null || (rows.length && columns.length);
    return `<div class="research-artifact"><div class="research-artifact-head"><strong class="type-body">${escape(artifact.title)}</strong>${downloadable ? button('download-artifact', '下载', `data-domain="${domain}" data-object-id="${escape(object.id)}" data-artifact-id="${escape(artifact.id)}"`) : ''}</div>${sourceHTML(artifact.source || object.source)}${dataTable}${chart}${artifact.content != null && !dataTable && !chart ? `<details class="research-history"><summary>预览内容</summary><pre class="research-file-preview">${escape(typeof artifact.content === 'string' ? artifact.content : JSON.stringify(artifact.content, null, 2))}</pre></details>` : ''}</div>`;
  }
  function interfaceHTML(object) {
    if (!object.lower && !object.upper) return '';
    const materials = [object.lower || '下侧材料待定', ...(Array.isArray(object.inserts) ? object.inserts : []), object.upper || '上侧材料待定'];
    return `<figure class="research-contact"><figcaption class="type-caption muted">接触关系 · 基底侧 → 顶电极侧</figcaption><div class="research-contact-chain">${materials.map((material, index) => `${index ? '<span aria-hidden="true" class="research-contact-arrow">→</span>' : ''}<span class="research-contact-material">${escape(material)}</span>`).join('')}</div></figure>`;
  }
  function compositionHTML(object) {
    const images = list(object.artifacts).filter((artifact) =>
      typeof artifact.imagePath === 'string' && /^\.\/assets\/case-data\/[\w/.-]+\.(png|jpg|webp)$/.test(artifact.imagePath) && !artifact.imagePath.includes('..'));
    const constituents = Array.isArray(object.constituents) ? object.constituents.filter((value) => typeof value === 'string' && value.trim()) : [];
    const recommendation = typeof object.recommendation === 'string' ? object.recommendation.trim() : '';
    const result = object.analysisResult;
    if (!images.length && !constituents.length && !recommendation && !result) return '';
    const fields = (rows) => `<dl class="composition-components">${rows.map(([key, value]) => `<div><dt class="type-caption muted">${escape(key)}</dt><dd class="type-body">${escape(value)}</dd></div>`).join('')}</dl>`;
    const modelNames = { gaussian_process: '高斯过程回归（GPR）', linear_regression: '线性回归', random_forest: '随机森林', gradient_boosting: '梯度提升', extra_trees: '极端随机树', ridge_cv: '岭回归（交叉验证）', svr: '支持向量回归' };
    const settings = [];
    if (result?.layer) settings.push(['材料层', result.layer === 'PVK' ? '钙钛矿吸光层' : result.layer]);
    if (constituents.length) settings.push(['组分', constituents.join(' · ')]);
    if (result?.model_used) settings.push(['模型', modelNames[result.model_used] || result.model_used]);
    if (Array.isArray(result?.features) && result.features.length) settings.push(['建模特征', result.features.join(' · ')]);
    if (result?.target) settings.push(['预测目标', result.target_label === 'Stability' ? `稳定性（${result.target}）` : result.target]);
    if (recommendation) settings.push(['推荐配比', recommendation]);
    const info = settings.length ? `<section class="composition-info" aria-label="组分分析信息">${fields(settings)}${object.analysisNote ? `<p class="type-caption muted">${escape(object.analysisNote)}</p>` : ''}</section>` : '';
    const figures = images.map((artifact) => `<figure class="composition-output-image"><figcaption class="type-caption muted">${escape(artifact.title)}</figcaption><img src="${escape(artifact.imagePath)}" alt="${escape(artifact.imageAlt || artifact.title)}"${Number.isInteger(artifact.width) && Number.isInteger(artifact.height) ? ` width="${artifact.width}" height="${artifact.height}"` : ''}></figure>`).join('');
    return `<article class="research-object composition-object" data-research-object="${escape(object.id)}" data-domain="composition" tabindex="-1"><div class="research-object-body">${info}${figures ? `<div class="composition-output-images">${figures}</div>` : ''}</div></article>`;
  }
  function objectHTML(object, domain) {
    const data = processData();
    const citations = (Array.isArray(object.evidenceIds) ? object.evidenceIds : []).filter((id) => data.evidence.some((entry) => entry.id === id));
    if (domain === 'composition') return compositionHTML(object);
    const artifacts = list(object.artifacts);
    return `<article class="panel-surface research-object" data-research-object="${escape(object.id)}" data-domain="${domain}" tabindex="-1"><header class="panel-head"><div><strong>${escape(object.title || object.target || '研究对象')}</strong>${object.target ? `<span>${escape(object.target)}</span>` : ''}</div></header><div class="research-object-body">${domain === 'interface' ? interfaceHTML(object) : ''}${fieldsHTML(object)}${candidatesHTML(object, domain)}${observationsHTML(object)}${artifacts.length ? section('数据产物', artifacts.map((artifact) => artifactHTML(artifact, object, domain)).join('')) : ''}<div class="research-object-sources">${sourceHTML(object.source)}${citations.map((id) => button('view-evidence', `证据 · ${data.evidence.find((entry) => entry.id === id).type || '资料'}`, `data-evidence-id="${escape(id)}"`, 'text-btn')).join('')}</div></div></article>`;
  }
  function renderDomain(domain) {
    const objects = processData()[domain === 'interface' ? 'interfaces' : 'composition'];
    const root = domain === 'interface' ? '#researchInterface' : '#researchComposition';
    if (domain === 'interface') {
      window.PVKInterfaceWorkbench.render($(root), objects, { ...context.get(), evidence: processData().evidence });
      return;
    }
    const name = domain === 'interface' ? '界面' : '组分';
    const contents = objects.map((object) => objectHTML(object, domain)).join('');
    $(root).innerHTML = contents || empty(domain === 'composition' ? '暂无组分输出' : `暂无${name}研究对象`);
  }
  function renderRetrieval() {
    const data = processData();
    const input = context.get(), demoId = input.caseStudy?.id;
    const retrieval = input.retrieval || {};
    // Offline demos return the verified catalog incrementally at retrieval tool
    // completion; ordinary sessions display their actual incoming evidence.
    const papers = demoId ? window.PVKRetrievalMetadata.forDemo(demoId) : [];
    const sources = demoId ? papers.slice(0, data.evidence.length ? papers.length : Math.floor(papers.length * (retrieval.fraction || 0))) : data.evidence;
    const status = retrieval.running ? `<p class="type-caption muted" role="status">${sources.length ? `检索中，已返回 ${sources.length} 条结果` : '正在检索，等待返回结果…'}</p>` : '';
    const arrowIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';
    $('#researchRetrieval').setAttribute('aria-busy', String(Boolean(retrieval.running)));
    $('#researchRetrieval').innerHTML = status + (sources.length ? `<div id="researchEvidenceList" class="retrieval-list">${sources.map((source) => {
      const paper = window.PVKRetrievalMetadata.get(source);
      const doi = `DOI: ${paper.doi || '未分配'}`;
      const journal = paper.journal || (source.type === '数据集' ? '项目数据集' : '期刊未提供');
      const publishedDate = paper.publishedDate || paper.year || '日期未提供';
      const date = paper.publishedDate || paper.year ? `<time datetime="${escape(publishedDate)}">${escape(publishedDate)}</time>` : `<span>${escape(publishedDate)}</span>`;
      const tag = paper.url ? 'a' : 'div';
      const link = paper.url ? ` href="${escape(paper.url)}" target="_blank" rel="noopener noreferrer"` : '';
      return `<${tag} class="hit-item${paper.url ? ' is-link' : ''} research-paper" data-research-evidence="${escape(source.id)}"${link} title="${escape(`${paper.title}\n${doi}\n${publishedDate} | ${journal}`)}"><span class="hit-content"><span class="hit-l1"><span class="hit-title">${escape(paper.title)}</span>${paper.url ? `<span class="hit-go" aria-hidden="true">${arrowIcon}</span>` : ''}</span><span class="hit-l2 research-paper-doi">${escape(doi)}</span><span class="hit-l2 research-paper-meta">${date}<span aria-hidden="true">|</span><span class="research-paper-publication">${paper.journalIcon ? `<img class="research-paper-journal-icon" src="${escape(paper.journalIcon)}" alt="" aria-hidden="true">` : ''}<span class="research-paper-journal">${escape(journal)}</span></span></span></span></${tag}>`;
    }).join('')}</div>` : retrieval.running ? '' : empty('暂无检索结果'));
  }
  function openEvidence(id) {
    const source = processData().evidence.find((entry) => entry.id === id);
    if (!source) return context.toast('本轮没有这条检索证据');
    const url = window.PVKRetrievalMetadata.get(source).url;
    if (!url) return context.toast('该资料未提供外部链接');
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  function findObject(domain, id) { return processData()[domain === 'interface' ? 'interfaces' : 'composition'].find((entry) => entry.id === id); }
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-research-action]');
    if (!target) return;
    const action = target.dataset.researchAction;
    if (action === 'locate-source') { try { context.revealSource(JSON.parse(target.dataset.source)); } catch (_) { context.toast('来源记录不可用'); } return; }
    if (action === 'view-evidence') { context.setTab('retrieval'); return openEvidence(target.dataset.evidenceId); }
    if (action === 'download-deliverable') {
      const artifact = processData().deliverables?.find((entry) => entry.id === target.dataset.deliverableId);
      if (!artifact) return;
      window.PVKFiles.download(artifact.filename); return;
    }
    if (action === 'download-artifact') {
      const object = findObject(target.dataset.domain, target.dataset.objectId);
      const artifact = list(object?.artifacts).find((entry) => entry.id === target.dataset.artifactId);
      if (!artifact) return;
      window.PVKFiles.download(artifact.filename || `${artifact.title}.xlsx`); return;
    }
  });
  window.PVKResearch = {
    setContext, structureChanged: setContext, openEvidence,
    showComparison: () => context.setTab('composition'),
    update: (data) => { context.setProcess(normalize(data)); setContext(); }
  };
  setContext();
})();
