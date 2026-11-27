(function () {
  'use strict';
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const runs = (session) => session.layerCompositionRuns || [];
  function create(session, target) {
    const id = `layer-composition-${Date.now().toString(36)}-${runs(session).length}`;
    const layer = clone(target.layer);
    const archived = session.caseStudy?.id === 'stability' && /吸光/.test(layer.role || '');
    const result = archived ? clone(window.PVKCompositionRun.researchProcess.composition[0]) : { constituents: [], artifacts: [], analysisResult: {} };
    const constituents = typeof layer.composition === 'string' ? layer.composition.split(/\s*[\/、·,]\s*/).filter(Boolean) : [];
    Object.assign(result, { id, title: `${layer.material} · 组分分析`, sourceLayer: clone(target),
      constituents: constituents.length ? constituents : archived ? result.constituents : [layer.material], recommendation: '',
      analysisResult: { ...result.analysisResult, layer: layer.material },
      analysisNote: archived
        ? '参考输出：2026-11-24 文献数据 GPR 存档；图表未针对当前材料层重新训练。测试 R² −1.032、MAE 0.381，不能据此确定最优配比。'
        : '已整理所选层的材料与组成信息。尚无该材料的组分—性能数据，需补充样本、比例及目标后才能建模；未生成性能预测。'
    });
    const request = `请对器件“${target.objectTitle}”中的第 ${target.layerIndex + 1} 个材料层做组分分析。\n材料：${layer.material}\n功能：${layer.role || '未记录'}\n材料组成：${layer.composition || '未记录'}\n组分比例：${layer.ratio || '未记录'}\n计量口径：${layer.ratioBasis || '未记录'}\n层序（基底到顶电极）：${target.sequence.join(' / ')}\n保留来源和数据缺口，不改变器件结构；完成后交付组分分析工作台。`;
    const reply = archived
      ? `已整理 ${layer.material} 吸光层的组成与比例，并关联文献数据的历史 GPR 设置及两张原图。存档为 15 条样本，测试 R² −1.032、MAE 0.381；未针对该层重训，也未生成可靠配比推荐。`
      : `已整理 ${layer.material} 层的组分信息。缺少该材料的组分—性能样本与完整评价条件，暂不能拟合或推荐比例；已将可确认的材料信息和待补数据交付组分分析工作台。`;
    const interpretationRequest = `请解释 ${layer.material} 的组分分析结果，说明模型、误差、特征与适用边界；没有可靠依据时不要给出最优配比。`;
    const interpretationReply = archived
      ? '历史 GPR 的测试 R² 为 −1.032，MAE 为 0.381，不能证明最优 Cs 比例。保留 Cs4 / Cs8 / Cs12 作为待实验验证的案例对照；拟合图和特征曲线仅用于检查模型行为。'
      : '缺少该材料的组分—性能样本，当前结果仅为输入信息整理；不能给出拟合指标、曲线或最优配比。';
    const exchanges = [{ at: 1, request, reply }, { at: 2, request: interpretationRequest, reply: interpretationReply }];
    const message = { role: 'assistant', autonomous: true, processKind: 'execution', layerCompositionRunId: id,
      workflow: [
        { title: '组分 Agent · 分析所选材料层', workbenchTab: false, chips: ['读取材料、组成、样本与目标', archived ? '返回历史模型、指标与原图' : '返回可用信息与缺少的数据'], delegations: [{ id: 'composition', request }] },
        { title: '组分 Agent · 解释分析结果', workbenchTab: false, chips: ['说明模型误差与适用范围', '返回组分建议与数据缺口'], delegations: [{ id: 'composition', request: interpretationRequest }] },
        { title: '主 Agent · 汇总组分研究', workbenchTab: 'composition', chips: [{ label: '查看组分分析结果', open: { tab: 'composition' } }, '完整结果由主 Agent 统一交付'], delegations: [] }
      ],
      text: `已完成 **${layer.material}** 层的组分分析整理，结果已放入“组分分析”Tab。\n\n${reply}\n\n器件层序与原材料参数保持不变。本次为离线交互演示，后续可在同一调用入口连接真实组分智能体。`
    };
    const sequence = (session.caseStudy?.cursor || 0) * 1000 + 900 + runs(session).length * 10;
    exchanges.forEach((entry, index) => {
      entry.sequence = sequence + index * 2;
      message.workflow[index].delegations[0].sequence = entry.sequence;
      message.workflow[index].chips.push({ label: '查看请求与回复', open: { agent: 'composition', sequence: entry.sequence } });
    });
    return { id, caseCursor: session.caseStudy?.cursor, target: clone(target), request, reply, exchanges, result, message,
      version: 2, researchComplete: archived, completed: 0, status: 'queued' };
  }
  function sync(session) {
    const progress = window.PVKConversationFlow.progress(session.id);
    let completed = false;
    runs(session).forEach((run) => {
      const live = progress?.runId === run.id;
      const length = run.message.workflow.length;
      if (!live && run.status !== 'done') return;
      const status = !live || progress.completed >= length ? 'done' : progress.executing ? 'running' : 'queued';
      run.completed = live ? progress.completed : length;
      if (status === 'done' && run.status !== 'done') completed = true;
      run.status = status;
    });
    return completed;
  }
  function mergeProcess(data, session) {
    const results = runs(session).filter((run) => run.status === 'done').map((run) => run.result);
    // Latest analysis replaces only the result for that exact structure/layer.
    const latest = new Map();
    results.forEach((result) => latest.set(`${result.sourceLayer.objectId}:${result.sourceLayer.layerIndex}`, result));
    return { ...data, composition: [...(data.composition || []), ...latest.values()] };
  }
  function mergeCalls(session, base) {
    if (!runs(session).length) return base;
    const calls = clone(base);
    let call = calls.find((entry) => entry.id === 'composition');
    if (!call) { call = { id: 'composition', messages: [] }; calls.push(call); }
    const started = runs(session).filter((run) => run.status !== 'queued');
    const messages = (entries) => entries.flatMap((run) => {
      const progress = window.PVKConversationFlow?.progress(session.id);
      const live = progress?.runId === run.id;
      const completed = live ? progress.completed : run.status === 'done' ? Infinity : run.completed || 0;
      return (run.exchanges || [{ at: 1, request: run.request, reply: run.reply, sequence: (run.caseCursor || 0) * 1000 + 900 }])
        .filter((entry) => completed >= entry.at || live && progress.executing === entry.at)
        .flatMap((entry) => [{ role: 'request', text: entry.request, sequence: entry.sequence }, ...(completed >= entry.at ? [{ role: 'assistant', text: entry.reply, sequence: entry.sequence + 1 }] : [])]);
    });
    // First-stage material analysis precedes the scripted feedback review.
    const beforeReview = (run) => session.caseStudy?.id === 'stability' && run.caseCursor === 1;
    call.messages = [...messages(started.filter(beforeReview)), ...(call.messages || []), ...messages(started.filter((run) => !beforeReview(run)))];
    call.state = call.state === 'running' || started.some((run) => run.status === 'running') ? 'running' : started.length ? 'done' : call.state || 'queued';
    return calls;
  }
  function exampleRun(session) {
    const script = window.PVKDemoCases.forSession(session);
    const object = script.workbench(1).interfaces.find((entry) => entry.scope === 'complete');
    if (!object) return;
    const layerIndex = object.layers.findIndex((layer) => /吸光/.test(layer.role));
    const run = create({ ...session, caseStudy: { ...session.caseStudy, cursor: 1 } }, { objectId: object.id, objectTitle: object.title, layerIndex, layer: object.layers[layerIndex], sequence: object.layers.map((layer) => layer.material) });
    run.caseCursor = 1;
    run.status = 'done'; run.completed = run.message.workflow.length;
    return run;
  }
  function seedHistory(session) {
    if (session.caseStudy?.id !== 'stability' || runs(session).length) return;
    const run = exampleRun(session);
    if (!run) return;
    session.layerCompositionRuns = [run];
    session.messages.splice(2, 0, { role: 'user', text: `请对 ${run.target.layer.material} 层进行组分分析。`, action: 'layer-composition' }, run.message);
  }
  function reportCalls(cursor) {
    const session = { caseStudy: { id: 'stability' } };
    const run = exampleRun(session);
    session.layerCompositionRuns = run ? [run] : [];
    return mergeCalls(session, window.PVKCompleteCase.calls(cursor));
  }
  const canCompleteResearch = (session) => runs(session).some((run) => run.status === 'done' && run.researchComplete);
  function upgradeSession(session) {
    runs(session).forEach((run, index) => {
      if (run.version >= 2 || !run.target?.layer) return;
      const fresh = create({ ...session, layerCompositionRuns: runs(session).slice(0, index), caseStudy: { ...session.caseStudy, cursor: run.caseCursor } }, run.target);
      const message = session.messages.find((entry) => entry.layerCompositionRunId === run.id) || run.message;
      Object.assign(fresh.message, { layerCompositionRunId: run.id });
      Object.assign(message, fresh.message);
      Object.assign(run, fresh, { id: run.id, message, status: run.status === 'done' ? 'done' : 'queued', completed: run.status === 'done' ? fresh.message.workflow.length : 0 });
    });
  }
  window.PVKLayerComposition = { create, sync, mergeProcess, mergeCalls, seedHistory, reportCalls, canCompleteResearch, upgradeSession };
})();
