(function () {
  'use strict';
  // PVK owns progress/storage and the Codex text adaptation; REE owns markup/icons.
  const researchPlan = [
    { title: 'P1 · 解析输入并建立共享状态', end: 5, chips: ['确认 p-i-n 结构与 100 °C MPPT 目标', '建立组分、界面与稳定性共享上下文'] },
    { title: 'P2 · 统一检索文献和器件证据', end: 6, chips: ['BM25 关键词检索与 FAISS 向量召回', 'RRF 融合并整理证据来源'] },
    { title: 'P3 · 处理 PDF、CSV 和 JSON', end: 7, chips: ['Data Agent · 结构化抽取与字段统一', '校验稳定性字段并保留来源记录'] },
    { title: 'P4 · 分析 Cs 组分与 F₄ 稳定性', end: 8, chips: ['Composition Agent · 比例归一化与重复样本处理', '比较回归模型与预测不确定性'] },
    { title: 'P5 · 分析 NiOx / SAM 界面', end: 9, chips: ['Interface Agent · 比较候选 SAM', '评估 MeO-DPPACz 和 Al₂O₃ 阻挡层'] },
    { title: 'P6 · 第二轮问询与结果解释', end: 11, chips: ['Composition Agent · 解释 Cs8 与组分对照', 'Interface Agent · 解释 SAM 与上下界面阻挡层'] },
    { title: 'P7 · 综合候选方案并确认', end: 13, chips: ['Central Agent · 综合组分与界面路线', '用户确认 Cs4 / Cs8 / Cs12 与循环数对照'] },
    { title: 'P8 · 交付器件设计与验证建议', end: 14, chips: ['整理完整器件层序与待定参数', '保存候选方案和实验验证建议'] }
  ];
  const operations = {
    6: [{ title: '检索文献与器件证据', chips: researchPlan[1].chips }],
    7: [{ title: 'Data Agent · 整理与校验资料', chips: ['PDF 结构化抽取与 CSV 字段统一', 'JSON 校验与共享数据集更新'] }],
    8: [{ title: 'Composition Agent · 第一轮组分分析', chips: ['数值化、比例归一化与近似重复样本合并', '比较组分趋势并保留预测不确定性'] }],
    9: [{ title: 'Interface Agent · 第一轮界面分析', chips: ['比较 SAM 描述符与界面文献', '评估能级匹配、长期稳定性与 Al₂O₃'] }],
    10: [{ title: 'Composition Agent · 第二轮问询', chips: ['解释适度 Cs 掺杂与高温稳定性的关系', '提出 Cs8 优先实验点与 Cs4 / Cs12 对照'] }],
    11: [{ title: 'Interface Agent · 第二轮问询', chips: ['解释 MeO-DPPACz 与上下界面 Al₂O₃ 的组合', '核对复合、离子迁移与沉积风险'] }],
    12: [{ title: 'Central Agent · 综合候选器件', chips: ['汇总组分与界面候选路线', '整理完整层序，保留厚度与循环数待定'] }],
    14: [{ title: '交付设计与验证建议', chips: researchPlan[7].chips }],
    16: [{ title: 'Data Agent · 整理实验反馈', chips: ['统一 Cs 组分、Al₂O₃ 循环数与稳定性字段', '将新增实验反馈与原候选方向对应'] }],
    17: [{ title: '更新候选方案', chips: ['结合组分与界面反馈核对候选路线', '保留待补充参数并整理下一轮验证建议'] }]
  };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const messageFiles = new WeakMap();
  let active = null;

  function spec(message) {
    if (message.workflow) return message.workflow;
    if (message.operations) return message.operations;
    if (message.caseId && message.caseId !== 'stability') return null;
    return message.plan ? researchPlan : message.stage && operations[message.step] || null;
  }
  function busy(session) { return Boolean(active && active.session === session); }
  function prepare(session, message) {
    const plan = spec(message);
    active = { session, message, phase: plan ? message.processKind === 'execution' ? 'running' : 'planning' : 'streaming', index: 0, completed: 0, chipDone: 0, count: 0, timer: 0, onDone: null };
  }
  function workbenchDomain(step) {
    if (step.workbenchTab === false) return null;
    if (['retrieval', 'composition', 'interface'].includes(step.workbenchTab)) return step.workbenchTab;
    if (/RAG|检索|搜索/i.test(step.title)) return 'retrieval';
    if (/Composition Agent|组分智能体/i.test(step.title)) return 'composition';
    if (/Interface Agent|界面智能体/i.test(step.title)) return 'interface';
    return null;
  }
  function stepStates(message, session) {
    const live = active?.message === message ? active : null;
    const cursor = Math.max(0, (session.caseStudy?.cursor || 0) - (busy(session) && active.message !== message ? 1 : 0));
    const savedRun = !live && message.layerCompositionRunId && session.layerCompositionRuns?.find((run) => run.id === message.layerCompositionRunId);
    return (spec(message) || []).map((step, index) => {
      if (savedRun && savedRun.status !== 'done') return index < (savedRun.completed || 0) ? 'done' : 'pending';
      if (message.plan && !message.autonomous) {
        if (live && live.phase !== 'streaming') return index === 0 && live.phase === 'running' ? 'doing' : 'pending';
        return cursor >= step.end ? 'done' : 'pending';
      }
      // A completed node is available immediately, including the delay before the next node starts.
      if (live && index < live.completed) return 'done';
      return !live || live.phase === 'streaming' ? 'done' : live.phase !== 'running' || index > live.index ? 'pending' : index < live.index ? 'done' : 'doing';
    });
  }
  function workbenchTabs(session) {
    return [...new Set(session.messages.filter((message) => message.role === 'assistant').flatMap((message) => {
      const states = stepStates(message, session);
      return (spec(message) || []).flatMap((step, index) => {
        const domain = workbenchDomain(step);
        return domain && domain !== 'retrieval' && states[index] === 'done' ? [domain] : [];
      });
    }))].filter((domain) => domain !== 'interface' || !window.PVKRecipeConfirmation.pending(session));
  }
  function retrievalState(session) {
    let started = false, running = false, fraction = 0;
    session.messages.filter((message) => message.role === 'assistant').forEach((message) => {
      const states = stepStates(message, session);
      (spec(message) || []).forEach((step, index) => {
        if (workbenchDomain(step) !== 'retrieval' || states[index] === 'pending') return;
        started = true;
        if (states[index] === 'done') fraction = 1;
        else {
          running = true;
          if (active?.message === message && active.index === index) fraction = Math.max(fraction, active.chipDone / Math.max(1, step.chips?.length || 0));
        }
      });
    });
    return { started, running, fraction };
  }
  const agentNames = { data: '数据智能体', composition: '组分智能体', interface: '界面智能体' };
  function delegations(step) {
    if (Array.isArray(step.delegations)) return step.delegations;
    const text = [step.title, ...(step.chips || []).map((chip) => typeof chip === 'string' ? chip : chip.label)].join(' ');
    return Object.entries({ data: /Data\s*Agent|数据(?:智能体|\s*Agent)/i, composition: /Composition\s*Agent|组分(?:智能体|\s*Agent)/i, interface: /Interface\s*Agent|界面(?:智能体|\s*Agent)/i })
      .filter(([, pattern]) => pattern.test(text)).map(([id]) => ({ id }));
  }
  // Read the same execution steps that drive the process UI, including ordinary turns.
  function executingAgents(session) {
    if (!busy(session)) return [];
    const states = stepStates(active.message, session);
    return [...new Set((spec(active.message) || []).flatMap((step, index) => states[index] === 'doing'
      ? [...delegations(step).map(entry => entry.id), ...(step.chips || []).map(chip => chip.open?.agent).filter(Boolean)] : []))];
  }
  function agentExchanges(message, id) {
    return (spec(message) || []).flatMap((step) => [
      ...delegations(step).filter((entry) => entry.id === id),
      ...(step.chips || []).filter((chip) => chip.open?.agent === id).map((chip) => ({ id, sequence: chip.open.sequence }))
    ]).filter((entry) => Number.isFinite(entry.sequence) || entry.request);
  }
  function interactiveAgentHTML(html, plan, states) {
    const template = document.createElement('template');
    template.innerHTML = window.PVKAgentRoute.labelHTML(html);
    template.content.querySelectorAll('.agent-pill[data-agent-identity]').forEach((pill) => {
      const id = pill.dataset.agentIdentity;
      const stepIndex = Number(pill.closest('[data-process-step]')?.dataset.processStep);
      if (!agentNames[id] || !Number.isInteger(stepIndex) || !delegations(plan[stepIndex]).some((entry) => entry.id === id)) return;
      const button = document.createElement('button');
      for (const attr of pill.attributes) button.setAttribute(attr.name, attr.value);
      button.type = 'button';
      button.removeAttribute('role');
      button.dataset.openAgent = id;
      button.setAttribute('aria-controls', 'subagentPanel');
      button.setAttribute('aria-label', agentNames[id] + '，查看本轮全部智能体对话');
      button.title = button.getAttribute('aria-label');
      button.disabled = states[stepIndex] === 'pending';
      button.innerHTML = pill.innerHTML;
      pill.replaceWith(button);
    });
    return template.innerHTML;
  }
  function delegationHTML(step, state) {
    const titleAgents = delegations({ title: step.title });
    return delegations(step).filter((entry) => agentNames[entry.id] && !titleAgents.some((agent) => agent.id === entry.id)).map((entry) =>
      '<div class="agent-dispatch" data-call-state="' + state + '">' + window.PVKAgentRoute.pill(window.PVKAgentRoute.identities[entry.id], { size: 'small' }) + '</div>').join('');
  }
  function retrievalHTML(session, title, stepIndex, fraction, running) {
    const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const sources = session.caseStudy ? window.PVKRetrievalMetadata.forDemo(session.caseStudy.id)
      : (session.researchProcess?.evidence || []);
    const returned = sources.slice(0, Math.floor(sources.length * fraction));
    const rows = returned.map((source) => {
      const paper = window.PVKRetrievalMetadata.get(source);
      const tag = paper.url ? 'a' : 'div';
      const link = paper.url ? ` href="${escape(paper.url)}" target="_blank" rel="noopener noreferrer"` : '';
      const label = `${paper.doi || 'DOI 未提供'} (${paper.year || '年份未提供'}), ${paper.journal || '期刊未提供'}`;
      return `<${tag} class="kb-file-row retrieval-result"${link}><span class="retrieval-paper-icon" aria-hidden="true">${window.REEVisuals.icon('book')}</span><span class="kb-mf-name" title="${escape(label)}"><span class="retrieval-doi">${escape(paper.doi || 'DOI 未提供')}</span> (<span class="retrieval-year">${escape(paper.year || '年份未提供')}</span>), <span class="retrieval-journal">${escape(paper.journal || '期刊未提供')}</span></span>${paper.url ? '<span class="retrieval-go" aria-hidden="true">' + window.REEVisuals.icon('arrow-up-right', 'compact') + '</span>' : ''}</${tag}>`;
    }).join('');
    return `<details class="retrieval-results" data-retrieval-step="${stepIndex}"><summary class="retrieval-summary"><span class="pstep-title">${title}</span><span class="retrieval-caret" aria-hidden="true">${window.REEVisuals.icon('chevron-down', 'compact')}</span></summary><div class="retrieval-list" aria-label="检索文献" aria-busy="${running}">${rows || `<p class="type-caption muted" role="status">${running ? '正在检索，等待返回结果…' : '暂无检索结果'}</p>`}</div></details>`;
  }
  function flattenOperations(html) {
    // Unwrap only the tool group; nested input/output disclosures stay intact.
    const details = [];
    return html.replace(/<summary class="psub-head">[\s\S]*?<\/summary>|<\/?details\b[^>]*>/g, (tag) => {
      if (tag.startsWith('<summary')) return '';
      if (tag.startsWith('</')) return details.pop() ? '' : tag;
      const group = /^<details class="psub"(?:\s|>)/.test(tag);
      details.push(group);
      return group ? '' : tag;
    }).replaceAll('class="psub-list"', 'class="process-operations"')
      .replaceAll('class="psub-node ', 'class="psub-node process-operation ');
  }
  function processHTML(message, session) {
    const plan = spec(message);
    if (!plan) return '';
    const live = active?.message === message ? active : null;
    const states = stepStates(message, session);
    const count = states.filter((state) => state === 'done').length;
    const complete = count === plan.length;
    const phase = live && live.phase !== 'streaming' ? live.phase : complete ? 'done' : 'waiting';
    const task = {
      plan: plan.map((step) => ({ ...step, chips: workbenchDomain(step) === 'retrieval' ? [] : (step.chips || []).map((chip) => typeof chip === 'string' ? { label: chip } : chip) })),
      phase: phase === 'waiting' ? 'running' : phase,
      stepStates: states,
      chipDone: live?.chipDone || 0,
      executed: complete
    };
    let index = 0;
    let html = window.REEConversation.process(task).replace('<section class="card chat-card proc-card">',
      '<section class="card chat-card proc-card" data-phase="' + phase + '" aria-label="' + (message.plan ? '研究计划' : '执行过程') + '">')
      .replace(/<div class="pstep is-[^"]+">[\s\S]*?<span class="pstep-title">[\s\S]*?<\/span>/g, (markup) => {
        const stepIndex = index++;
        const step = plan[stepIndex];
        markup = markup.replace('<div class="pstep ', '<div data-process-step="' + stepIndex + '" class="pstep ');
        if (workbenchDomain(step) === 'retrieval') {
          if (states[stepIndex] === 'pending') return markup;
          const fraction = states[stepIndex] === 'done' ? 1 : (live?.chipDone || 0) / Math.max(1, step.chips?.length || 0);
          return markup.replace(/<span class="pstep-title">([\s\S]*?)<\/span>$/, (_, title) => retrievalHTML(session, title, stepIndex, fraction, states[stepIndex] === 'doing'));
        }
        const target = workbenchDomain(step);
        const domain = states[stepIndex] === 'done'
          && (target !== 'interface' || !window.PVKRecipeConfirmation.pending(session)) ? target : null;
        const dispatch = delegationHTML(step, states[stepIndex]);
        return (domain ? markup.replace('<div ', '<div data-workbench-node="' + domain + '" ')
          .replace('<span class="pstep-title">', '<span class="pstep-title" role="button" tabindex="0" aria-controls="workbenchShell" title="打开对应工作台">') : markup) + dispatch;
      });
    if (message.processKind === 'execution') {
      let chipIndex = 0;
      const chips = plan.flatMap((step, stepIndex) => workbenchDomain(step) === 'retrieval' ? [] : (step.chips || []).map((chip, localIndex) => ({ chip, stepIndex, localIndex })));
      html = html.replace(/<span class="psub-tx">([\s\S]*?)<\/span>/g, (markup, label) => {
        const entry = chips[chipIndex++];
        const open = entry?.chip?.open;
        const ready = entry && (states[entry.stepIndex] === 'done' || states[entry.stepIndex] === 'doing' && (open?.agent || open?.file || open?.tab === 'retrieval') && entry.localIndex < (live?.chipDone || 0));
        if (!open || !ready) return markup;
        const attrs = open.agent ? 'data-open-agent="' + open.agent + '" data-call-sequence="' + open.sequence + '"' : open.data ? 'data-open-output="output-1-normalized-data"' : open.file ? 'data-device-file="' + open.file + '"' : 'data-process-tab="' + open.tab + '"' + (open.evidence ? ' data-process-evidence="true"' : '');
        return '<span class="psub-tx"><button type="button" class="text-btn" ' + attrs + '>' + label + '</button></span>';
      });
    }
    return interactiveAgentHTML(flattenOperations(html), plan, states);
  }
  // Keep REE's escaped inline text/citations; add only semantic reading blocks.
  function answerHTML(text) {
    const inline = (text) => window.REEConversation.answer(text);
    const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
    const blocks = [];
    const heading = (line) => line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*$/)
      || line.match(/^\s*\*\*([^*\n]+)\*\*\s*$/);
    const item = (line) => line.match(/^\s*([-+*•]|\d+[.)、])\s+(.+)$/);
    const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'));
    const tableAt = (index) => lines[index]?.includes('|') && lines[index + 1]?.includes('|')
      && cells(lines[index + 1]).every(cell => /^:?-{3,}:?$/.test(cell));
    const escape = (value) => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    for (let index = 0; index < lines.length;) {
      if (!lines[index].trim()) { index++; continue; }
      const fence = lines[index].match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (fence) {
        const code = [];
        index++;
        while (index < lines.length && !new RegExp('^\\s*' + fence[1][0] + '{' + fence[1].length + ',}\\s*$').test(lines[index])) code.push(lines[index++]);
        if (index < lines.length) index++;
        blocks.push('<div class="ui-code-block"><div class="ui-code-scroll" tabindex="0" role="region" aria-label="代码"><pre class="ui-code-pre"><code>' + escape(code.join('\n')) + '</code></pre></div></div>');
        continue;
      }
      const title = heading(lines[index]);
      if (title) {
        blocks.push('<h3 class="conversation-heading">' + inline(/^\s*\*\*/.test(lines[index]) ? lines[index].trim() : title[1]) + '</h3>');
        index++;
        continue;
      }
      if (tableAt(index)) {
        const headers = cells(lines[index]);
        index += 2;
        const rows = [];
        while (index < lines.length && lines[index].trim() && lines[index].includes('|')) rows.push(cells(lines[index++]));
        blocks.push('<div class="conversation-table" tabindex="0" role="region" aria-label="数据表格"><table class="tbl"><thead><tr>'
          + headers.map(cell => '<th scope="col">' + inline(cell) + '</th>').join('') + '</tr></thead><tbody>'
          + rows.map(row => '<tr>' + Array.from({ length: headers.length }, (_, column) => '<td>' + inline(row[column] || '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }
      const firstItem = item(lines[index]);
      if (firstItem) {
        const ordered = /^\d/.test(firstItem[1]);
        const tag = ordered ? 'ol' : 'ul';
        const items = [];
        while (index < lines.length) {
          const entry = item(lines[index]);
          if (!entry || /^\d/.test(entry[1]) !== ordered) break;
          items.push('<li' + (ordered ? ' value="' + parseInt(entry[1], 10) + '"' : '') + '>' + inline(entry[2]) + '</li>');
          index++;
        }
        blocks.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
        continue;
      }
      const paragraph = [lines[index++]];
      while (index < lines.length && lines[index].trim() && !heading(lines[index]) && !item(lines[index])
        && !/^\s*(`{3,}|~{3,})/.test(lines[index]) && !tableAt(index)) paragraph.push(lines[index++]);
      blocks.push('<p>' + inline(paragraph.join('\n')) + '</p>');
    }
    return blocks.join('');
  }
  function artifactHTML(message, session) {
    const generated = window.PVKDeviceDemoUI?.messageArtifacts(message, session) || '';
    const attached = messageFiles.get(message) || '';
    if (!generated || !attached) return generated || attached;
    const template = document.createElement('template');
    template.innerHTML = generated;
    const strip = template.content.querySelector('.case-files');
    if (!strip) return generated + attached;
    const names = new Set([...strip.querySelectorAll('.case-file')].map(card => card.getAttribute('aria-label')));
    const extra = document.createElement('template');
    extra.innerHTML = attached;
    extra.content.querySelectorAll('.case-file').forEach(card => {
      if (!names.has(card.getAttribute('aria-label'))) strip.append(card);
    });
    return template.innerHTML;
  }
  function feedbackHTML(message, hidden) {
    // Match the reference's thin 16px outlines and separate selected silhouettes.
    const activeThumb = 'M4 13.949H2.5q-.621 0-1.06-.44Q1 13.07 1 12.45V6.45q0-.621.44-1.06.439-.44 1.06-.44H4zm1 0h6.27q1.002 0 1.766-.647t.93-1.634l.832-4.97q.115-.686-.335-1.217-.45-.53-1.145-.53h-2.522q.015-.148.12-.755.264-1.51.264-2.052 0-.945-1.172-1.543Q8.848.009 7.92.52q-.5.274-1.046 1.808-.783 2.202-1.663 2.622H5z';
    const icons = {
      up: '<path class="feedback-outline" d="M2.5 14.049h8.77q1.002 0 1.766-.647t.93-1.634l.832-4.97q.115-.686-.335-1.217-.45-.53-1.145-.53h-2.522q.015-.148.12-.755.264-1.51.264-2.052 0-.945-1.172-1.543Q8.848.109 7.92.62q-.5.274-1.046 1.808-.783 2.202-1.663 2.622l-.736-.001H2.5q-.621 0-1.06.44Q1 5.928 1 6.55v5.999q0 .621.44 1.06.439.44 1.06.44m9.89-1.41q-.485.41-1.12.41H5V6.05h.314a.5.5 0 0 0 .18-.034q.916-.353 1.544-1.433.34-.583.78-1.82.418-1.176.585-1.268.464-.255 1.15.095.627.32.627.653 0 .456-.249 1.88-.137.79-.137.963 0 .523.32.827a.5.5 0 0 0 .344.137h2.86q.232 0 .382.176.15.177.112.406l-.833 4.97q-.105.626-.59 1.036M4 6.05H2.5q-.5 0-.5.5v5.999q0 .5.5.5H4z"/><path class="feedback-filled" d="' + activeThumb + '"/>',
      down: '<path class="feedback-outline" d="M2.5 2h8.77q1.002 0 1.766.647.764.646.93 1.634l.832 4.97q.115.687-.335 1.218t-1.145.53h-2.522q.015.148.12.755.264 1.508.264 2.051 0 .945-1.172 1.543-1.16.592-2.087.08-.5-.275-1.046-1.808Q6.092 11.42 5.212 11H2.5q-.621 0-1.06-.44Q1 10.122 1 9.5v-6q0-.621.44-1.06Q1.878 2 2.5 2M4 3H2.5Q2 3 2 3.5v6q0 .5.5.5H4zm1 7V3h6.27q.635 0 1.12.41.484.41.589 1.036l.833 4.971q.038.229-.112.406t-.382.177l-2.86-.001a.5.5 0 0 0-.344.137q-.32.304-.32.827 0 .174.137.963.25 1.423.25 1.88 0 .331-.628.651-.686.35-1.15.096-.167-.092-.586-1.268-.44-1.236-.779-1.82-.628-1.08-1.544-1.432a.5.5 0 0 0-.18-.034z"/><path class="feedback-filled" transform="translate(0 16) scale(1 -1)" d="' + activeThumb + '"/>'
    };
    return '<div class="message-feedback" role="group" aria-label="回复操作"' + (hidden ? ' hidden' : '') + '>'
      + '<button type="button" class="ui-icon-button message-feedback-button" data-message-copy aria-label="复制回复" title="复制回复"><svg class="ui-icon icon-default" viewBox="0 0 1024 1024" fill="currentColor" aria-hidden="true" focusable="false"><path d="M832 64a96 96 0 0 1 96 96v480a96 96 0 0 1-96 96H704v128a96 96 0 0 1-96 96H192a96 96 0 0 1-96-96V384a96 96 0 0 1 96-96h128V160a96 96 0 0 1 96-96zM192 352a32 32 0 0 0-32 32v480a32 32 0 0 0 32 32h416a32 32 0 0 0 32-32V384a32 32 0 0 0-32-32zm224-224a32 32 0 0 0-32 32v128h224a96 96 0 0 1 96 96v288h128a32 32 0 0 0 32-32V160a32 32 0 0 0-32-32z"/></svg></button>'
      + Object.entries(icons).map(([value, path]) => {
        const label = value === 'up' ? '点赞' : '点踩';
        const selected = message.feedback === value;
        return '<button type="button" class="ui-icon-button message-feedback-button" data-message-feedback="' + value + '" aria-label="' + label + '" aria-pressed="' + selected + '" title="' + (selected ? '取消' : '') + label + '"><svg class="ui-icon icon-default" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" aria-hidden="true" focusable="false">' + path + '</svg></button>';
      }).join('') + '</div>';
  }
  function render(message, session, index, files = '') {
    messageFiles.set(message, files);
    const live = active?.message === message;
    const unfinished = !live && message.layerCompositionRunId && session.layerCompositionRuns?.some((run) => run.id === message.layerCompositionRunId && run.status !== 'done');
    return '<article class="message-row assistant-row chat-msg is-ai" data-message-index="' + index + '" aria-label="AI 回复">'
      + '<div class="flow-process"' + (spec(message) ? '' : ' hidden') + '>' + processHTML(message, session) + '</div>'
      + '<div class="ans-bubble conversation-answer"' + (live && spec(message) ? ' hidden' : '') + '><div class="ans-text conversation-prose"' + (live ? ' aria-busy="true"' : '') + '>'
      + (live ? '' : answerHTML(unfinished ? '这次组分研究尚未完成，已保留收到的消息。请从吸光层重新发起分析，完成后再由主 Agent 汇总。' : message.text)) + '</div></div>'
      + '<div class="recipe-confirmation-slot"' + (live ? ' hidden' : '') + '>' + window.PVKRecipeConfirmation.render(message, session, index) + '</div>'
      + (message.experimentId ? window.PVKExperimentLinks?.card(message.experimentId) || '' : '')
      + '<div class="device-demo-message-artifacts"' + (live ? ' hidden' : '') + '>' + artifactHTML(message, session) + '</div>'
      + feedbackHTML(message, live || unfinished) + '</article>';
  }
  function messageNode(run) {
    const index = run.session.messages.indexOf(run.message);
    return document.querySelector('#chatStream [data-message-index="' + index + '"]');
  }
  function rememberDetails(host) {
    let index = 0;
    return new Map(Array.from(host.querySelectorAll('details')).map((el) => [el.hasAttribute('data-retrieval-step') ? 'retrieval-' + el.dataset.retrievalStep : index++, el.open]));
  }
  function restoreDetails(host, states, preserve = true) {
    let index = 0;
    host.querySelectorAll('details').forEach((el) => {
      const retrieval = el.hasAttribute('data-retrieval-step');
      const key = retrieval ? 'retrieval-' + el.dataset.retrievalStep : index++;
      if ((preserve || retrieval) && states.has(key)) el.open = states.get(key);
    });
  }
  function followScroll(update) {
    const flow = document.querySelector('#chatStream')?.closest('.chat-flow');
    const follow = flow && flow.scrollHeight - flow.scrollTop - flow.clientHeight < 80;
    update();
    if (follow) flow.scrollTop = flow.scrollHeight;
  }
  function paintProcess(run, preserve = true) {
    const host = messageNode(run)?.querySelector('.flow-process');
    if (!host) return;
    const details = rememberDetails(host);
    followScroll(() => { host.innerHTML = processHTML(run.message, run.session); restoreDetails(host, details, preserve); });
  }
  function refreshPlan(run) {
    run.session.messages.forEach((message, index) => {
      if (!message.plan || message === run.message) return;
      const host = document.querySelector('#chatStream [data-message-index="' + index + '"] .flow-process');
      if (!host) return;
      const details = rememberDetails(host);
      host.innerHTML = processHTML(message, run.session);
      restoreDetails(host, details, (run.session.caseStudy?.cursor || 0) < spec(message).at(-1).end);
    });
  }
  function finish(run) {
    if (active !== run) return;
    clearTimeout(run.timer);
    run.completed = spec(run.message)?.length || 0;
    run.phase = 'streaming';
    document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
    active = null;
    document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
    const el = messageNode(run)?.querySelector('.ans-text');
    followScroll(() => {
      if (el) { el.closest('.ans-bubble').hidden = false; el.innerHTML = answerHTML(run.message.text); el.removeAttribute('aria-busy'); el.classList.remove('is-streaming'); }
      const artifacts = messageNode(run)?.querySelector('.device-demo-message-artifacts');
      if (artifacts) { artifacts.innerHTML = artifactHTML(run.message, run.session); artifacts.hidden = false; }
      const recipes = messageNode(run)?.querySelector('.recipe-confirmation-slot');
      if (recipes) recipes.hidden = false;
      const feedback = messageNode(run)?.querySelector('.message-feedback');
      if (feedback) feedback.hidden = false;
      paintProcess(run, false);
      refreshPlan(run);
    });
    run.onDone?.();
  }
  function settle(session) { if (busy(session)) finish(active); }
  function play(onDone) {
    const run = active;
    if (!run) return;
    run.onDone = onDone;
    if (reducedMotion.matches) { finish(run); return; }
    const later = (callback, delay) => { run.timer = setTimeout(() => { if (active === run) callback(); }, delay); };
    function stream() {
      run.phase = 'streaming';
      paintProcess(run, false);
      const el = messageNode(run)?.querySelector('.ans-text');
      if (!el) { finish(run); return; }
      el.closest('.ans-bubble').hidden = false;
      const chars = Array.from(run.message.text);
      el.classList.add('is-streaming');
      function tick() {
        run.count = Math.min(chars.length, run.count + (run.message.autonomous ? 12 : 2) + (Math.random() < 0.4 ? 1 : 0));
        followScroll(() => { el.innerHTML = answerHTML(chars.slice(0, run.count).join('')); });
        if (run.count === chars.length) finish(run);
        else later(tick, 26);
      }
      tick();
    }
    const plan = spec(run.message);
    if (!plan) { stream(); return; }
    // At turn five only P1 is executed; P2–P8 advance with subsequent case turns.
    const limit = run.message.plan && !run.message.autonomous ? 1 : plan.length;
    function execute() {
      run.phase = 'running'; run.chipDone = 0;
      paintProcess(run, false);
      document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
      function chip() {
        run.chipDone++;
        paintProcess(run);
        if (workbenchDomain(plan[run.index]) === 'retrieval') document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
        if (run.chipDone < plan[run.index].chips.length) later(chip, 600);
        else later(() => {
          run.completed = run.index + 1;
          paintProcess(run);
          document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
          run.index++; if (run.index < limit) execute(); else stream();
        }, 380);
      }
      later(chip, 600);
    }
    if (run.message.processKind === 'execution') execute();
    else later(() => { run.phase = 'planned'; paintProcess(run); later(execute, 1000); }, 1000);
  }
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches && active) finish(active); });
  const progress = (sessionId) => active && active.session.id === sessionId && active.message.autonomous ? {
    turn: active.message.step, runId: active.message.layerCompositionRunId, completed: active.completed, phase: active.phase,
    executing: active.phase === 'running' && active.completed === active.index ? active.index + 1 : null
  } : undefined;
  document.addEventListener('click', (event) => {
    // Any process capsule opens the complete agent dialogue for this assistant turn.
    const exchange = event.target.closest('[data-open-agent]');
    if (exchange) {
      const row = exchange.closest('[data-message-index]');
      const sequence = exchange.hasAttribute('data-call-sequence') ? Number(exchange.dataset.callSequence) : undefined;
      window.PVKSubagents.open(exchange.dataset.openAgent, sequence, row ? Number(row.dataset.messageIndex) : undefined);
    }
    const tab = event.target.closest('[data-process-tab]');
    if (!tab) return;
    window.PVKWorkbenchContext.setTab(tab.dataset.processTab);
  });
  function revealRetrieval() {
    const details = Array.from(document.querySelectorAll('#chatStream .retrieval-results')).at(-1);
    if (!details) return;
    let parent = details.parentElement;
    while (parent) { if (parent.tagName === 'DETAILS') parent.open = true; parent = parent.parentElement; }
    details.open = true;
    details.scrollIntoView({ block: 'nearest' });
    details.querySelector('summary').focus({ preventScroll: true });
  }
  window.PVKConversationFlow = { agentExchanges, executingAgents, answerHTML, prepare, play, render, busy, settle, progress, workbenchTabs, retrievalState, revealRetrieval };
})();
