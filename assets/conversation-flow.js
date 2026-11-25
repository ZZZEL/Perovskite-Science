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
    active = { session, message, phase: plan ? 'planning' : 'streaming', index: 0, completed: 0, chipDone: 0, count: 0, timer: 0, onDone: null };
  }
  function workbenchDomain(step) {
    if (['retrieval', 'composition', 'interface'].includes(step.workbenchTab)) return step.workbenchTab;
    if (/RAG|检索|搜索/i.test(step.title)) return 'retrieval';
    if (/Composition Agent|组分智能体/i.test(step.title)) return 'composition';
    if (/Interface Agent|界面智能体/i.test(step.title)) return 'interface';
    return null;
  }
  function stepStates(message, session) {
    const live = active?.message === message ? active : null;
    const cursor = Math.max(0, (session.caseStudy?.cursor || 0) - (busy(session) && active.message !== message ? 1 : 0));
    return (spec(message) || []).map((step, index) => {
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
        return domain && (states[index] === 'done' || domain === 'retrieval' && states[index] === 'doing') ? [domain] : [];
      });
    }))];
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
    return Object.entries({ data: /Data Agent|数据智能体/i, composition: /Composition Agent|组分智能体/i, interface: /Interface Agent|界面智能体/i })
      .filter(([, pattern]) => pattern.test(text)).map(([id]) => ({ id }));
  }
  function delegationHTML(step, state) {
    const status = { pending: '等待调用', doing: '处理中', done: '已完成' }[state];
    return delegations(step).filter((entry) => agentNames[entry.id]).map((entry) =>
      '<div class="agent-dispatch" data-call-state="' + state + '"><button type="button" class="agent-mention" data-open-subagent="' + entry.id + '" aria-controls="subagentPanel"><span aria-hidden="true">@</span>' + agentNames[entry.id] + '</button><span class="agent-dispatch-status">' + status + '</span></div>').join('');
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
      plan: plan.map((step) => ({ ...step, chips: (step.chips || []).map((chip) => typeof chip === 'string' ? { label: chip } : chip) })),
      phase: phase === 'waiting' ? 'running' : phase,
      stepStates: states,
      chipDone: live?.chipDone || 0,
      executed: complete
    };
    let index = 0;
    return window.REEConversation.process(task).replace('<section class="card chat-card proc-card">',
      '<section class="card chat-card proc-card" data-phase="' + phase + '" aria-label="' + (message.plan ? '研究计划' : '执行过程') + '">')
      .replace(/<div class="pstep is-[^"]+">[\s\S]*?<span class="pstep-title">[\s\S]*?<\/span>/g, (markup) => {
        const target = workbenchDomain(plan[index]);
        const domain = (states[index] === 'done' || states[index] === 'doing' && target === 'retrieval') && target;
        const dispatch = delegationHTML(plan[index], states[index]);
        index++;
        return (domain ? markup.replace('<div class="pstep ', '<div data-workbench-node="' + domain + '" class="pstep ')
          .replace('<span class="pstep-title">', '<span class="pstep-title" role="button" tabindex="0" aria-controls="workbenchShell" title="打开对应工作台">') : markup) + dispatch;
      });
  }
  function answerHTML(text) { return window.REEConversation.answer(text); }
  function render(message, session, index) {
    const live = active?.message === message;
    return '<article class="message-row assistant-row chat-msg is-ai" data-message-index="' + index + '" aria-label="AI 回复">'
      + '<div class="flow-process"' + (spec(message) ? '' : ' hidden') + '>' + processHTML(message, session) + '</div>'
      + '<div class="ans-bubble"' + (live && spec(message) ? ' hidden' : '') + '><div class="ans-text"' + (live ? ' aria-busy="true"' : '') + '>'
      + (live ? '' : answerHTML(message.text)) + '</div></div>'
      + '<div class="device-demo-message-artifacts"' + (live ? ' hidden' : '') + '>' + (window.PVKDeviceDemoUI?.messageArtifacts(message, session) || '') + '</div></article>';
  }
  function messageNode(run) {
    const index = run.session.messages.indexOf(run.message);
    return document.querySelector('#chatStream [data-message-index="' + index + '"]');
  }
  function rememberDetails(host) {
    return Array.from(host.querySelectorAll('details')).map((el) => el.open);
  }
  function restoreDetails(host, states) {
    host.querySelectorAll('details').forEach((el, index) => { if (states[index] !== undefined) el.open = states[index]; });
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
    const details = preserve ? rememberDetails(host) : [];
    followScroll(() => { host.innerHTML = processHTML(run.message, run.session); restoreDetails(host, details); });
  }
  function refreshPlan(run) {
    run.session.messages.forEach((message, index) => {
      if (!message.plan || message === run.message) return;
      const host = document.querySelector('#chatStream [data-message-index="' + index + '"] .flow-process');
      if (!host) return;
      const details = rememberDetails(host);
      host.innerHTML = processHTML(message, run.session);
      if ((run.session.caseStudy?.cursor || 0) < spec(message).at(-1).end) restoreDetails(host, details);
    });
  }
  function finish(run) {
    if (active !== run) return;
    clearTimeout(run.timer);
    active = null;
    document.dispatchEvent(new CustomEvent('pvk:execution-progress', { detail: { sessionId: run.session.id } }));
    const el = messageNode(run)?.querySelector('.ans-text');
    followScroll(() => {
      if (el) { el.closest('.ans-bubble').hidden = false; el.innerHTML = answerHTML(run.message.text); el.removeAttribute('aria-busy'); el.classList.remove('is-streaming'); }
      const artifacts = messageNode(run)?.querySelector('.device-demo-message-artifacts');
      if (artifacts) artifacts.hidden = false;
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
    later(() => { run.phase = 'planned'; paintProcess(run); later(execute, 1000); }, 1000);
  }
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches && active) finish(active); });
  const progress = (sessionId) => active?.session.id === sessionId && active.message.autonomous ? {
    turn: active.message.step, runId: active.message.layerCompositionRunId, completed: active.completed, phase: active.phase,
    executing: active.phase === 'running' && active.completed === active.index ? active.index + 1 : null
  } : undefined;
  window.PVKConversationFlow = { prepare, play, render, busy, settle, progress, workbenchTabs, retrievalState };
})();
