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
    const message = { role: 'assistant', autonomous: true, layerCompositionRunId: id,
      workflow: [
        { title: '核对所选材料层', chips: ['读取材料、功能、比例与所在器件', '保留当前层序和资料来源'], delegations: [] },
        { title: '组分智能体 · 分析所选材料层', workbenchTab: 'composition', chips: ['核对组成与可用样本', archived ? '关联历史分析设置与原图，说明适用范围' : '整理组成信息与建模所需数据'], delegations: [{ id: 'composition', request }] }
      ],
      text: `已完成 **${layer.material}** 层的组分分析整理，结果已放入“组分分析”Tab。\n\n${reply}\n\n器件层序与原材料参数保持不变。本次为离线交互演示，后续可在同一调用入口连接真实组分智能体。`
    };
    return { id, caseCursor: session.caseStudy?.cursor, target: clone(target), request, reply, result, message, status: 'queued' };
  }
  function sync(session) {
    const progress = window.PVKConversationFlow.progress(session.id);
    let completed = false;
    runs(session).forEach((run) => {
      const live = progress?.runId === run.id;
      const status = !live || progress.completed >= 2 ? 'done' : progress.executing === 2 ? 'running' : 'queued';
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
    const messages = (entries) => entries.flatMap((run) => [{ role: 'request', text: run.request }, ...(run.status === 'done' ? [{ role: 'assistant', text: run.reply }] : [])]);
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
    const run = create(session, { objectId: object.id, objectTitle: object.title, layerIndex, layer: object.layers[layerIndex], sequence: object.layers.map((layer) => layer.material) });
    run.caseCursor = 1;
    run.status = 'done';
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
  window.PVKLayerComposition = { create, sync, mergeProcess, mergeCalls, seedHistory, reportCalls };
})();
